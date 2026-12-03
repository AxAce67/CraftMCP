import { createHash, randomBytes } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import WebSocket from 'ws';
import { Client, StreamableHTTPClientTransport } from '@modelcontextprotocol/client';
import { startCloud, type CloudRelay } from '../src/cloud/index.js';

// Needs PostgreSQL: scripts/cloud-test.sh starts one in Docker and sets this.
const DATABASE_URL = process.env.CRAFTMCP_TEST_DATABASE_URL;
const PORT = 18799;
const BASE = `http://127.0.0.1:${PORT}`;
const webRoot = fileURLToPath(new URL('../../web/dist', import.meta.url));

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
      webRoot,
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
    const info = await (await fetch(`${BASE}/api/v1/pair/${code}`, { headers: { cookie } })).json();
    expect(info.name).toBe(name);
    const done = await fetch(`${BASE}/api/v1/pair`, {
      method: 'POST', headers: { cookie, origin: BASE, 'content-type': 'application/json' }, body: JSON.stringify({ code }),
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
    ws.send(JSON.stringify({ type: 'hello', protocol: 1, server: { name: 'ignored', platform: 'paper', version: 'x', plugin: '0.2.0', allowed: ['read'] },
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
    expect(await (await fetch(`${BASE}/api/v1/servers`, { headers: { cookie: bob } })).json()).toEqual([]);

    // the call above is in Alice's activity log, without its arguments or result
    const log = await (await fetch(`${BASE}/api/v1/activity`, { headers: { cookie: alice } })).json();
    expect(log).toMatchObject([{ server: 'survival', tool: 'read_file', client: 'Test AI', ok: true }]);
    expect(await (await fetch(`${BASE}/api/v1/activity`, { headers: { cookie: bob } })).json()).toEqual([]);

    // revoking the app stops its token at once
    const apps = await (await fetch(`${BASE}/api/v1/apps`, { headers: { cookie: alice } })).json();
    expect(apps.map((a: { name: string }) => a.name)).toEqual(['Test AI']);
    expect(apps[0].lastUsed).toBeTruthy();
    const revoked = await fetch(`${BASE}/api/v1/apps/${apps[0].id}`, { method: 'DELETE', headers: { cookie: alice, origin: BASE } });
    expect(revoked.status).toBe(204);
    await expect(aliceAi.listTools()).rejects.toThrow();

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
    const [server] = await (await fetch(`${BASE}/api/v1/servers`, { headers: { cookie: carol } })).json();
    expect(server).toMatchObject({ name: 'lobby', online: true, allowed: ['read'] });

    const forged = await fetch(`${BASE}/api/v1/servers/${server.id}`, { method: 'DELETE', headers: { cookie: carol, origin: 'https://evil.example' } });
    expect(forged.status).toBe(403);
    const other = await signIn('dave@example.com');
    expect((await fetch(`${BASE}/api/v1/servers/${server.id}`, { headers: { cookie: other } })).status).toBe(404);

    const removed = await fetch(`${BASE}/api/v1/servers/${server.id}`, { method: 'DELETE', headers: { cookie: carol, origin: BASE } });
    expect(removed.status).toBe(204);
    await closed;
    expect(await (await fetch(`${BASE}/api/v1/servers`, { headers: { cookie: carol } })).json()).toEqual([]);
  });

  it('renames a server and reconnects it under the new name', async () => {
    const erin = await signIn('erin@example.com');
    const ws = await connectAgent(await pair(erin, 'old-name'));
    const closed = new Promise((r) => ws.once('close', r));
    const [server] = await (await fetch(`${BASE}/api/v1/servers`, { headers: { cookie: erin } })).json();
    const rename = (name: string) => fetch(`${BASE}/api/v1/servers/${server.id}`, {
      method: 'PATCH', headers: { cookie: erin, origin: BASE, 'content-type': 'application/json' }, body: JSON.stringify({ name }),
    });
    expect((await rename('bad name!')).status).toBe(400);
    expect((await rename('new-name')).status).toBe(200);
    await closed;
    expect((await (await fetch(`${BASE}/api/v1/servers`, { headers: { cookie: erin } })).json())[0].name).toBe('new-name');
  });

  it('needs a session for the API and serves the website', async () => {
    expect((await fetch(`${BASE}/api/v1/servers`)).status).toBe(401);
    expect((await fetch(`${BASE}/api/v1/nope`, { headers: { cookie: await signIn('frank@example.com') } })).status).toBe(404);
    if (!fs.existsSync(path.join(webRoot, 'index.html'))) return; // web/ not built
    const page = await fetch(`${BASE}/dashboard/apps`, { headers: { accept: 'text/html' } });
    expect(page.status).toBe(200);
    expect(page.headers.get('content-security-policy')).toContain("script-src 'self'");
    expect(await page.text()).toContain('<div id="root">');
    expect((await fetch(`${BASE}/no-such-page`, { headers: { accept: 'text/html' } })).status).toBe(404);
  });
});

async function until(check: () => boolean, ms = 5000) {
  const end = Date.now() + ms;
  while (!check()) {
    if (Date.now() > end) throw new Error('timed out');
    await new Promise((r) => setTimeout(r, 50));
  }
}
