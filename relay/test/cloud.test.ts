import { createHash, randomBytes } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import WebSocket from 'ws';
import { Client, StreamableHTTPClientTransport } from '@modelcontextprotocol/client';
import { startCloud, type CloudRelay } from '../src/cloud/index.js';
import { ProjectStore } from '../src/cloud/projects.js';
import { ProfileStore } from '../src/cloud/profiles.js';
import { Downloads } from '../src/cloud/downloads.js';
import { requestLang } from '../src/cloud/lang.js';

// Needs PostgreSQL: scripts/cloud-test.sh starts one in Docker and sets this.
const DATABASE_URL = process.env.CRAFTMCP_TEST_DATABASE_URL;
const PORT = 18799;
const BASE = `http://127.0.0.1:${PORT}`;
const webRoot = fileURLToPath(new URL('../../web/dist', import.meta.url));

let cloud: CloudRelay;
const codes = new Map<string, string>();
const sockets: WebSocket[] = [];
const mails: string[] = [];
const tokenOf = new Map<string, string>();

describe.skipIf(!DATABASE_URL)('hosted relay', () => {
  beforeAll(async () => {
    cloud = await startCloud({
      publicUrl: BASE,
      databaseUrl: DATABASE_URL!,
      secret: 'test-secret-test-secret-test-secret-0123',
      mailFrom: 'test@example.com',
      webRoot,
      offlineAfterMs: 300,
      admins: ['admin@example.com'],
    }, { host: '127.0.0.1', port: PORT, timeoutMs: 3000 }, (m) => {
      const otp = /sign-in code for (\S+): (\d{6})/.exec(m);
      if (otp) codes.set(otp[1], otp[2]);
      const other = m.match(/(confirm|new-address) code for (\S+): (\d{6})/);
      if (other) codes.set(`${other[1]}:${other[2]}`, other[3]);
      if (m.startsWith('mail to ')) mails.push(m);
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
  async function pair(cookie: string, name: string, extra: Record<string, string> = {}): Promise<string> {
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
      method: 'POST', headers: { cookie, origin: BASE, 'content-type': 'application/json' }, body: JSON.stringify({ code, ...extra }),
    });
    expect(done.status).toBe(200);
    await until(() => messages.some((m) => m.type === 'paired'));
    const token = messages.find((m) => m.type === 'paired')!.token;
    tokenOf.set(name, token);
    return token;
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
  async function oauthToken(cookie: string, projects?: string[]): Promise<string> {
    const redirect = 'http://127.0.0.1:9/callback';
    const reg = await fetch(`${BASE}/api/auth/oauth2/register`, {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ client_name: 'Test AI', redirect_uris: [redirect], token_endpoint_auth_method: 'none',
        grant_types: ['authorization_code', 'refresh_token'], response_types: ['code'] }),
    });
    expect(reg.status).toBeLessThan(300);
    const clientId = (await reg.json()).client_id as string;
    if (projects) {
      // what the consent page does before allowing
      const set = await fetch(`${BASE}/api/v1/access/${clientId}`, {
        method: 'PUT', headers: { cookie, origin: BASE, 'content-type': 'application/json' }, body: JSON.stringify({ projects }),
      });
      expect(set.status).toBe(200);
    }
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
    expect(aliceAi.getServerVersion()).toMatchObject({ title: 'CraftMCP', websiteUrl: BASE, icons: [{ src: `${BASE}/favicon.svg` }, { src: `${BASE}/icon-512.png` }] });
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

  it('groups servers into projects and limits apps to some of them', async () => {
    const grace = await signIn('grace@example.com');
    const send = (method: string, url: string, body?: unknown) => fetch(`${BASE}/api/v1${url}`, {
      method, headers: { cookie: grace, origin: BASE, 'content-type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body),
    });
    const get = async (url: string) => (await fetch(`${BASE}/api/v1${url}`, { headers: { cookie: grace } })).json();
    expect(await get('/projects')).toEqual([]);

    // the first server goes to a default project
    await connectAgent(await pair(grace, 'lobby'));
    const [fallback] = await get('/projects');
    expect(fallback).toMatchObject({ name: 'Main', servers: 1 });

    expect((await send('POST', '/projects', { name: '  ' })).status).toBe(400);
    const created = await send('POST', '/projects', { name: 'テスト環境' });
    expect(created.status).toBe(201);
    const test = await created.json();
    expect((await send('POST', '/projects', { name: 'テスト環境' })).status).toBe(409);
    await connectAgent(await pair(grace, 'staging', { projectId: test.id }));
    const servers = await get('/servers');
    expect(servers.map((s: { name: string; projectId: string }) => [s.name, s.projectId]))
      .toEqual([['lobby', fallback.id], ['staging', test.id]]);

    // an app limited to the test project sees only its server
    const limited = await mcp(await oauthToken(grace, [test.id]));
    const list = async () => ((await limited.callTool({ name: 'list_servers', arguments: {} })).content as { text: string }[])[0].text;
    expect(await list()).toMatch(/^staging: .*project テスト環境$/);
    expect((await limited.callTool({ name: 'read_file', arguments: {} })).isError).toBeFalsy();
    const [app] = (await get('/apps')).filter((a: { projects: unknown }) => a.projects);
    expect(app.projects).toEqual([test.id]);

    // moving lobby into the project shows it at once; another account's project cannot be used
    expect((await send('PATCH', `/servers/${servers[0].id}`, { projectId: 'nope' })).status).toBe(400);
    expect((await send('PATCH', `/servers/${servers[0].id}`, { projectId: test.id })).status).toBe(200);
    expect((await list()).split('\n').map((l) => l.split(':')[0])).toEqual(['lobby', 'staging']);
    const lobbyCall = await limited.callTool({ name: 'read_file', arguments: { server: 'lobby' } });
    expect(lobbyCall.isError).toBeFalsy();
    // the activity log is written in the background
    let inTest: unknown[] = [];
    for (let i = 0; i < 50 && inTest.length < 2; i++) {
      await new Promise((r) => setTimeout(r, 50));
      inTest = await get(`/activity?project=${test.id}`);
    }
    expect(inTest.length).toBe(2);
    expect(await get(`/activity?project=${fallback.id}`)).toEqual([]);

    // only empty projects can be deleted; an app limited to nothing is refused
    expect((await send('DELETE', `/projects/${test.id}`)).status).toBe(409);
    expect((await send('DELETE', `/projects/${fallback.id}`)).status).toBe(204);
    expect((await send('PUT', `/access/${app.clientId}`, { projects: [] })).status).toBe(400);
    expect((await send('PUT', `/access/${app.clientId}`, { projects: null })).status).toBe(200);
    expect((await get('/apps')).find((a: { clientId: string }) => a.clientId === app.clientId).projects).toBeNull();
    await limited.close();
  });

  it('puts servers paired before projects into a default project', async () => {
    const owner = (await (await fetch(`${BASE}/api/v1/me`, { headers: { cookie: await signIn('henry@example.com') } })).json()).id;
    await cloud.db.query(`insert into craftmcp_server (id, owner_id, name, token_hash) values ('legacy', $1, 'old', 'h-legacy')`, [owner]);
    await new ProjectStore(cloud.db).migrate();
    const r = await cloud.db.query(`select p.name from craftmcp_server s join craftmcp_project p on p.id = s.project_id where s.id = 'legacy'`);
    expect(r.rows).toEqual([{ name: 'Main' }]);
  });

  it('lists and signs out other browsers, and exports the account', async () => {
    const laptop = await signIn('ivy@example.com');
    const phone = await signIn('ivy@example.com');
    const get = async (cookie: string, url: string) => fetch(`${BASE}/api/v1${url}`, { headers: { cookie } });
    const sessions = await (await get(laptop, '/sessions')).json();
    expect(sessions.length).toBe(2);
    expect(JSON.stringify(sessions)).not.toMatch(/token/i);
    const other = sessions.find((x: { current: boolean }) => !x.current);
    const mine = sessions.find((x: { current: boolean }) => x.current);
    expect((await fetch(`${BASE}/api/v1/sessions/${mine.id}`, { method: 'DELETE', headers: { cookie: laptop, origin: BASE } })).status).toBe(400);
    expect((await fetch(`${BASE}/api/v1/sessions/${other.id}`, { method: 'DELETE', headers: { cookie: laptop, origin: BASE } })).status).toBe(204);
    expect((await get(phone, '/me')).status).toBe(401);
    expect((await get(laptop, '/me')).status).toBe(200);

    await pair(laptop, 'ivy-server');
    const exported = await get(laptop, '/export');
    expect(exported.headers.get('content-disposition')).toMatch(/attachment; filename="craftmcp-export-/);
    const text = await exported.text();
    expect(JSON.parse(text)).toMatchObject({ account: { email: 'ivy@example.com' }, servers: [{ name: 'ivy-server', project: 'Main' }] });
    expect(text).not.toMatch(/cmcp_|token_hash/);
  });

  it('shows approvals on the dashboard and lets the owner answer them', async () => {
    const judy = await signIn('judy@example.com');
    const ws = await connectAgent(await pair(judy, 'judy-srv'));
    const answers: Record<string, unknown>[] = [];
    ws.on('message', (d) => {
      const m = JSON.parse(d.toString());
      if (m.type === 'approval_answer') answers.push(m);
    });
    ws.send(JSON.stringify({ type: 'approval', id: '4321', client: 'Test AI', tool: 'run_command', summary: 'run_command stop', expiresAt: Date.now() + 60_000 }));
    await new Promise((r) => setTimeout(r, 100));
    const list = await (await fetch(`${BASE}/api/v1/approvals`, { headers: { cookie: judy } })).json();
    expect(list).toMatchObject([{ server: 'judy-srv', id: '4321', summary: 'run_command stop', client: 'Test AI' }]);

    const answer = (cookie: string, body: unknown) => fetch(`${BASE}/api/v1/approvals/answer`, {
      method: 'POST', headers: { cookie, origin: BASE, 'content-type': 'application/json' }, body: JSON.stringify(body),
    });
    const mallory = await signIn('mallory@example.com');
    expect((await answer(mallory, { server: 'judy-srv', id: '4321', approve: true })).status).toBe(404);
    expect((await answer(judy, { server: 'judy-srv', id: '9999', approve: true })).status).toBe(404);
    expect((await answer(judy, { server: 'judy-srv', id: '4321', approve: false })).status).toBe(202);
    await until(() => answers.length === 1);
    expect(answers[0]).toMatchObject({ id: '4321', approve: false, by: 'judy' });

    ws.send(JSON.stringify({ type: 'approval_closed', id: '4321', outcome: 'denied', by: 'judy (dashboard)' }));
    await new Promise((r) => setTimeout(r, 100));
    expect(await (await fetch(`${BASE}/api/v1/approvals`, { headers: { cookie: judy } })).json()).toEqual([]);
  });

  it('runs world backup tools from the dashboard and streams calls live', async () => {
    const kim = await signIn('kim@example.com');
    const ws = await connectAgent(await pair(kim, 'kim-srv'), 'backup_world');
    const calls: Record<string, unknown>[] = [];
    ws.on('message', (d) => {
      const m = JSON.parse(d.toString());
      if (m.type === 'call') calls.push(m);
    });
    const id = (await (await fetch(`${BASE}/api/v1/servers`, { headers: { cookie: kim } })).json())[0].id as string;

    const ctrl = new AbortController();
    const stream = await fetch(`${BASE}/api/v1/live`, { headers: { cookie: kim }, signal: ctrl.signal });
    expect(stream.headers.get('content-type')).toContain('text/event-stream');
    const reader = stream.body!.getReader();
    let seen = '';
    const pump = (async () => {
      try {
        for (;;) {
          const { value, done } = await reader.read();
          if (done) return;
          seen += new TextDecoder().decode(value);
        }
      } catch { /* aborted */ }
    })();

    const run = (cookie: string, body: unknown) => fetch(`${BASE}/api/v1/servers/${id}/worlds`, {
      method: 'POST', headers: { cookie, origin: BASE, 'content-type': 'application/json' }, body: JSON.stringify(body),
    });
    const ok = await run(kim, { tool: 'backup_world', args: { world: 'world', extra: 'dropped', x1: 'not a number' } });
    expect(ok.status).toBe(200);
    expect(await ok.json()).toEqual({ ok: true, text: 'ran backup_world' });
    expect(calls.at(-1)).toMatchObject({ tool: 'backup_world', arguments: { world: 'world' } });
    expect(Object.keys(calls.at(-1)!.arguments as object)).toEqual(['world']);
    expect((await run(kim, { tool: 'restore_world', args: { backup: 'x.zip' } })).status).toBe(400);
    expect((await run(kim, { tool: 'run_command', args: { command: 'stop' } })).status).toBe(400);
    expect((await run(await signIn('lee@example.com'), { tool: 'backup_world' })).status).toBe(404);

    await until(() => /"kind":"end"[^\n]*"tool":"backup_world"/.test(seen));
    expect(seen).toMatch(/"kind":"start"[^\n]*"server":"kim-srv"[^\n]*"client":"Dashboard"/);
    ctrl.abort();
    await pump;
    const activity = await (await fetch(`${BASE}/api/v1/activity`, { headers: { cookie: kim } })).json();
    expect(activity[0]).toMatchObject({ server: 'kim-srv', tool: 'backup_world', client: 'Dashboard', ok: true });
  });

  it('notifies by email about approvals and offline servers', async () => {
    const kate = await signIn('kate@example.com');
    const put = (body: unknown) => fetch(`${BASE}/api/v1/notifications`, {
      method: 'PUT', headers: { cookie: kate, origin: BASE, 'content-type': 'application/json' }, body: JSON.stringify(body),
    });
    expect((await put({ discordWebhook: 'http://127.0.0.1/hook' })).status).toBe(400);
    expect((await put({ discordWebhook: 'https://evil.example/api/webhooks/123456/abcdefghijklmnopqrstuvwxyz' })).status).toBe(400);
    const saved = await (await put({ lang: 'ja', email: { approvals: true, offline: true },
      discordWebhook: 'https://discord.com/api/webhooks/1234567890/abcdefghijklmnopqrstuvwxyz_ABC' })).json();
    expect(saved).toMatchObject({ lang: 'ja', email: { approvals: true, offline: true }, discordWebhook: true });
    expect(JSON.stringify(saved)).not.toContain('abcdefghijklmnopqrstuvwxyz_ABC');
    // turn Discord off again, so the test does not call discord.com
    await put({ discord: { approvals: false, offline: false } });

    const ws = await connectAgent(await pair(kate, 'kate-srv'));
    mails.length = 0;
    ws.send(JSON.stringify({ type: 'approval', id: '1111', client: 'Test AI', tool: 'run_command', summary: 'run_command op kate', expiresAt: Date.now() + 60_000 }));
    await until(() => mails.some((m) => m.includes('kate@example.com') && m.includes('承認待ち: kate-srv')));

    ws.close();
    await until(() => mails.some((m) => m.includes('kate-srv がオフラインです')));
    await connectAgent(tokenOf.get('kate-srv')!);
    await until(() => mails.some((m) => m.includes('kate-srv がオンラインに戻りました')));
  });

  it('changes the email address with codes to the old and the new address', async () => {
    const cookie = await signIn('liam@example.com');
    await signIn('taken@example.com');
    const post = (path: string, body: unknown) => fetch(`${BASE}/api/auth${path}`, {
      method: 'POST', headers: { cookie, origin: BASE, 'content-type': 'application/json' }, body: JSON.stringify(body),
    });
    // without the code from the current address, nothing is sent to the new one
    expect((await post('/email-otp/request-email-change', { newEmail: 'liam2@example.com' })).ok).toBe(false);
    expect((await post('/email-otp/send-verification-otp', { email: 'liam@example.com', type: 'email-verification' })).ok).toBe(true);
    await until(() => codes.has('confirm:liam@example.com'));
    expect((await post('/email-otp/request-email-change', { newEmail: 'liam2@example.com', otp: '000000' })).ok).toBe(false);
    expect((await post('/email-otp/send-verification-otp', { email: 'liam@example.com', type: 'email-verification' })).ok).toBe(true);
    await new Promise((r) => setTimeout(r, 100));
    expect((await post('/email-otp/request-email-change', { newEmail: 'liam2@example.com', otp: codes.get('confirm:liam@example.com') })).ok).toBe(true);
    await until(() => codes.has('new-address:liam2@example.com'));
    expect((await post('/email-otp/change-email', { newEmail: 'liam2@example.com', otp: '000000' })).ok).toBe(false);
    mails.length = 0;
    const done = await post('/email-otp/change-email', { newEmail: 'liam2@example.com', otp: codes.get('new-address:liam2@example.com') });
    expect(done.ok).toBe(true);
    const me = await (await fetch(`${BASE}/api/v1/me`, { headers: { cookie } })).json();
    expect(me.email).toBe('liam2@example.com');
    await until(() => mails.some((m) => m.startsWith('mail to liam@example.com')));
    // an address that already has an account is never sent a code
    expect((await post('/email-otp/send-verification-otp', { email: 'liam2@example.com', type: 'email-verification' })).ok).toBe(true);
    await new Promise((r) => setTimeout(r, 200));
    const confirm = codes.get('confirm:liam2@example.com');
    codes.delete('new-address:taken@example.com');
    await post('/email-otp/request-email-change', { newEmail: 'taken@example.com', otp: confirm });
    await new Promise((r) => setTimeout(r, 200));
    expect(codes.has('new-address:taken@example.com')).toBe(false);
  });

  it('sends new accounts through the first-time setup and records the terms', async () => {
    const methods = await (await fetch(`${BASE}/api/v1/sign-in-methods`)).json();
    expect(methods).toMatchObject({ passkey: true, email: true });
    const cookie = await signIn('mia@example.com');
    const get = () => fetch(`${BASE}/api/v1/me`, { headers: { cookie } }).then((r) => r.json());
    expect((await get()).onboarded).toBe(false);
    const post = (body: unknown) => fetch(`${BASE}/api/v1/onboarding`, {
      method: 'POST', headers: { cookie, origin: BASE, 'content-type': 'application/json' }, body: JSON.stringify(body),
    });
    expect((await post({ project: 'Survival' })).status).toBe(400);
    const done = await (await post({ acceptTerms: true, project: 'Survival' })).json();
    expect(done.project).toMatchObject({ name: 'Survival' });
    const me = await get();
    expect(me.onboarded).toBe(true);
    expect(new Date(me.termsAcceptedAt).getTime()).toBeGreaterThan(Date.now() - 60_000);
    // a second run does not make another project
    await post({ acceptTerms: true, project: 'Other' });
    const list = await (await fetch(`${BASE}/api/v1/projects`, { headers: { cookie } })).json();
    expect(list.map((p: { name: string }) => p.name)).toEqual(['Survival']);
  });

  it('counts accounts from before the setup as having agreed to the first terms', async () => {
    const cookie = await signIn('olivia@example.com');
    const me = await (await fetch(`${BASE}/api/v1/me`, { headers: { cookie } })).json();
    await cloud.db.query(`update "user" set "createdAt" = '2026-12-01' where id = $1`, [me.id]);
    await cloud.db.query(`delete from craftmcp_profile where owner_id = $1`, [me.id]);
    await new ProfileStore(cloud.db).migrate();
    const after = await (await fetch(`${BASE}/api/v1/me`, { headers: { cookie } })).json();
    // they agreed to the first terms, so they are asked about the newer ones
    expect(after.onboarded).toBe(false);
    expect(new Date(after.termsAcceptedAt).toISOString()).toBe('2026-12-01T00:00:00.000Z');
  });

  it('offers passkey registration to signed-in accounts only', async () => {
    expect((await fetch(`${BASE}/api/auth/passkey/generate-register-options`)).ok).toBe(false);
    const cookie = await signIn('noah@example.com');
    const r = await fetch(`${BASE}/api/auth/passkey/generate-register-options`, { headers: { cookie } });
    expect(r.ok).toBe(true);
    const options = await r.json();
    expect(options.rp).toMatchObject({ name: 'CraftMCP', id: '127.0.0.1' });
    expect(options.user.name).toBe('noah@example.com');
  });

  it('counts downloads, and shows the site\'s numbers to admins only', async () => {
    const downloads = new Downloads(cloud.db, () => {});
    expect(downloads.isBot('Mozilla/5.0 (Macintosh) Chrome/140')).toBe(false);
    expect(downloads.isBot('Discordbot/2.0')).toBe(true);
    expect(downloads.isBot(undefined)).toBe(true);
    await cloud.db.query('delete from craftmcp_downloads');
    downloads.record('CraftMCP-Paper-9.9.9.jar', 'page');
    downloads.record('CraftMCP-Paper-9.9.9.jar', 'page');
    downloads.record('CraftMCP-Paper-9.9.9.jar', 'link');
    downloads.record('CraftMCP-Fabric-9.9.9+26.3.jar', 'page');
    await new Promise((r) => setTimeout(r, 200));

    const someone = await signIn('someone@example.com');
    expect((await fetch(`${BASE}/api/v1/admin/overview`, { headers: { cookie: someone } })).status).toBe(404);
    expect((await (await fetch(`${BASE}/api/v1/me`, { headers: { cookie: someone } })).json()).admin).toBe(false);

    const admin = await signIn('admin@example.com');
    expect((await (await fetch(`${BASE}/api/v1/me`, { headers: { cookie: admin } })).json()).admin).toBe(true);
    const overview = await (await fetch(`${BASE}/api/v1/admin/overview?days=7`, { headers: { cookie: admin } })).json();
    const stats = overview.downloads;
    expect(overview.days).toBe(7);
    expect(overview.accounts.total).toBeGreaterThan(1);
    expect(overview.accounts.daily).toHaveLength(7);
    expect(overview.ai.daily).toHaveLength(7);
    expect(overview.servers.paired).toBeGreaterThan(0);
    expect(overview.servers.software.length).toBeGreaterThan(0);
    expect(typeof overview.downloads.github.total).toBe('number');
    expect(stats.daily).toHaveLength(7);
    expect(stats.daily.at(-1).count).toBe(4);
    expect(stats.total).toBe(4);
    expect(stats.allTime).toBe(4);
    expect(stats.files[0]).toEqual({ file: 'CraftMCP-Paper-9.9.9.jar', count: 3, page: 2, link: 1 });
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

  it('tells search engines about every public page, in every language', async () => {
    if (!fs.existsSync(path.join(webRoot, 'pages.json'))) return; // web/ not built
    const get = async (p: string) => (await fetch(BASE + p, { headers: { accept: 'text/html' } })).text();
    const tools = await get('/ja/docs/tools');
    expect(tools).toContain('<html lang="ja">');
    expect(tools).toContain('<title>ツール · CraftMCP</title>');
    expect(tools).toMatch(/rel="canonical" href="[^"]+\/ja\/docs\/tools"/);
    expect(tools).toContain('hreflang="x-default"');
    expect(tools).not.toContain('noindex');
    expect(tools).toMatch(/<div id="root">.*<h1[^>]*>ツール<\/h1>/);
    expect(await get('/docs/tools')).toMatch(/rel="canonical" href="[^"]+\/en\/docs\/tools"/);
    expect(await get('/dashboard')).toContain('noindex');
    expect((await fetch(`${BASE}/xx/docs`, { headers: { accept: 'text/html' } })).status).toBe(404);
    const map = await get('/sitemap.xml');
    const addresses = [...map.matchAll(/<loc>([^<]+)/g)].map((m) => new URL(m[1]));
    expect(addresses.length).toBeGreaterThan(100);
    for (const a of addresses.filter((u) => /^\/(en|ja|fr)(\/|$)/.test(u.pathname))) {
      const page = await get(a.pathname);
      expect(page, a.href).not.toContain('noindex');
      expect(/name="description" content="([^"]*)"/.exec(page)?.[1].length, a.href).toBeGreaterThan(15);
    }
    expect(await get('/robots.txt')).toContain('/sitemap.xml');
  });
});

async function until(check: () => boolean, ms = 5000) {
  const end = Date.now() + ms;
  while (!check()) {
    if (Date.now() > end) throw new Error('timed out');
    await new Promise((r) => setTimeout(r, 50));
  }
}

describe('sign-in email language', () => {
  it('follows the website, then the browser', () => {
    expect(requestLang(new Headers({ 'x-craftmcp-lang': 'ja', 'accept-language': 'en-US' }))).toBe('ja');
    expect(requestLang(new Headers({ 'x-craftmcp-lang': 'en', 'accept-language': 'ja' }))).toBe('en');
    expect(requestLang(new Headers({ 'accept-language': 'ja-JP,ja;q=0.9' }))).toBe('ja');
    expect(requestLang(new Headers({ 'x-craftmcp-lang': 'fr' }))).toBe('fr');
    expect(requestLang(new Headers({ 'x-craftmcp-lang': 'de', 'accept-language': 'de-DE,pt-BR;q=0.8' }))).toBe('pt');
    expect(requestLang(new Headers({ 'accept-language': 'zh-TW,zh;q=0.9' }))).toBe('zh-TW');
    expect(requestLang(new Headers({ 'accept-language': 'zh-Hans-CN' }))).toBe('zh-CN');
    expect(requestLang(new Headers({ 'accept-language': 'ko-KR' }))).toBe('ko');
    expect(requestLang(undefined)).toBe('en');
  });
});
