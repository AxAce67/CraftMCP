import { createHash, randomBytes } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import WebSocket from 'ws';
import { Client, StreamableHTTPClientTransport } from '@modelcontextprotocol/client';
import { startCloud, type CloudRelay } from '../src/cloud/index.js';

// Needs PostgreSQL: scripts/cloud-test.sh starts one in Docker and sets this.
const DATABASE_URL = process.env.CRAFTMCP_TEST_DATABASE_URL;
const PORT = 18799;
const BASE = `http://127.0.0.1:${PORT}`;

let cloud: CloudRelay;
const codes = new Map<string, string>();
const sockets: WebSocket[] = [];

describe.skipIf(!DATABASE_URL)('hosted relay', () => {
  beforeAll(async () => {
    cloud = await startCloud({
      publicUrl: BASE,
      databaseUrl: DATABASE_URL!,
      secret: 'test-secret-test-secret-test-secret-0123',
      mailFrom: 'test@example.com',
    }, { host: '127.0.0.1', port: PORT, timeoutMs: 3000 }, (m) => {
      const otp = /sign-in code for (\S+): (\d{6})/.exec(m);
      if (otp) codes.set(otp[1], otp[2]);
    });
    await cloud.relay.listen();
  });

  afterAll(async () => {
    sockets.forEach((s) => s.terminate());
    await cloud?.close();
  });

  /** Signs in with an emailed code and returns the session cookie. */
  async function signIn(email: string): Promise<string> {
    const json = { 'content-type': 'application/json', origin: BASE };
    const sent = await fetch(`${BASE}/api/auth/email-otp/send-verification-otp`, {
      method: 'POST', headers: json, body: JSON.stringify({ email, type: 'sign-in' }),
    });
    expect(sent.ok).toBe(true);
    const r = await fetch(`${BASE}/api/auth/sign-in/email-otp`, {
      method: 'POST', headers: json, body: JSON.stringify({ email, otp: codes.get(email) }),
    });
    expect(r.ok).toBe(true);
    return r.headers.getSetCookie().map((c) => c.split(';')[0]).join('; ');
  }

  /** Pairs a fake server plugin and returns its token. */
  async function pair(cookie: string, name: string): Promise<string> {
    const ws = new WebSocket(`ws://127.0.0.1:${PORT}/pair`);
    sockets.push(ws);
    const messages: Record<string, string>[] = [];
    ws.on('message', (d) => messages.push(JSON.parse(d.toString())));
    await new Promise((r) => ws.once('open', r));
    ws.send(JSON.stringify({ type: 'pair', protocol: 1, server: { name, platform: 'paper', version: 'Paper 1.21', plugin: '0.2.0' } }));
    await until(() => messages.some((m) => m.type === 'pair_code'));
    const code = messages.find((m) => m.type === 'pair_code')!.code;
    const page = await fetch(`${BASE}/pair?code=${code}`, { headers: { cookie } });
    expect(await page.text()).toContain(name);
    const done = await fetch(`${BASE}/pair`, {
      method: 'POST', headers: { cookie, origin: BASE, 'content-type': 'application/x-www-form-urlencoded' },
      body: `code=${code}`,
    });
    expect(done.status).toBe(200);
    await until(() => messages.some((m) => m.type === 'paired'));
    return messages.find((m) => m.type === 'paired')!.token;
  }

  /** Connects a fake server plugin with its token; it echoes calls. */
  async function connectAgent(token: string, tool = 'read_file'): Promise<WebSocket> {
    const ws = new WebSocket(`ws://127.0.0.1:${PORT}/agent`, { headers: { authorization: `Bearer ${token}` } });
    ws.on('error', () => {});
    sockets.push(ws);
    await new Promise((resolve, reject) => { ws.once('open', resolve); ws.once('unexpected-response', (_q, r) => reject(new Error(`HTTP ${r.statusCode}`))); });
    const ok = new Promise((r) => ws.on('message', (d) => JSON.parse(d.toString()).type === 'hello_ok' && r(true)));
    ws.on('message', (d) => {
      const m = JSON.parse(d.toString());
      if (m.type === 'call') ws.send(JSON.stringify({ type: 'result', id: m.id, isError: false, text: `ran ${m.tool}` }));
    });
    ws.send(JSON.stringify({ type: 'hello', protocol: 1, server: { name: 'ignored', platform: 'paper', version: 'x', plugin: '0.2.0' },
      tools: [{ name: tool, description: 'd', inputSchema: { type: 'object', properties: {} }, level: 'read' }] }));
    await ok;
    return ws;
  }

  /** The OAuth flow an MCP client goes through: register, authorize, consent, exchange the code. */
  async function oauthToken(cookie: string): Promise<string> {
    const redirect = 'http://127.0.0.1:9/callback';
    const reg = await fetch(`${BASE}/api/auth/oauth2/register`, {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ client_name: 'Test AI', redirect_uris: [redirect], token_endpoint_auth_method: 'none',
        grant_types: ['authorization_code', 'refresh_token'], response_types: ['code'] }),
    });
    expect(reg.status).toBeLessThan(300);
    const clientId = (await reg.json()).client_id as string;
    const verifier = randomBytes(32).toString('base64url');
    const challenge = createHash('sha256').update(verifier).digest('base64url');
    const query = new URLSearchParams({ response_type: 'code', client_id: clientId, redirect_uri: redirect,
      scope: 'openid offline_access', code_challenge: challenge, code_challenge_method: 'S256', state: 's1',
      resource: `${BASE}/mcp` });
    const authorize = await fetch(`${BASE}/api/auth/oauth2/authorize?${query}`, { headers: { cookie, accept: 'text/html' }, redirect: 'manual' });
    // Node's fetch counts as a script call (sec-fetch-mode: cors), so the redirect may come back as JSON.
    const location = authorize.headers.get('location') ?? (await authorize.json()).url;
    const consentUrl = new URL(location, BASE);
    expect(consentUrl.pathname).toBe('/consent');
    const consent = await fetch(`${BASE}/api/auth/oauth2/consent`, {
      method: 'POST', headers: { cookie, origin: BASE, 'content-type': 'application/json' },
      body: JSON.stringify({ accept: true, oauth_query: consentUrl.search.slice(1) }),
    });
    const body = await consent.json();
    const back = new URL(body.url ?? body.redirect_uri ?? body.redirectURI);
    const code = back.searchParams.get('code')!;
    const token = await fetch(`${BASE}/api/auth/oauth2/token`, {
      method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ grant_type: 'authorization_code', code, redirect_uri: redirect, client_id: clientId,
        code_verifier: verifier, resource: `${BASE}/mcp` }),
    });
    const t = await token.json();
    expect(t.access_token, JSON.stringify(t)).toBeTruthy();
    return t.access_token;
  }

  async function mcp(token: string) {
    const c = new Client({ name: 'cloud-test', version: '1' });
    await c.connect(new StreamableHTTPClientTransport(new URL(`${BASE}/mcp`), { requestInit: { headers: { authorization: `Bearer ${token}` } } }));
    return c;
  }

  it('advertises OAuth for MCP clients', async () => {
    const r = await fetch(`${BASE}/mcp`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' });
    expect(r.status).toBe(401);
    expect(r.headers.get('www-authenticate')).toMatch(/resource_metadata/);
    const pr = await (await fetch(`${BASE}/.well-known/oauth-protected-resource/mcp`)).json();
    expect(pr.resource).toBe(`${BASE}/mcp`);
    const as = await (await fetch(`${BASE}/.well-known/oauth-authorization-server/api/auth`)).json();
    expect(as.authorization_endpoint).toContain('/oauth2/authorize');
  });

  it('pairs servers and keeps accounts apart', async () => {
    const alice = await signIn('alice@example.com');
    const agentToken = await pair(alice, 'survival');
    expect(agentToken).toMatch(/^cmcp_/);
    await connectAgent(agentToken);

    const aliceAi = await mcp(await oauthToken(alice));
    expect((await aliceAi.listTools()).tools.map((t) => t.name)).toEqual(['list_servers', 'read_file']);
    const r = await aliceAi.callTool({ name: 'read_file', arguments: {} });
    expect((r.content as { text: string }[])[0].text).toBe('ran read_file');
    expect((r.content as { text: string }[]).length).toBe(1);

    const bob = await signIn('bob@example.com');
    const bobAi = await mcp(await oauthToken(bob));
    expect((await bobAi.listTools()).tools.map((t) => t.name)).toEqual(['list_servers']);
    const denied = await bobAi.callTool({ name: 'read_file', arguments: {} });
    expect(denied.isError).toBe(true);
    const page = await (await fetch(`${BASE}/account`, { headers: { cookie: bob } })).text();
    expect(page).not.toContain('survival');

    await expect(connectAgent('cmcp_wrong')).rejects.toThrow(/401/);
    await aliceAi.close();
    await bobAi.close();
  });

  it('limits pending pairings per address', async () => {
    const opened: WebSocket[] = [];
    const answers = await Promise.all(Array.from({ length: 6 }, async () => {
      const ws = new WebSocket(`ws://127.0.0.1:${PORT}/pair`);
      opened.push(ws);
      await new Promise((r) => ws.once('open', r));
      const first = new Promise<string>((r) => ws.once('message', (d) => r(JSON.parse(d.toString()).type)));
      ws.send(JSON.stringify({ type: 'pair', protocol: 1, server: { name: 'x', platform: 'paper', version: 'v', plugin: '1' } }));
      return first;
    }));
    expect(answers.filter((t) => t === 'pair_code').length).toBeLessThanOrEqual(5);
    expect(answers).toContain('error');
    await Promise.all(opened.map((ws) => new Promise((r) => { ws.once('close', r); ws.close(); })));
    await new Promise((r) => setTimeout(r, 100));
  });

  it('removing a server disconnects it', async () => {
    const carol = await signIn('carol@example.com');
    const ws = await connectAgent(await pair(carol, 'lobby'));
    const closed = new Promise((r) => ws.once('close', r));
    const id = /\/account\/servers\/([0-9a-f-]+)\/remove/.exec(await (await fetch(`${BASE}/account`, { headers: { cookie: carol } })).text())![1];
    const removed = await fetch(`${BASE}/account/servers/${id}/remove`, { method: 'POST', headers: { cookie: carol, origin: BASE }, redirect: 'manual' });
    expect(removed.status).toBe(303);
    await closed;
    const forged = await fetch(`${BASE}/account/servers/${id}/remove`, { method: 'POST', headers: { cookie: carol, origin: 'https://evil.example' } });
    expect(forged.status).toBe(403);
  });
});

async function until(check: () => boolean, ms = 5000) {
  const end = Date.now() + ms;
  while (!check()) {
    if (Date.now() > end) throw new Error('timed out');
    await new Promise((r) => setTimeout(r, 50));
  }
}
