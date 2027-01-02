// End-to-end test: the real relay, a real Fabric or NeoForge server with the mod, and an MCP client like an AI
// would use. usage: node e2e/mod.e2e.mjs <fabric|neoforge> <serverDir> <java> <server args...>
// (run scripts/fabric-e2e.sh or scripts/neoforge-e2e.sh, which prepare everything)
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(new URL('../relay/package.json', import.meta.url));
const { Client } = await import(require.resolve('@modelcontextprotocol/sdk/client/index.js'));
const { StreamableHTTPClientTransport } = await import(require.resolve('@modelcontextprotocol/sdk/client/streamableHttp.js'));

const [loader, dir, java, ...serverArgs] = process.argv.slice(2);
const FABRIC = loader === 'fabric';
// Before 1.21.11 game rules were camelCase.
const KEEP_INVENTORY = /^1\.21(\.([0-9]|10))?$/.test(process.env.MC ?? '') ? 'keepInventory' : 'keep_inventory';
const PORT = 18787;
const CLIENT = 'e2e-client-token-0123456789';
const AGENT = 'e2e-agent-token-0123456789';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const results = [];
const check = (name, ok, detail = '') => { results.push(ok); console.log(`${ok ? 'PASS' : 'FAIL'} ${name} ${detail}`); };

let relayLog = '', serverLog = '';
const relay = spawn('node', [new URL('../relay/dist/main.js', import.meta.url).pathname, '--config=' + path.join(dir, 'relay.json')], {
  env: { ...process.env, CRAFTMCP_PORT: String(PORT), CRAFTMCP_CLIENT_TOKEN: CLIENT, CRAFTMCP_AGENT_TOKEN: AGENT },
});
relay.stderr.on('data', (d) => { relayLog += d; });
let server;
let serverExited = false;
function startServer() {
  serverExited = false;
  server = spawn(java, ['-Xmx1G', '-Duser.language=en', ...serverArgs, 'nogui'], { cwd: dir });
  server.once('exit', () => { serverExited = true; });
  server.stdout.on('data', (d) => { serverLog += d; });
  server.stderr.on('data', (d) => { serverLog += d; });
}
startServer();
const cmd = (c) => server.stdin.write(c + '\n');
const plain = (s) => s.replace(/\x1b\[[0-9;]*m/g, '');
// Lines with an error or exception, to show what went wrong.
// Not counted: on Linux, NeoForge 26.3's debug.log appender fails on Netty's message that kqueue (macOS only)
// is missing, when the server opens its port. Harmless, and not from CraftMCP.
// NeoForge 1.21.9 says at every start, also without mods, that it has no log selector of its own.
const known = /io\.netty\.channel\.kqueue|Only supported on OSX\/BSD|MLClassLoaderContextSelector/;
const isError = (l) => /Exception|\/ERROR\]/.test(l) && !known.test(l);
const errorLines = (log) => plain(log).split('\n').filter(isError);
// The lines before the first error, which usually say what failed.
const errorContext = (log) => {
  const lines = plain(log).split('\n');
  const i = lines.findIndex(isError);
  return i < 0 ? '' : lines.slice(Math.max(0, i - 25), i + 15).join('\n');
};
async function wait(get, re, ms = 240000) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    if (re.test(plain(get()))) return true;
    // A server that stopped on its own (a mod it refused, a crash) will never print what we wait for.
    if (serverExited && get === serverLogGetter) {
      console.log(plain(serverLog).split('\n').slice(-60).join('\n'));
      throw new Error('the server stopped while waiting for ' + re);
    }
    await sleep(200);
  }
  throw new Error('timeout waiting for ' + re);
}
const text = (r) => r.content[0].text;
function serverLogGetter() { return serverLog; }

