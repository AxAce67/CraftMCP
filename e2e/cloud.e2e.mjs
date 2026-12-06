// End-to-end test of the hosted relay: sign in, pair a real Paper server with /craftmcp pair, authorize an MCP
// client with OAuth, use the server through it, and remove it again.
// usage: node e2e/cloud.e2e.mjs <serverDir> <java>   (run scripts/cloud-e2e.sh, which prepares everything)
import { spawn } from 'node:child_process';
import { createHash, randomBytes } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(new URL('../relay/package.json', import.meta.url));
const { Client, StreamableHTTPClientTransport } = await import(require.resolve('@modelcontextprotocol/client'));

const [dir, java] = process.argv.slice(2);
const PORT = 18788;
const BASE = `http://127.0.0.1:${PORT}`;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const results = [];
const check = (name, ok, detail = '') => { results.push(ok); console.log(`${ok ? 'PASS' : 'FAIL'} ${name} ${detail}`); };

let relayLog = '', serverLog = '';
const relay = spawn('node', [new URL('../relay/dist/main.js', import.meta.url).pathname, '--cloud'], {
  env: { ...process.env, CRAFTMCP_HOST: '127.0.0.1', CRAFTMCP_PORT: String(PORT), CRAFTMCP_PUBLIC_URL: BASE,
    DATABASE_URL: process.env.CRAFTMCP_TEST_DATABASE_URL, BETTER_AUTH_SECRET: 'e2e-secret-e2e-secret-e2e-secret-0123' },
});
relay.stderr.on('data', (d) => { relayLog += d; });
const server = spawn(java, ['-Xmx1G', '-Duser.language=en', '-jar', 'paper.jar', 'nogui'], { cwd: dir });
const minecraft = server; // the dashboard part below has its own `server`
server.stdout.on('data', (d) => { serverLog += d; });
server.stderr.on('data', (d) => { serverLog += d; });
const cmd = (c) => server.stdin.write(c + '\n');
const plain = (s) => s.replace(/\x1b\[[0-9;]*m/g, '');
async function wait(get, re, ms = 240000) {
  const end = Date.now() + ms;
  while (Date.now() < end) { const m = re.exec(plain(get())); if (m) return m; await sleep(200); }
  throw new Error('timeout waiting for ' + re);
}
const json = { 'content-type': 'application/json', origin: BASE };

try {
  await wait(() => relayLog, /\(cloud\) on port/, 60000);
  await wait(() => serverLog, /Done \(/);
  check('an unpaired server does not connect', /Not connected yet: run \/craftmcp pair/.test(plain(serverLog)));

  // sign in with an emailed code (written to the relay log without SMTP)
  const email = 'owner@example.com';
  await fetch(`${BASE}/api/auth/email-otp/send-verification-otp`, { method: 'POST', headers: json, body: JSON.stringify({ email, type: 'sign-in' }) });
  const otp = (await wait(() => relayLog, /sign-in code for \S+: (\d{6})/, 10000))[1];
  const signIn = await fetch(`${BASE}/api/auth/sign-in/email-otp`, { method: 'POST', headers: json, body: JSON.stringify({ email, otp }) });
  const cookie = signIn.headers.getSetCookie().map((c) => c.split(';')[0]).join('; ');
  check('sign in with an emailed code', signIn.ok && cookie.includes('craftmcp'));

  // pair
  cmd('craftmcp pair');
  const code = (await wait(() => serverLog, /Pairing code ([0-9A-Z]{4}-[0-9A-Z]{4})/, 20000))[1];
  check('/craftmcp pair shows a code', !!code, code);
  const pending = await (await fetch(`${BASE}/api/v1/pair/${code}`, { headers: { cookie } })).json();
  check('the pairing page names the server', pending.name === 'lobby' && /Paper/.test(pending.version));
  const confirmed = await fetch(`${BASE}/api/v1/pair`, { method: 'POST', headers: { cookie, origin: BASE, ...json }, body: JSON.stringify({ code }) });
  check('the owner confirms the code', confirmed.ok);
  await wait(() => serverLog, /Connected to the account of owner@example\.com as lobby/, 20000);
  await wait(() => relayLog, /agent lobby of \S+ connected/, 20000);
  const cfg = fs.readFileSync(path.join(dir, 'plugins/CraftMCP/config.yml'), 'utf8');
  check('the token is stored in config.yml', /token: cmcp_[\w-]+/.test(cfg) && cfg.includes('server-name: lobby'));

  // an AI client authorizes with OAuth
  const redirect = 'http://localhost:33418/callback';
  const reg = await (await fetch(`${BASE}/api/auth/oauth2/register`, { method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ client_name: 'E2E AI', redirect_uris: [redirect], token_endpoint_auth_method: 'none', grant_types: ['authorization_code', 'refresh_token'], response_types: ['code'] }) })).json();
  const verifier = randomBytes(32).toString('base64url');
  const q = new URLSearchParams({ response_type: 'code', client_id: reg.client_id, redirect_uri: redirect, scope: 'openid offline_access',
    code_challenge: createHash('sha256').update(verifier).digest('base64url'), code_challenge_method: 'S256', state: 'x', resource: `${BASE}/mcp` });
  const auth = await fetch(`${BASE}/api/auth/oauth2/authorize?${q}`, { headers: { cookie }, redirect: 'manual' });
  const consentUrl = new URL(auth.headers.get('location') ?? (await auth.json()).url, BASE);
  const named = await (await fetch(`${BASE}/api/v1/oauth-client?client_id=${encodeURIComponent(consentUrl.searchParams.get('client_id'))}`)).json();
  check('the consent page names the AI client', consentUrl.pathname === '/consent' && named.name === 'E2E AI');
  const consent = await (await fetch(`${BASE}/api/auth/oauth2/consent`, { method: 'POST', headers: { cookie, ...json }, body: JSON.stringify({ accept: true, oauth_query: consentUrl.search.slice(1) }) })).json();
  const authCode = new URL(consent.url ?? consent.redirect_uri).searchParams.get('code');
  const token = await (await fetch(`${BASE}/api/auth/oauth2/token`, { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'authorization_code', code: authCode, redirect_uri: redirect, client_id: reg.client_id, code_verifier: verifier, resource: `${BASE}/mcp` }) })).json();
  check('OAuth gives the AI client an access token', !!token.access_token);

  const client = new Client({ name: 'e2e-ai', version: '1.0.0' });
  await client.connect(new StreamableHTTPClientTransport(new URL(`${BASE}/mcp`), { requestInit: { headers: { authorization: `Bearer ${token.access_token}` } } }));
  const tools = (await client.listTools()).tools.map((t) => t.name);
  check('the AI sees the paired server\'s tools', tools.includes('server_status') && tools.includes('read_file'), `(${tools.length})`);
  const status = await client.callTool({ name: 'server_status', arguments: {} });
  check('the AI can use the server', !status.isError && /TPS/.test(status.content[0].text));

  // a dangerous command waits; the owner answers it on the dashboard
  const approvals = () => fetch(`${BASE}/api/v1/approvals`, { headers: { cookie } }).then((r) => r.json());
  const answer = (id, approve) => fetch(`${BASE}/api/v1/approvals/answer`, {
    method: 'POST', headers: { cookie, origin: BASE, 'content-type': 'application/json' }, body: JSON.stringify({ server: 'lobby', id, approve }),
  });
  const waitApproval = async (summary) => {
    for (let i = 0; i < 100; i++) {
      const found = (await approvals()).find((a) => a.summary.includes(summary));
      if (found) return found;
      await sleep(100);
    }
    throw new Error('no approval request for ' + summary);
  };
  const player = `e2e_${Date.now() % 100000}`;
  const opCall = client.callTool({ name: 'run_command', arguments: { command: `op ${player}` } });
  const opRequest = await waitApproval(`op ${player}`);
  check('a dangerous command shows up on the dashboard', opRequest.client === 'E2E AI' && opRequest.expiresAt > Date.now());
  check('the owner approves it there', (await answer(opRequest.id, true)).status === 202);
  const opped = await opCall;
  check('the approved command runs', !opped.isError && opped.content[0].text.includes(player), opped.content[0].text);
  check('the server says who approved it', new RegExp(`approved AI action .*op ${player}`).test(plain(serverLog)) && /\(dashboard\)/.test(plain(serverLog)));
  check('it is gone from the dashboard', (await approvals()).length === 0);
  const stopCall = client.callTool({ name: 'run_command', arguments: { command: 'stop' } });
  const stopRequest = await waitApproval('stop');
  await answer(stopRequest.id, false);
  const stopped = await stopCall;
  await sleep(1000);
  check('a command denied on the dashboard does not run', stopped.isError && minecraft.exitCode === null);

  relayLog = '';
  cmd('craftmcp reload');
  await wait(() => relayLog, /agent lobby of \S+ connected/, 30000);
  check('the stored token works after a reload', true);

  // the dashboard shows the server, its tools and what the AI did
  const [server] = await (await fetch(`${BASE}/api/v1/servers`, { headers: { cookie } })).json();
  const detail = await (await fetch(`${BASE}/api/v1/servers/${server.id}`, { headers: { cookie } })).json();
  check('the dashboard lists the server online with its tools', server.online && detail.toolList.some((t) => t.name === 'server_status'));
  const activity = await (await fetch(`${BASE}/api/v1/activity`, { headers: { cookie } })).json();
  check('the activity log has the call', activity.some((a) => a.tool === 'server_status' && a.client === 'E2E AI' && a.ok));

  // remove it from the account
  await fetch(`${BASE}/api/v1/servers/${server.id}`, { method: 'DELETE', headers: { cookie, origin: BASE } });
  await wait(() => serverLog, /relay .*(401|closed)/i, 20000);
  const after = (await client.listTools()).tools.map((t) => t.name);
  check('a removed server is gone and cannot reconnect', !after.includes('server_status'));
  await client.close();

  const errors = plain(serverLog).split('\n').filter((l) => /ERROR|Exception/.test(l) && /CraftMCP/i.test(l));
  check('no errors in the server log', errors.length === 0, errors.slice(0, 3).join(' | '));
} catch (e) {
  check('test ran to the end', false, e.message);
} finally {
  cmd('stop');
  await Promise.race([new Promise((r) => server.on('exit', r)), sleep(30000)]);
  server.kill();
  relay.kill();
}
const failed = results.filter((r) => !r).length;
console.log(failed ? `${failed} FAILED` : 'ALL PASSED');
if (failed) {
  fs.writeFileSync(path.join(dir, 'relay.log'), relayLog);
  console.log(`logs: ${dir}/logs/latest.log, ${dir}/relay.log`);
}
process.exit(failed ? 1 : 0);
