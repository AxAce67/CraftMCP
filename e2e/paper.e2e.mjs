import zlib from 'node:zlib';
// End-to-end test: the real relay, a real Paper server with the plugin, and an MCP client like an AI would use.
// usage: node e2e/paper.e2e.mjs <serverDir> <java>   (run scripts/e2e.sh, which prepares everything)
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(new URL('../relay/package.json', import.meta.url));
const { Client } = await import(require.resolve('@modelcontextprotocol/sdk/client/index.js'));
const { StreamableHTTPClientTransport } = await import(require.resolve('@modelcontextprotocol/sdk/client/streamableHttp.js'));

const [dir, java] = process.argv.slice(2);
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
function startServer() {
  server = spawn(java, ['-Xmx1G', '-Duser.language=en', '-jar', 'paper.jar', 'nogui'], { cwd: dir });
  server.stdout.on('data', (d) => { serverLog += d; });
  server.stderr.on('data', (d) => { serverLog += d; });
}
startServer();
const cmd = (c) => server.stdin.write(c + '\n');
const plain = (s) => s.replace(/\x1b\[[0-9;]*m/g, '');
const errorLines = (log) => plain(log).split('\n').filter((l) => /Exception|SEVERE|\[ERROR\]/.test(l));
async function wait(get, re, ms = 240000) {
  const end = Date.now() + ms;
  while (Date.now() < end) { if (re.test(plain(get()))) return true; await sleep(200); }
  throw new Error('timeout waiting for ' + re);
}
const text = (r) => r.content[0].text;

try {
  await wait(() => serverLog, /Done \(/);
  await wait(() => relayLog, /agent \S+ of \S+ connected/);
  const client = new Client({ name: 'e2e', version: '1.0.0' });
  await client.connect(new StreamableHTTPClientTransport(new URL(`http://127.0.0.1:${PORT}/mcp`), {
    requestInit: { headers: { authorization: `Bearer ${CLIENT}` } },
  }));
  const call = (name, args = {}) => client.callTool({ name, arguments: args });

  const tools = (await client.listTools()).tools.map((t) => t.name).sort();
  check('the plugin offers its tools through the relay', ['list_files', 'read_file', 'run_command', 'server_status', 'write_file'].every((t) => tools.includes(t)), `(${tools.length} tools)`);
  const history = await client.callTool({ name: 'block_history', arguments: { player: 'Steve' } });
  check('without CoreProtect, block_history reads CraftMCP\'s own block log', !history.isError
    && history.content[0].text.startsWith('No records for Steve'), history.content[0].text);
  check('list_servers shows the server', text(await call('list_servers')).includes('paper'));
  check('server_status', /TPS .*\d/.test(text(await call('server_status'))));
  check('read_logs finds the startup line', text(await call('read_logs', { contains: 'Done (' })).includes('Done'));
  const perf = text(await call('performance'));
  check('performance shows tick times and GC', /median .* ms|TPS by region/.test(perf) && perf.includes('Garbage collection'), perf.split('\n')[1]);
  const worlds = text(await call('world_stats', { world: 'world' }));
  check('world_stats counts what is loaded', /Loaded chunks: \d+/.test(worlds) && worlds.includes('randomTickSpeed'));
  check('list_plugins lists CraftMCP', text(await call('list_plugins')).includes('CraftMCP'));
  check('list_plugins shows a plugin\'s commands', text(await call('list_plugins', { name: 'craftmcp' })).includes('/craftmcp'));
  const settings = text(await call('world_settings', { world: 'world', rule: 'spawn' }));
  check('world_settings shows game rules and time', /Game rules:\n  \S*spawn\S* = /i.test(settings) && /Day \d+, time/.test(settings), settings);
  const unknown = await call('player_info', { name: 'Nobody123' });
  check('player_info explains an unknown player', unknown.isError && text(unknown).includes('has played'));
  const profile = text(await call('profile_server', { seconds: 5 }));
  check('profile_server samples the server thread', /Busy \d+% of the time/.test(profile), profile.split('\n')[1]);
  const inv = await call('player_inventory', { name: 'Nobody123' });
  check('player_inventory needs the player online', inv.isError && text(inv).includes('not online'));
  const backup = await call('backup_world', { world: 'world' });
  check('backup_world zips the world', !backup.isError && /backups\/worlds\/world-\d{8}-\d{6}\.zip/.test(text(backup)), text(backup));
  check('list_world_backups lists it', /world-\d{8}-\d{6}\.zip/.test(text(await call('list_world_backups'))));
  const backupZip = /world-\d{8}-\d{6}\.zip/.exec(text(backup))[0];
  // made after the backup, so a restore removes it
  fs.writeFileSync(path.join(dir, 'world/craftmcp-e2e-marker.txt'), 'after the backup');
  // An older allowed-levels: [read, modify] is the ask mode: dangerous actions and commands wait for approval.
  serverLog = '';
  const pending_install = call('install_plugin', { project: 'luckperms' });
  await wait(() => serverLog, /wants to run.*#(\d{4})/, 15000);
  cmd(`craftmcp deny ${/#(\d{4})/.exec(plain(serverLog))[1]}`);
  const install = await pending_install;
  check('install_plugin waits for approval', install.isError && text(install).includes('did not approve'), text(install));
  const updates = await call('plugin_updates');
  check('plugin_updates looks up the jars', /CraftMCP-Paper-.*\.jar/.test(text(updates)) || text(updates).includes('Could not reach Modrinth'), text(updates).split('\n')[0]);
  const yesterday = new Date(Date.now() - 86_400_000).toISOString().slice(0, 10);
  fs.writeFileSync(path.join(dir, `logs/${yesterday}-1.log.gz`), zlib.gzipSync('[12:00:00 ERROR]: archived boom\n'));
  const found = text(await call('search_logs', { text: 'archived boom' }));
  check('search_logs finds lines in archived logs', found.includes(`${yesterday}-1.log.gz`) && found.includes('archived boom'));
  check('list_files shows plugin folders', text(await call('list_files', { path: 'plugins' })).includes('plugins/Demo/'));

  const demo = text(await call('read_file', { path: 'plugins/Demo/config.yml' }));
  check('secrets are hidden', demo.includes('<hidden:1>') && !demo.includes('hunter2') && demo.includes('motd: hello'));
  const written = await call('write_file', { path: 'plugins/Demo/config.yml', content: demo.replace('motd: hello', 'motd: changed by AI') });
  const onDisk = fs.readFileSync(path.join(dir, 'plugins/Demo/config.yml'), 'utf8');
  check('write_file keeps the hidden values', !written.isError && onDisk.includes('motd: changed by AI') && onDisk.includes('hunter2'), text(written));
  const invalid = await call('write_file', { path: 'plugins/Demo/config.yml', content: 'motd: [unclosed' });
  check('invalid YAML is refused', invalid.isError && fs.readFileSync(path.join(dir, 'plugins/Demo/config.yml'), 'utf8') === onDisk);
  const backups = text(await call('list_backups', { path: 'Demo' }));
  const backupId = backups.split(/\s+/)[0];
  const restored = await call('restore_backup', { id: backupId, path: 'plugins/Demo/config.yml' });
  check('a backup can be restored', !restored.isError && fs.readFileSync(path.join(dir, 'plugins/Demo/config.yml'), 'utf8').includes('motd: hello'), text(restored));

  for (const bad of ['../outside.yml', 'world/level.dat', 'plugins/CraftMCP/config.yml', 'eula.txt']) {
    check(`refuses ${bad}`, (await call('read_file', { path: bad })).isError);
  }
  serverLog = '';
  const pending_notAllowed = call('run_command', { command: 'time set day' });
  await wait(() => serverLog, /wants to run.*#(\d{4})/, 15000);
  cmd(`craftmcp deny ${/#(\d{4})/.exec(plain(serverLog))[1]}`);
  const notAllowed = await pending_notAllowed;
  check('commands wait for approval in the ask mode', notAllowed.isError && text(notAllowed).includes('did not approve'), text(notAllowed));

  // a config.yml with a mistake in it is refused, and the connection stays
  const cfgPath = path.join(dir, 'plugins/CraftMCP/config.yml');
  const goodCfg = fs.readFileSync(cfgPath, 'utf8');
  fs.writeFileSync(cfgPath, goodCfg + 'broken: "\n');
  serverLog = '';
  cmd('craftmcp reload');
  await wait(() => serverLog, /Not reloaded: there is a mistake/, 15000);
  cmd('craftmcp pair');
  await wait(() => serverLog, /Correct it first/, 15000);
  check('a config.yml with a mistake is not loaded or written over', !(await call('server_status')).isError && fs.readFileSync(cfgPath, 'utf8').endsWith('broken: "\n'));
  fs.writeFileSync(cfgPath, goodCfg);

  // allow commands and dangerous commands, then reload
  fs.writeFileSync(cfgPath, fs.readFileSync(cfgPath, 'utf8').replace('allowed-levels: [read, modify]', 'mode: auto'));
  relayLog = '';
  cmd('craftmcp reload');
  await wait(() => relayLog, /agent \S+ of \S+ connected/, 30000);
  await sleep(500);
  const time = await call('run_command', { command: 'time set day' });
  const scheduled = await call('schedule_command', { command: 'say scheduled hello', minutes: 30, announce: 'Hello in {time}' });
  check('schedule_command schedules', !scheduled.isError && text(scheduled).startsWith('Scheduled #1'), text(scheduled));
  check('list_scheduled lists it', text(await call('list_scheduled')).includes('say scheduled hello'));
  check('cancel_scheduled cancels it', !(await call('cancel_scheduled', { id: 1 })).isError && text(await call('list_scheduled')) === 'Nothing is scheduled.');
  check('run_command returns the output', !time.isError && /time/i.test(text(time)), text(time));

  serverLog = '';
  const pendingOp = call('run_command', { command: 'op Steve' });
  await wait(() => serverLog, /wants to run.*#(\d{4})/, 15000);
  const id = /#(\d{4})/.exec(plain(serverLog))[1];
  cmd(`craftmcp approve ${id}`);
  const op = await pendingOp;
  check('a dangerous command runs after approval', !op.isError, text(op));
  const approveNext = async (pending) => {
    await wait(() => serverLog, /wants to run.*#(\d{4})/, 15000);
    const ids = [...plain(serverLog).matchAll(/wants to run.*#(\d{4})/g)];
    cmd(`craftmcp approve ${ids[ids.length - 1][1]}`);
    return pending;
  };
  // the AI reads the number of its own request in the log, and must not be able to answer it
  serverLog = '';
  const mallory = call('run_command', { command: 'op Mallory' });
  await wait(() => serverLog, /wants to run.*#(\d{4})/, 15000);
  const own = /#(\d{4})/.exec(plain(serverLog))[1];
  const answer = call('run_command', { command: `cmcp approve ${own}` });
  await wait(() => serverLog, /wants to run run_command cmcp approve.*#(\d{4})/, 15000);
  for (const i of [/wants to run run_command cmcp approve.*#(\d{4})/.exec(plain(serverLog))[1], own]) cmd(`craftmcp deny ${i}`);
  check('the AI cannot approve its own request', (await answer).isError && (await mallory).isError
    && !fs.readFileSync(path.join(dir, 'ops.json'), 'utf8').includes('Mallory'));
  check('world_rule sets the time', !(await call('world_rule', { setting: 'time', value: 'noon' })).isError);
  serverLog = '';
  const rule = await approveNext(call('world_rule', { setting: 'gamerule', rule: 'keepInventory', value: 'true' }));
  check('world_rule changes a game rule after approval', !rule.isError
    && /keep_?inventory = true/i.test(text(await call('world_settings', { world: 'world', rule: 'inventory' }))), text(rule));
  check('message_players broadcasts', !(await call('message_players', { text: 'hello from the AI' })).isError);
  const give = await call('give_item', { player: 'Nobody123', item: 'diamond', amount: 3 });
  check('give_item needs the player online', give.isError && text(give).includes('not online'));
  const badItem = await call('give_item', { player: 'Nobody123', item: 'not_an_item' });
  check('give_item refuses unknown items', badItem.isError && text(badItem).includes('no item'));
  const warn = await call('moderate_player', { player: 'Nobody123', action: 'warn', reason: 'test' });
  check('moderate_player warn needs no approval', warn.isError && text(warn).includes('not online'));
  serverLog = '';
  const planned = await approveNext(call('restore_world', { backup: backupZip }));
  check('restore_world plans a restore after approval', !planned.isError && text(planned).startsWith('Planned: world from'), text(planned));
  check('list_world_backups shows the planned restore', text(await call('list_world_backups')).includes('Waiting for the next start'));
  check('nothing changes before the restart', fs.existsSync(path.join(dir, 'world/craftmcp-e2e-marker.txt')));
  check('schedule_command for the restart test', !(await call('schedule_command', { command: 'say kept', minutes: 600, repeat_minutes: 60 })).isError);
  const access = text(await call('access_lists'));
  check('access_lists shows the whitelist, operators and bans', access.startsWith('Whitelist: off') && access.includes('Operators (') && access.includes('IP bans: 0'), access.split('\n')[2]);

  serverLog = '';
  const pendingStop = call('run_command', { command: 'stop' });
  await wait(() => serverLog, /wants to run.*#(\d{4})/, 15000);
  cmd(`craftmcp deny ${/#(\d{4})/.exec(plain(serverLog))[1]}`);
  const stop = await pendingStop;
  check('a denied command does not run', stop.isError && !/Stopping the server/.test(plain(serverLog)), text(stop));

  const audit = fs.readFileSync(path.join(dir, 'plugins/CraftMCP/audit.log'), 'utf8').trim().split('\n').map((l) => JSON.parse(l));
  check('every call is in the audit log', audit.length >= 10 && audit.some((a) => a.outcome === 'denied') && audit.some((a) => a.outcome === 'approved'), `(${audit.length} entries)`);
  await client.close();

  const errors = errorLines(serverLog);
  check('no errors in the server log', errors.length === 0, errors.join('\n'));

  // restart: the planned restore happens before the worlds load
  const exited = new Promise((r) => server.once('exit', r));
  cmd('stop');
  await exited;
  serverLog = '';
  relayLog = '';
  startServer();
  await wait(() => serverLog, /Done \(/);
  check('the restore happens at the next start', /Restored world from world-\d{8}-\d{6}\.zip/.test(plain(serverLog))
    && !fs.existsSync(path.join(dir, 'world/craftmcp-e2e-marker.txt')));
  const kept = fs.readdirSync(path.join(dir, 'backups/worlds/replaced'));
  check('the world as it was is kept', kept.length === 1 && fs.existsSync(path.join(dir, 'backups/worlds/replaced', kept[0], 'craftmcp-e2e-marker.txt')), kept.join(','));
  check('the plan is gone after it ran', !fs.existsSync(path.join(dir, 'plugins/CraftMCP/world-restore.json')));
  await wait(() => relayLog, /agent \S+ of \S+ connected/, 60000);
  const client2 = new Client({ name: 'e2e', version: '1.0.0' });
  await client2.connect(new StreamableHTTPClientTransport(new URL(`http://127.0.0.1:${PORT}/mcp`), {
    requestInit: { headers: { authorization: `Bearer ${CLIENT}` } },
  }));
  const after = (await client2.callTool({ name: 'list_scheduled', arguments: {} })).content[0].text;
  check('scheduled commands are kept across the restart', after.includes('say kept') && after.includes('every 60 min'), after);
  await client2.close();
  const errors2 = errorLines(serverLog);
  check('no errors after the restore', errors2.length === 0, errors2.join('\n'));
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