try {
  await wait(serverLogGetter, /Done \(/);
  await wait(() => relayLog, /agent \S+ of \S+ connected/);
  const client = new Client({ name: 'e2e', version: '1.0.0' });
  await client.connect(new StreamableHTTPClientTransport(new URL(`http://127.0.0.1:${PORT}/mcp`), {
    requestInit: { headers: { authorization: `Bearer ${CLIENT}` } },
  }));
  const call = (name, args = {}) => client.callTool({ name, arguments: args });

  const tools = (await client.listTools()).tools.map((t) => t.name).sort();
  const expected = ['list_files', 'read_file', 'run_command', 'server_status', 'write_file', 'list_mods', 'backup_world',
    'world_stats', 'world_settings', 'profile_server', 'player_info', 'player_inventory', 'mod_updates', 'install_mod',
    'block_history', 'access_lists', 'search_logs'];
  check('the mod offers the same tools as Paper', expected.every((t) => tools.includes(t)), `(${tools.length} tools; missing ${expected.filter((t) => !tools.includes(t))})`);
  check('list_servers shows the server', text(await call('list_servers')).includes(loader));
  const status = text(await call('server_status'));
  check('server_status', /TPS \d/.test(status) && status.includes(FABRIC ? 'Fabric Loader' : 'NeoForge '), status.split('\n')[0]);
  check('read_logs finds the startup line', text(await call('read_logs', { contains: 'Done (' })).includes('Done'));
  const perf = text(await call('performance'));
  check('performance shows tick times and GC', /median .* ms/.test(perf) && perf.includes('Garbage collection'), perf.split('\n')[1]);
  const mods = text(await call('list_mods'));
  check('list_mods lists the mods', mods.includes('craftmcp 0.') && (!FABRIC || mods.includes('fabric-api ')), mods.split('\n')[0]);
  check('list_players says nobody is online', text(await call('list_players')) === 'Nobody is online.');
  const stats = text(await call('world_stats'));
  check('world_stats counts each dimension', stats.includes('== minecraft:overworld ==') && stats.includes('== minecraft:the_nether ==')
    && /Loaded chunks: \d+ \(ticking: \d+\)/.test(stats), stats.split('\n')[1]);
  const settings = text(await call('world_settings', { world: 'overworld', rule: 'keep' }));
  check('world_settings shows game rules', new RegExp(`${KEEP_INVENTORY} = (true|false)`).test(settings) && /^Difficulty /m.test(settings), settings.split('\n')[1]);
  const mine = text(await call('list_mods', { name: 'craftmcp' }));
  check('list_mods shows one mod with its config', mine.includes('(id craftmcp)') && mine.includes('Config: config/craftmcp/'), mine.split('\n').pop());
  const nobody = await call('player_info', { name: 'Nobody123' });
  // Some server profile caches return the name in lowercase.
  check('player_info knows who never played', nobody.isError &&
    /^(?:Nobody123 has never played on this server|Nobody named Nobody123 has played on this server)\.$/i.test(text(nobody)), text(nobody));
  const inv = await call('player_inventory', { name: 'Nobody123' });
  check('player_inventory needs the player online', inv.isError && text(inv).includes('not online'));
  const history = await call('block_history', { player: 'Steve' });
  check('block_history reads the block log', !history.isError && text(history).startsWith('No records for Steve'), text(history));
  const profile = text(await call('profile_server', { seconds: 5 }));
  check('profile_server samples the server', profile.includes('Sampled the server thread') && profile.includes('Busy'), profile.split('\n')[1]);
  const updates = await call('mod_updates');
  check('mod_updates asks Modrinth about the mods', !updates.isError && /updates|Modrinth/i.test(text(updates)), text(updates).split('\n')[0]);
  const access = text(await call('access_lists'));
  check('access_lists shows the whitelist and operators', /^Whitelist: (on|off)/.test(access) && access.includes('Operators ('), access.split('\n')[0]);
  const backup = await call('backup_world');
  check('backup_world zips the world', !backup.isError && /backups\/worlds\/world-\d{8}-\d{6}\.zip/.test(text(backup)), text(backup));
  check('list_world_backups lists it', /world-\d{8}-\d{6}\.zip/.test(text(await call('list_world_backups'))));
  const backupZip = /world-\d{8}-\d{6}\.zip/.exec(text(backup))[0];
  fs.writeFileSync(path.join(dir, 'world/craftmcp-e2e-marker.txt'), 'after the backup');

  check('list_files shows config folders', text(await call('list_files', { path: 'config' })).includes('config/demo/'));
  const demo = text(await call('read_file', { path: 'config/demo/config.yml' }));
  check('secrets are hidden', demo.includes('<hidden:1>') && !demo.includes('hunter2') && demo.includes('motd: hello'));
  const written = await call('write_file', { path: 'config/demo/config.yml', content: demo.replace('motd: hello', 'motd: changed by AI') });
  const onDisk = fs.readFileSync(path.join(dir, 'config/demo/config.yml'), 'utf8');
  check('write_file keeps the hidden values', !written.isError && onDisk.includes('motd: changed by AI') && onDisk.includes('hunter2'), text(written));
  const invalid = await call('write_file', { path: 'config/demo/config.yml', content: 'motd: [unclosed' });
  check('invalid YAML is refused', invalid.isError && fs.readFileSync(path.join(dir, 'config/demo/config.yml'), 'utf8') === onDisk);
  for (const bad of ['../outside.yml', 'world/level.dat', 'config/craftmcp/config.yml', 'eula.txt']) {
    check(`refuses ${bad}`, (await call('read_file', { path: bad })).isError);
  }
  serverLog = '';
  const pending_notAllowed = call('run_command', { command: 'time set day' });
  await wait(() => serverLog, /wants to run.*#(\d{4})/, 15000);
  cmd(`craftmcp deny ${/#(\d{4})/.exec(plain(serverLog))[1]}`);
  const notAllowed = await pending_notAllowed;
  check('commands wait for approval in the ask mode', notAllowed.isError && text(notAllowed).includes('did not approve'), text(notAllowed));

  const cfgPath = path.join(dir, 'config/craftmcp/config.yml');
  fs.writeFileSync(cfgPath, fs.readFileSync(cfgPath, 'utf8').replace('allowed-levels: [read, modify]', 'mode: auto'));
  relayLog = '';
  cmd('craftmcp reload');
  await wait(() => relayLog, /agent \S+ of \S+ connected/, 30000);
  await sleep(500);
  const time = await call('run_command', { command: 'time set 1000' });
  check('run_command returns the output', !time.isError && /1000/.test(text(time)), text(time));
  const unknownCmd = await call('run_command', { command: 'notacommand here' });
  check('an unknown command is an error', unknownCmd.isError, text(unknownCmd));
  const scheduled = await call('schedule_command', { command: 'say scheduled hello', minutes: 30 });
  check('schedule_command schedules', !scheduled.isError && text(scheduled).startsWith('Scheduled #1'), text(scheduled));
  check('cancel_scheduled cancels it', !(await call('cancel_scheduled', { id: 1 })).isError);

  const approveNext = async (pending) => {
    await wait(() => serverLog, /wants to run.*#(\d{4})/, 15000);
    const ids = [...plain(serverLog).matchAll(/wants to run.*#(\d{4})/g)];
    cmd(`craftmcp approve ${ids[ids.length - 1][1]}`);
    return pending;
  };
  serverLog = '';
  const op = await approveNext(call('run_command', { command: 'op Steve' }));
  check('a dangerous command runs after approval', !op.isError, text(op));
  check('world_rule sets the time', !(await call('world_rule', { setting: 'time', value: 'noon' })).isError);
  serverLog = '';
  const rule = await approveNext(call('world_rule', { setting: 'gamerule', rule: KEEP_INVENTORY, value: 'true' }));
  check('world_rule changes a game rule after approval', !rule.isError && new RegExp(`${KEEP_INVENTORY}.*true`).test(text(rule)), text(rule));
  const weather = await call('world_rule', { setting: 'weather', value: 'rain', minutes: 5 });
  check('world_rule sets the weather', !weather.isError, text(weather));
  check('message_players broadcasts', !(await call('message_players', { text: 'hello from the AI' })).isError);
  const give = await call('give_item', { player: 'Nobody123', item: 'diamond', amount: 3 });
  check('give_item needs the player online', give.isError, text(give));
  const warn = await call('moderate_player', { player: 'Nobody123', action: 'warn', reason: 'test' });
  check('moderate_player warn needs the player online', warn.isError && text(warn).includes('not online'));
  serverLog = '';
  const ban = await approveNext(call('moderate_player', { player: 'Notch', action: 'ban', reason: 'e2e', minutes: 5 }));
  check('a ban can end after some minutes', !ban.isError && text(ban).includes('The ban ends in 5 minutes'), text(ban));
  const banned = JSON.parse(fs.readFileSync(path.join(dir, 'banned-players.json'), 'utf8'));
  // The server writes the name in small letters when Mojang does not answer.
  check('the ban has its end in banned-players.json', banned.some((b) => b.name.toLowerCase() === 'notch' && b.expires !== 'forever'), JSON.stringify(banned));
  serverLog = '';
  const nowhere = await call('restore_world', { backup: backupZip, x1: 0, z1: 0, x2: 10, z2: 10, dimension: 'nowhere' });
  check('an unknown dimension is refused before asking anyone', nowhere.isError && text(nowhere).includes('No dimension')
    && !serverLog.includes('wants to run restore_world'), text(nowhere));
  serverLog = '';
  const area = await approveNext(call('restore_world', { backup: backupZip, x1: 0, z1: 0, x2: 10, z2: 10, dimension: 'nether' }));
  check('an area restore in one dimension is planned', !area.isError && text(area).includes('in minecraft:the_nether'), text(area));
  check('cancel_world_restore cancels it', !(await call('cancel_world_restore')).isError);
  serverLog = '';
  const planned = await approveNext(call('restore_world', { backup: backupZip }));
  check('restore_world plans a restore after approval', !planned.isError && text(planned).startsWith('Planned: world from'), text(planned));
  check('nothing changes before the restart', fs.existsSync(path.join(dir, 'world/craftmcp-e2e-marker.txt')));
  check('schedule_command for the restart test', !(await call('schedule_command', { command: 'say kept', minutes: 600, repeat_minutes: 60 })).isError);

  serverLog = '';
  const pendingStop = call('run_command', { command: 'stop' });
  await wait(() => serverLog, /wants to run.*#(\d{4})/, 15000);
  cmd(`craftmcp deny ${/#(\d{4})/.exec(plain(serverLog))[1]}`);
  const stop = await pendingStop;
  check('a denied command does not run', stop.isError && !/Stopping the server/.test(plain(serverLog)), text(stop));

  const audit = fs.readFileSync(path.join(dir, 'config/craftmcp/audit.log'), 'utf8').trim().split('\n').map((l) => JSON.parse(l));
  check('every call is in the audit log', audit.length >= 10 && audit.some((a) => a.outcome === 'denied') && audit.some((a) => a.outcome === 'approved'), `(${audit.length} entries)`);
  await client.close();

  const errors = errorLines(serverLog).length;
  check('no errors in the server log', errors === 0, `(${errors})`);

  const exited = new Promise((r) => server.once('exit', r));
  cmd('stop');
  if (loader === 'neoforge' && process.env.MC === '1.21.2') {
    // This NeoForge (a beta) never ends after a stop, also without mods.
    await wait(serverLogGetter, /All dimensions are saved/);
    await sleep(3000);
    server.kill('SIGKILL');
  }
  await exited;
  serverLog = '';
  relayLog = '';
  startServer();
  await wait(serverLogGetter, /Done \(/);
  check('the restore happens at the next start', /Restored world from world-\d{8}-\d{6}\.zip/.test(plain(serverLog))
    && !fs.existsSync(path.join(dir, 'world/craftmcp-e2e-marker.txt')));
  const kept = fs.readdirSync(path.join(dir, 'backups/worlds/replaced'));
  check('the world as it was is kept', kept.length === 1 && fs.existsSync(path.join(dir, 'backups/worlds/replaced', kept[0], 'craftmcp-e2e-marker.txt')), kept.join(','));
  check('the plan is gone after it ran', !fs.existsSync(path.join(dir, 'config/craftmcp/world-restore.json')));
  await wait(() => relayLog, /agent \S+ of \S+ connected/, 60000);
  const client2 = new Client({ name: 'e2e', version: '1.0.0' });
  await client2.connect(new StreamableHTTPClientTransport(new URL(`http://127.0.0.1:${PORT}/mcp`), {
    requestInit: { headers: { authorization: `Bearer ${CLIENT}` } },
  }));
  const after = (await client2.callTool({ name: 'list_scheduled', arguments: {} })).content[0].text;
  check('scheduled commands are kept across the restart', after.includes('say kept') && after.includes('every 60 min'), after);
  await client2.close();
  const bad2 = errorLines(serverLog);
  check('no errors after the restore', bad2.length === 0, `(${bad2.length})\n${errorContext(serverLog)}`);
} catch (e) {
  check('test ran to the end', false, e.message);
} finally {
  cmd('stop');
  await sleep(6000);
  server.kill('SIGKILL');
  relay.kill();
  const failed = results.filter((ok) => !ok).length;
  console.log(failed === 0 ? 'ALL PASSED' : `${failed} FAILED`);
  process.exit(failed === 0 ? 0 : 1);
}
