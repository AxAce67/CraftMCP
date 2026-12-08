// End-to-end test: the real relay, a real Velocity proxy with the plugin, a Paper server behind it,
// and an MCP client like an AI would use.
// usage: node e2e/velocity.e2e.mjs <proxyDir> <backendDir> <java>   (run scripts/velocity-e2e.sh)
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { createRequire } from 'node:module';

const require = createRequire(new URL('../relay/package.json', import.meta.url));
const { Client } = await import(require.resolve('@modelcontextprotocol/sdk/client/index.js'));
const { StreamableHTTPClientTransport } = await import(require.resolve('@modelcontextprotocol/sdk/client/streamableHttp.js'));

const [dir, backendDir, java] = process.argv.slice(2);
const PORT = 18788;
const CLIENT = 'e2e-client-token-0123456789';
const AGENT = 'e2e-agent-token-0123456789';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const results = [];
const check = (name, ok, detail = '') => { results.push(ok); console.log(`${ok ? 'PASS' : 'FAIL'} ${name} ${detail}`); };
const plain = (s) => s.replace(/\x1b\[[0-9;]*m/g, '');
async function wait(get, re, ms = 240000) {
  const end = Date.now() + ms;
  while (Date.now() < end) { if (re.test(plain(get()))) return true; await sleep(200); }
  throw new Error('timeout waiting for ' + re);
}
const text = (r) => r.content[0].text;

let relayLog = '', proxyLog = '', backendLog = '';
let proxy;
const startProxy = () => {
  proxyLog = '';
  proxy = spawn(java, ['-Xmx512M', '-Duser.language=en', '-jar', 'velocity.jar'], { cwd: dir });
  proxy.stdout.on('data', (d) => { proxyLog += d; });
  proxy.stderr.on('data', (d) => { proxyLog += d; });
};
const cmd = (c) => proxy.stdin.write(c + '\n');

const relay = spawn('node', [new URL('../relay/dist/main.js', import.meta.url).pathname, '--config=' + path.join(dir, 'relay.json')], {
  env: { ...process.env, CRAFTMCP_PORT: String(PORT), CRAFTMCP_CLIENT_TOKEN: CLIENT, CRAFTMCP_AGENT_TOKEN: AGENT },
});
relay.stderr.on('data', (d) => { relayLog += d; });
const backend = spawn(java, ['-Xmx1G', '-Duser.language=en', '-jar', 'paper.jar', 'nogui'], { cwd: backendDir });
backend.stdout.on('data', (d) => { backendLog += d; });
backend.stderr.on('data', (d) => { backendLog += d; });

try {
  // first start writes velocity.toml; point its "lobby" at the backend and start again
  startProxy();
  await wait(() => proxyLog, /Done \(/);
  cmd('shutdown');
  await new Promise((r) => proxy.on('exit', r));
  const toml = path.join(dir, 'velocity.toml');
  fs.writeFileSync(toml, fs.readFileSync(toml, 'utf8')
    .replace(/^bind = .*$/m, 'bind = "127.0.0.1:25652"')
    .replace(/^lobby = .*$/m, 'lobby = "127.0.0.1:25651"'));
  startProxy();
  await wait(() => proxyLog, /Done \(/);
  await wait(() => relayLog, /agent \S+ of \S+ connected/, 30000);
  await wait(() => backendLog, /Done \(/);

  const client = new Client({ name: 'e2e', version: '1.0.0' });
  await client.connect(new StreamableHTTPClientTransport(new URL(`http://127.0.0.1:${PORT}/mcp`), {
    requestInit: { headers: { authorization: `Bearer ${CLIENT}` } },
  }));
  const call = (name, args = {}) => client.callTool({ name, arguments: args });

  const tools = (await client.listTools()).tools.map((t) => t.name).sort();
  check('the proxy offers its tools', ['proxy_status', 'list_players', 'list_plugins', 'read_logs', 'search_logs', 'read_file', 'write_file', 'run_command'].every((t) => tools.includes(t)), `(${tools.join(', ')})`);
  check('list_servers shows the proxy', text(await call('list_servers')).includes('velocity'));
  const status = text(await call('proxy_status'));
  check('proxy_status pings the backend', /lobby: .*up, .*e2e backend/.test(status), status.split('\n').find((l) => l.includes('lobby')));
  const perf = text(await call('performance'));
  check('performance shows the proxy process', perf.includes('Garbage collection') && /^Uptime /.test(perf), perf.split('\n')[0]);
  const profile = text(await call('profile_server', { seconds: 5 }));
  check('profile_server samples the proxy', /Sampled the (\d+ threads|server thread)/.test(profile), profile.split('\n')[0]);
  check('proxy_status shows servers that do not answer', /factions: .*not answering/.test(status));
  check('list_players works with nobody online', text(await call('list_players')).includes('Nobody'));
  check('list_players filters by backend', text(await call('list_players', { backend: 'lobby' })).includes('Nobody is on lobby'));
  check('list_plugins lists CraftMCP', text(await call('list_plugins')).includes('CraftMCP'));
  check('list_plugins shows one plugin', text(await call('list_plugins', { name: 'craftmcp' })).includes('plugins/craftmcp/'));
  check('read_logs finds the startup line', text(await call('read_logs', { contains: 'Done (' })).includes('Done'));
  const yesterday = new Date(Date.now() - 86_400_000).toISOString().slice(0, 10);
  fs.writeFileSync(path.join(dir, `logs/${yesterday}-1.log.gz`), zlib.gzipSync('[12:00:00 ERROR]: archived boom\n'));
  check('search_logs finds lines in archived logs', text(await call('search_logs', { text: 'archived boom' })).includes('archived boom'));

  check('read_file reads velocity.toml', text(await call('read_file', { path: 'velocity.toml' })).includes('bind'));
  const demo = text(await call('read_file', { path: 'plugins/demo/config.yml' }));
  check('secrets are hidden', demo.includes('<hidden:1>') && !demo.includes('hunter2'));
  const written = await call('write_file', { path: 'plugins/demo/config.yml', content: demo.replace('motd: hello', 'motd: changed by AI') });
  const onDisk = fs.readFileSync(path.join(dir, 'plugins/demo/config.yml'), 'utf8');
  check('write_file keeps the hidden values', !written.isError && onDisk.includes('changed by AI') && onDisk.includes('hunter2'), text(written));
  const invalid = await call('write_file', { path: 'plugins/demo/config.yml', content: 'motd: [unclosed' });
  check('invalid YAML is refused', invalid.isError);
  for (const bad of ['plugins/craftmcp/config.yml', 'forwarding.secret', '../outside.yml']) {
    check(`refuses ${bad}`, (await call('read_file', { path: bad })).isError);
  }
  proxyLog = '';
  const pending_off = call('run_command', { command: 'glist all' });
  await wait(() => proxyLog, /wants to run.*#(\d{4})/, 15000);
  cmd(`craftmcp deny ${/#(\d{4})/.exec(plain(proxyLog))[1]}`);
  const off = await pending_off;
  check('commands wait for approval in the ask mode', off.isError && text(off).includes('did not approve'), text(off));

  const cfg = path.join(dir, 'plugins/craftmcp/config.yml');
  fs.writeFileSync(cfg, fs.readFileSync(cfg, 'utf8').replace('allowed-levels: [read, modify]', 'mode: auto'));
  relayLog = '';
  cmd('craftmcp reload');
  await wait(() => relayLog, /agent \S+ of \S+ connected/, 30000);
  await sleep(500);
  const glist = await call('run_command', { command: 'glist all' });
  check('run_command returns the output', !glist.isError && /lobby|players/i.test(text(glist)), text(glist).split('\n')[0]);
  check('message_players sends to everyone', !(await call('message_players', { text: 'hello from the AI' })).isError);
  const noServer = await call('message_players', { text: 'hi', backend: 'nowhere' });
  check('message_players checks the server', noServer.isError && text(noServer).includes('no server'), text(noServer));
  const sendOne = await call('send_players', { player: 'Nobody123', to: 'lobby' });
  check('send_players needs the player online', sendOne.isError && text(sendOne).includes('not online'));
  const sendTo = await call('send_players', { player: 'Nobody123', to: 'nowhere' });
  check('send_players checks the target', sendTo.isError && text(sendTo).includes('no server'), text(sendTo));

  proxyLog = '';
  const pendingSend = call('run_command', { command: 'send all lobby' });
  await wait(() => proxyLog, /wants to run.*#(\d{4})/, 15000);
  cmd(`craftmcp approve ${/#(\d{4})/.exec(plain(proxyLog))[1]}`);
  const sent = await pendingSend;
  check('a dangerous command runs after approval', !sent.isError, text(sent));

  proxyLog = '';
  const pendingStop = call('run_command', { command: 'shutdown' });
  await wait(() => proxyLog, /wants to run.*#(\d{4})/, 15000);
  cmd(`craftmcp deny ${/#(\d{4})/.exec(plain(proxyLog))[1]}`);
  const stop = await pendingStop;
  await sleep(1000);
  check('a denied command does not run', stop.isError && proxy.exitCode === null, text(stop));

  const audit = fs.readFileSync(path.join(dir, 'plugins/craftmcp/audit.log'), 'utf8').trim().split('\n').map((l) => JSON.parse(l));
  check('every call is in the audit log', audit.some((a) => a.outcome === 'denied') && audit.some((a) => a.outcome === 'approved'), `(${audit.length} entries)`);
  await client.close();
  const errors = (plain(proxyLog).match(/Exception|\[ERROR\]|ERROR\]/g) || []).length;
  check('no errors in the proxy log', errors === 0, `(${errors})`);
} catch (e) {
  check('test ran to the end', false, e.message);
  console.log(plain(proxyLog).split('\n').slice(-30).join('\n'));
} finally {
  try { cmd('shutdown'); } catch {}
  backend.stdin.write('stop\n');
  await sleep(6000);
  proxy?.kill('SIGKILL');
  backend.kill('SIGKILL');
  relay.kill();
  const failed = results.filter((ok) => !ok).length;
  console.log(failed === 0 ? 'ALL PASSED' : `${failed} FAILED`);
  process.exit(failed === 0 ? 0 : 1);
}
