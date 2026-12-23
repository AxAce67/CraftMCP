import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { connect } from 'node:net';
import WebSocket from 'ws';
import { Client, StreamableHTTPClientTransport } from '@modelcontextprotocol/client';
import { Client as LegacyClient } from '@modelcontextprotocol/sdk/client/index.js';
import { StreamableHTTPClientTransport as LegacyTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import { createRelay, type Relay } from '../src/relay.js';
import { parseHello } from '../src/agents.js';
import { tokenAuth } from '../src/auth.js';

const CLIENT = 'client-token-0123456789';
const AGENT = 'agent-token-0123456789';

let relay: Relay;
let port: number;
const sockets: WebSocket[] = [];

beforeEach(async () => {
  relay = createRelay({ host: '127.0.0.1', port: 0, timeoutMs: 1500, auth: tokenAuth(CLIENT, AGENT), log: () => {} });
  port = await relay.listen();
});

afterEach(async () => {
  sockets.forEach((s) => s.close());
  sockets.length = 0;
  await relay.close();
});

const tool = (name: string, level = 'read') => ({
  name,
  description: `${name} tool`,
  inputSchema: { type: 'object', properties: { path: { type: 'string' } }, required: ['path'] },
  level,
});

/** A fake server plugin that echoes calls, or stays silent for the tool "silent". */
async function agent(name: string, tools = [tool('read_file')], token = AGENT): Promise<WebSocket> {
  const ws = new WebSocket(`ws://127.0.0.1:${port}/agent`, { headers: { authorization: `Bearer ${token}` } });
  sockets.push(ws);
  await new Promise<void>((resolve, reject) => {
    ws.once('open', () => resolve());
    ws.once('error', reject);
    ws.once('unexpected-response', (_req, res) => reject(new Error(`HTTP ${res.statusCode}`)));
  });
  ws.on('message', (data) => {
    const msg = JSON.parse(data.toString());
    if (msg.type === 'call' && msg.tool !== 'silent') {
      ws.send(JSON.stringify({ type: 'result', id: msg.id, isError: false, text: `${name}:${msg.tool}:${JSON.stringify(msg.arguments)}` }));
    }
  });
  const ok = new Promise<void>((resolve) => ws.on('message', (d) => JSON.parse(d.toString()).type === 'hello_ok' && resolve()));
  ws.send(JSON.stringify({ type: 'hello', protocol: 1, server: { name, platform: 'paper', version: '1.21', plugin: '0.1.0' }, tools }));
  await ok;
  return ws;
}

interface AnyClient {
  listTools(): Promise<{ tools: { name: string; inputSchema: { properties?: Record<string, unknown>; required?: string[] } }[] }>;
  callTool(p: { name: string; arguments: Record<string, unknown> }): Promise<{ content: unknown; isError?: boolean }>;
  close(): Promise<void>;
}

/** A current (2026-07-28) client, or a 2025-era one with legacy = true. */
async function client(token = CLIENT, legacy = false, userAgent = 'node'): Promise<AnyClient> {
  const url = new URL(`http://127.0.0.1:${port}/mcp`);
  const requestInit = { headers: { authorization: `Bearer ${token}`, 'user-agent': userAgent } };
  if (legacy) {
    const c = new LegacyClient({ name: 'legacy-client', version: '1.0.0' });
    await c.connect(new LegacyTransport(url, { requestInit }));
    return c as unknown as AnyClient;
  }
  const c = new Client({ name: 'test-client', version: '1.0.0' }, { versionNegotiation: { mode: 'auto' } });
  await c.connect(new StreamableHTTPClientTransport(url, { requestInit }));
  return c as unknown as AnyClient;
}

const text = (r: { content: unknown }) => (r.content as { text: string }[])[0].text;

/** Opens a raw connection asking for a WebSocket, sends bytes once it answers, and hangs up. */
const raw = (path: string, headers = '', then?: Buffer) => new Promise<string>((resolve) => {
  let answer = '';
  const s = connect(port, '127.0.0.1', () => s.write(`GET ${path} HTTP/1.1\r\nHost: x\r\nUpgrade: websocket\r\nConnection: Upgrade\r\n`
    + `Sec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==\r\nSec-WebSocket-Version: 13\r\n${headers}\r\n`));
  s.on('error', () => {});
  s.on('data', (d) => {
    if (!answer && then) s.write(then);
    answer += d.toString('latin1');
  });
  s.on('close', () => resolve(answer));
  setTimeout(() => s.destroy(), 1000);
});

describe('relay', () => {
  // An unhandled error here would fail the whole test run, as it would end the relay.
  it('survives broken connections', async () => {
    expect(await raw('//')).toContain('400');
    expect(await raw('/agent', `Authorization: Bearer ${AGENT}\r\n`, Buffer.from([0xff, 0x80, 0, 0, 0, 0]))).toContain('101');
    expect((await fetch(`http://127.0.0.1:${port}/health`)).status).toBe(200);
  });

  it('lets running calls finish when it closes, and idle servers go at once', async () => {
    const busy = await agent('busy', [tool('silent')]);
    const idle = await agent('idle');
    const call = new Promise<string>((resolve) => busy.on('message', (d) => {
      const msg = JSON.parse(d.toString());
      if (msg.type === 'call') resolve(msg.id);
    }));
    const c = await client();
    const answer = c.callTool({ name: 'silent', arguments: { server: 'busy', path: 'x' } });
    const id = await call;
    const idleGone = new Promise((resolve) => idle.once('close', resolve));
    const closing = relay.close(1000);
    await idleGone;
    expect(busy.readyState).toBe(WebSocket.OPEN);
    busy.send(JSON.stringify({ type: 'result', id, isError: false, text: 'finished' }));
    expect(text(await answer)).toBe('finished');
    await closing;
    await expect(agent('late')).rejects.toThrow();
  });

  it('offers the tools of one server as they are and routes calls', async () => {
    await agent('survival');
    const c = await client();
    const { tools } = await c.listTools();
    expect(tools.map((t) => t.name)).toEqual(['list_servers', 'read_file']);
    expect(tools[1].inputSchema.properties).not.toHaveProperty('server');
    const r = await c.callTool({ name: 'read_file', arguments: { path: 'server.properties' } });
    expect(r.isError).toBeFalsy();
    expect(text(r)).toBe('survival:read_file:{"path":"server.properties"}');
    expect(text(await c.callTool({ name: 'list_servers', arguments: {} }))).toContain('survival: paper');
    await c.close();
  });

  it('asks for a server when several are connected', async () => {
    await agent('lobby');
    await agent('survival', [tool('read_file'), tool('run_command', 'command')]);
    const c = await client();
    const { tools } = await c.listTools();
    const read = tools.find((t) => t.name === 'read_file')!;
    expect(read.inputSchema.required).toEqual(['server', 'path']);
    expect((read.inputSchema.properties!.server as { enum: string[] }).enum).toEqual(['lobby', 'survival']);
    const run = tools.find((t) => t.name === 'run_command')!;
    expect((run.inputSchema.properties!.server as { enum: string[] }).enum).toEqual(['survival']);

    expect(text(await c.callTool({ name: 'read_file', arguments: { server: 'lobby', path: 'a' } }))).toBe('lobby:read_file:{"path":"a"}');
    const missing = await c.callTool({ name: 'read_file', arguments: { path: 'a' } });
    expect(missing.isError).toBe(true);
    const wrong = await c.callTool({ name: 'run_command', arguments: { server: 'lobby', path: 'x' } });
    expect(wrong.isError).toBe(true);
    await c.close();
  });

  it('serves 2025-era clients too', async () => {
    await agent('survival');
    const c = await client(CLIENT, true);
    expect((await c.listTools()).tools.map((t) => t.name)).toEqual(['list_servers', 'read_file']);
    expect(text(await c.callTool({ name: 'read_file', arguments: { path: 'x' } }))).toBe('survival:read_file:{"path":"x"}');
    await c.close();
  });

  it('tells the server which app calls, also for 2025-era clients', async () => {
    const calls: string[] = [];
    (await agent('survival')).on('message', (d) => {
      const m = JSON.parse(d.toString());
      if (m.type === 'call') calls.push(m.client);
    });
    for (const [legacy, userAgent] of [[false, 'x/1'], [true, 'claude-code/2.1.0 (cli)'], [true, 'node']] as const) {
      const c = await client(CLIENT, legacy, userAgent);
      await c.callTool({ name: 'read_file', arguments: { path: 'x' } });
      await c.close();
    }
    expect(calls).toEqual(['test-client', 'claude-code', 'unknown client']);
  });

  it('rejects wrong tokens', async () => {
    await expect(agent('x', [tool('read_file')], 'wrong-token-000000000')).rejects.toThrow(/401/);
    await expect(client('wrong-token-000000000')).rejects.toThrow();
  });

  it('times out silent servers and fails calls when a server leaves', async () => {
    const ws = await agent('survival', [tool('silent'), tool('read_file')]);
    const c = await client();
    const slow = await c.callTool({ name: 'silent', arguments: { server: 'busy', path: 'x' } });
    expect(slow.isError).toBe(true);
    expect(text(slow)).toMatch(/did not answer/);

    const pending = c.callTool({ name: 'silent', arguments: { server: 'busy', path: 'x' } });
    await new Promise((r) => setTimeout(r, 100));
    ws.close();
    const gone = await pending;
    expect(gone.isError).toBe(true);
    expect(text(gone)).toMatch(/disconnected/);
    expect((await c.listTools()).tools.map((t) => t.name)).toEqual(['list_servers']);
    await c.close();
  });

  it('a new connection with the same name replaces the old one', async () => {
    const first = await agent('survival');
    const closed = new Promise((r) => first.once('close', r));
    await agent('survival', [tool('read_file'), tool('server_status')]);
    await closed;
    const c = await client();
    expect((await c.listTools()).tools.map((t) => t.name)).toEqual(['list_servers', 'read_file', 'server_status']);
    await c.close();
  });
});

describe('hello validation', () => {
  const base = { protocol: 1, server: { name: 'ok' }, tools: [] };
  it('accepts a minimal hello', () => {
    expect(typeof parseHello(base)).toBe('object');
  });
  it('rejects bad input', () => {
    expect(parseHello({ ...base, protocol: 2 })).toMatch(/protocol/);
    expect(parseHello({ ...base, server: { name: 'bad name!' } })).toMatch(/server.name/);
    expect(parseHello({ ...base, tools: [tool('Bad')] })).toMatch(/tool name/);
    expect(parseHello({ ...base, tools: [tool('a'), tool('a')] })).toMatch(/duplicate/);
    expect(parseHello({ ...base, tools: [{ name: 'a' }] })).toMatch(/inputSchema/);
  });
});
