<div align="center">

<img src=".github/icon.png" width="96" height="96" alt="">

# CraftMCP

Lets an AI build and manage your server when you talk to it (Minecraft plugin, Paper / Purpur / Folia / Velocity / Fabric / NeoForge)

[![build](https://img.shields.io/github/actions/workflow/status/AxAce67/CraftMCP/ci.yml?branch=main&label=build)](https://github.com/AxAce67/CraftMCP/actions/workflows/ci.yml) [![release](https://img.shields.io/github/v/release/AxAce67/CraftMCP?include_prereleases&label=release)](https://github.com/AxAce67/CraftMCP/releases) [![license](https://img.shields.io/github/license/AxAce67/CraftMCP)](LICENSE)<br>
![Minecraft](https://img.shields.io/badge/Minecraft-1.20.6%E2%80%9326.3-62B47A) ![server](https://img.shields.io/badge/server-Paper%20%7C%20Purpur%20%7C%20Folia%20%7C%20Velocity%20%7C%20Fabric%20%7C%20NeoForge-1E88E5) ![Java](https://img.shields.io/badge/Java-21%2B-E76F00) ![MCP](https://img.shields.io/badge/MCP-2026--07--28-6E56CF)

**English** | [日本語](README.ja.md)

</div>

Download: [CraftShelf](https://shelf.aki.sh/en/p/craftmcp) · [GitHub Releases](https://github.com/AxAce67/CraftMCP/releases) · [craftmcp.aki.sh](https://craftmcp.aki.sh/download)

Ask “Why can’t Alex use `/home`?” and let your AI app check the server’s settings and permissions. CraftMCP connects your Minecraft server to apps that support [MCP](https://modelcontextprotocol.io). Choose “Look only” to investigate without making changes.

<img src=".github/images/en/approve.jpg" width="100%" alt="Approving a command in game">

## What you can ask

### Check a problem before changing settings

- “Which plugin handles `/home`, and what permission does it check?”
- “Compare Alex’s permissions with those of a player who can use the command.”
- “Show me the relevant log entries and suggest a change.”

### Decide what needs approval

In the default “Ask first” mode, the app can edit configuration files without a prompt. Console commands and dangerous actions, such as installing a plugin or restoring a world, require approval. A request expires after 90 seconds.

New plugin versions come from [CraftShelf](https://shelf.aki.sh) and Modrinth. The old config file is kept before each change, so you can undo it. Worlds are backed up while the server runs. Velocity proxies can be connected too.

## Getting started

1. Put the jar in `plugins/` and start the server. On Fabric and NeoForge, put the jar for your Minecraft version in `mods/` (on Fabric, add Fabric API too).
2. Run `/craftmcp pair` and open the link it shows. Sign in with Discord or a code sent by email.
3. In your AI app, add `https://craftmcp.aki.sh/mcp` as a remote MCP server. The app opens the sign-in page.

In Claude Code, run `claude mcp add --transport http craftmcp https://craftmcp.aki.sh/mcp`. Your server connects outwards, so you do not have to open a port.

### Check access after pairing

Run `/craftmcp status` in game to check the connection and mode. For a read-only test, choose “Look only” in the dashboard, then ask your app which plugin provides `/home` on this server.

“Ask first” allows configuration edits without a prompt. When a command comes up for approval, check the target and arguments. Use the chat buttons or `/craftmcp deny <ID>` to decline it.

![Declining a request to change the time to night](docs/images/deny-en.gif)

### What happens when you ask for daylight?

For a request like “Make it daytime”, look for `time set day` in the prompt. Check the sender and command before approving, then watch the sun come up. A local MCP test client called `LocalDemo` sent the command in this recording.

Use the chat button or `/craftmcp approve <id>` with the number shown for that request. Deny requests you do not recognise.

<details>
<summary>Watch · What happens when you ask for daylight?</summary>

![LocalDemo requests a command and the sky brightens after approval](docs/images/allow-en.gif)

</details>

## How much the AI may do

Choose one of four modes for each server on the [dashboard](https://craftmcp.aki.sh/dashboard).

| Mode | What the AI does |
|---|---|
| Look only | Looks around and changes nothing |
| Ask first (default) | Changes config files. Console commands and dangerous actions wait for approval |
| Auto | Runs commands too. Only dangerous actions wait for approval |
| Full access | Does everything without asking |

Dangerous actions are, for example, op, stop, ban, fill, installing plugins and restoring worlds. You can approve in the game's chat, in the console or on the dashboard. Without an answer within 90 seconds, nothing happens.

Passwords and tokens in config files are hidden from the AI. Everything the AI does is recorded on your server.

craftmcp.aki.sh stores your email address, your servers' names and versions, and which tool was used when. It does not store file contents, command output or your conversations. The record of used tools is deleted after 90 days. craftmcp.aki.sh is a free preview, and you can also run the relay yourself.

## Commands and permissions

| Command | |
|---|---|
| `/craftmcp pair` | Connect the server to your account |
| `/craftmcp status` | Whether it is connected, and the current mode |
| `/craftmcp approve <id>`, `deny <id>` | Approve or refuse. The buttons in chat do the same |
| `/craftmcp backup [world]` | Back up worlds now |
| `/craftmcp reload` | Read the settings again |

By default operators can use these. On Velocity, people with `craftmcp.approve` from LuckPerms or a similar plugin can approve.

## Configuration

These are in `plugins/CraftMCP/config.yml` on Paper, `plugins/craftmcp/config.yml` on Velocity, and `config/craftmcp/config.yml` on Fabric
and NeoForge, with comments. The ones you are most likely to change:

| Option | Default | |
|---|---|---|
| `language` | `auto` | Language of the messages. `auto` is the language of each player's game |
| `mode` | `ask` | The AI's mode (`read`, `ask`, `auto`, `full`). A choice on the dashboard comes first |
| `max-mode` | `full` | The highest mode the dashboard can choose |
| `calls-per-minute` | `60` | How many actions the AI can take per minute |
| `files.allowed`, `files.denied` | | Where the AI can and cannot read and write |
| `commands.dangerous` | | Commands that need approval |
| `approval.timeout-seconds` | `90` | Seconds to wait for approval |
| `world-backups.keep` | `5` | Backups kept for each world |
| `world-backups.daily-at` | empty | Time for a daily backup, e.g. `"04:00"` |

Backups with encoded names start with ~. The ZIP comment records the original world name. Old filenames with underscores can refer to several worlds, so they stay outside automatic cleanup. Check the contents and specify the destination world explicitly when restoring these files or a shortened name starting with ~~.

## Safety

- Modes: look only, ask first (the default), auto, full access. Chosen per server on the dashboard, up to the
  `max-mode` set on the server (`full` by default). Full access asks you to sign in again and sends a notification.
- Approval: dangerous commands (op, stop, ban, fill, execute, permission plugins, CoreProtect rollbacks, ...) and plugin installs wait until someone with
  `craftmcp.approve` clicks [Approve] in game or answers in the console, or you answer on the dashboard. No answer means
  no. You can be told about waiting approvals on Discord or by email.
- Scope: the file tools only touch config files in `plugins/`, `config/`, `server.properties` and similar.
  Never outside the server folder, never through links, never jars or worlds, never CraftMCP's own settings.
  Worlds only change through `restore_world`, and jars only through `install_plugin`, both with approval.
- Secrets: passwords, tokens, keys and webhooks are shown as `<hidden:N>` and kept when the file is written.
- Backups before every change, a rate limit, and an audit log of every call
  (`plugins/CraftMCP/audit.log`).

## The tools

| Tool | | Kind |
|---|---|---|
| `server_status` | Version, TPS and tick time, memory, worlds, plugins | read |
| `performance` | Tick times of the last 100 ticks, garbage collection, CPU, threads | read |
| `profile_server` | Finds the cause of lag: samples the server thread and shows the time per plugin, per kind of work and the hottest methods | read |
| `world_stats` | Entities and block entities by type per world, the busiest chunks, lag-related settings | read |
| `world_settings` | Game rules, difficulty, time, weather, spawn and world border of each world | read |
| `list_plugins` | Installed plugins; for one plugin its details, commands, usage and permissions | read |
| `plugin_updates` | Newer versions of the installed plugins on CraftShelf and Modrinth (only the jars' hashes are sent, to Modrinth) | read |
| `install_plugin` | Install or update a plugin from CraftShelf or Modrinth (hash checked, old jar moved aside, takes effect on restart) | dangerous |
| `update_craftmcp` | Updates CraftMCP itself from its GitHub releases (hash checked, takes effect on restart) | dangerous |
| `read_logs` | Recent log lines; errors and warnings with stack traces; text search | read |
| `search_logs` | Search the logs of the last days, including archived `.log.gz` files | read |
| `list_files`, `read_file` | Config files (secrets are hidden) | read |
| `write_file` | Write a config file; the old one is backed up, invalid YAML/JSON is refused | modify |
| `list_backups`, `restore_backup` | Undo changes | read / modify |
| `list_players` | Online players | read |
| `player_info` | One player, online or not: last seen, play time, operator, whitelist, ban, position, health | read |
| `access_lists` | The whitelist, operators and bans | read |
| `player_inventory` | What an online player carries and has in their ender chest | read |
| `message_players`, `give_item`, `teleport_player` | Chat messages, items and teleports for players | command |
| `moderate_player` | Warn, kick, ban (for a while or for good) or unban a player | command (warn) / dangerous |
| `block_history` | With CoreProtect: who broke, placed or used which blocks, where and when | read |
| `permissions` | With LuckPerms: groups, a group's permissions and members, a player's groups and whether they have a permission | read |
| `backup_world`, `list_world_backups` | Zip worlds while the server runs (keeps the newest 5 per world; can run every day; can also copy them to S3-compatible storage) | modify / read |
| `restore_world`, `cancel_world_restore` | Put a world, or only an area of it, back from a backup at the next start | dangerous / modify |
| `world_rule` | Time and weather; difficulty, game rules and the world border | command / dangerous |
| `run_command` | Console commands with their output | command / dangerous |
| `schedule_command`, `list_scheduled`, `cancel_scheduled` | Run a command later or repeatedly, warning players first (e.g. a restart) | command / dangerous |

On Velocity, the proxy itself is connected as one server (pair each backend server with the Paper plugin).
The file, log and backup tools are the same, plus:

| Tool | | Kind |
|---|---|---|
| `proxy_status` | Proxy version, memory, players; for each backend server whether it answers, its version, players and latency | read |
| `list_players` | Players on the proxy with their server, ping and version | read |
| `player_info` | One player: server, connection, and whether they have a permission | read |
| `list_plugins` | The proxy's plugins; for one plugin its details and dependencies | read |
| `plugin_updates`, `install_plugin` | Newer versions of the proxy's plugins on CraftShelf and Modrinth, and installing them | read / dangerous |
| `permissions` | With LuckPerms on the proxy | read |
| `run_command` | Proxy console commands (`glist`, `send`, ...) with their output | command / dangerous |
| `schedule_command`, `list_scheduled`, `cancel_scheduled` | Proxy commands later or repeatedly | command / dangerous |
| `message_players`, `send_players`, `kick_player` | Messages, moving players between servers, kicks | command / dangerous |

On Fabric (Minecraft 1.21.1 – 26.4.1) and NeoForge (1.21.1 – 26.3), the mod offers the same tools as Paper, with
mods in place of plugins (`list_mods`, `mod_updates`, `install_mod`). Where CoreProtect is not installed, including on the
mods, `block_history` reads CraftMCP's own block log. See [Fabric and NeoForge servers](https://craftmcp.aki.sh/docs/fabric).

## Running the relay yourself

```
 AI app ── MCP ──> relay ── WebSocket ──> CraftMCP on your server
```

Requires Node.js 22+.

1. `cd relay && pnpm install && pnpm build`, then `node relay/dist/main.js`. The first start creates
   `craftmcp-relay.json` with two tokens and prints what to put where.
2. In `plugins/CraftMCP/config.yml`, set `relay.url` (e.g. `ws://127.0.0.1:8787/agent`) and `relay.token`, then
   `/craftmcp reload` and `/craftmcp status`.
3. Add the relay to your AI client as an HTTP MCP server: `http://127.0.0.1:8787/mcp` with the header
   `Authorization: Bearer <clientToken>`. For example, in Claude Code:
   `claude mcp add --transport http craftmcp http://127.0.0.1:8787/mcp --header "Authorization: Bearer <clientToken>"`.
   Clients that only speak stdio can start the relay with `--stdio` instead.

The hosted relay is the same code started with `--cloud` (PostgreSQL, see `relay/Dockerfile` and
`relay/src/cloud/settings.ts` for its settings).

With a relay you run yourself, set the mode with `mode` in the plugin config (`read`, `ask`, `auto` or `full`).

## Requirements

| Server | Versions | Java | Jar |
|---|---|---|---|
| Paper, Purpur, Folia | 1.20.6 to 26.3 | 21 or newer | `CraftMCP-Paper` |
| Velocity | 3.4 or newer (4.x too) | 21 or newer (4.x: 25) | `CraftMCP-Velocity` |
| Fabric (needs Fabric API) | 1.21.1 – 26.4.1 | 21 or newer (26.x: 25) | `CraftMCP-Fabric-…+<minecraft>` |
| NeoForge | 1.21.1 – 26.3 | 21 or newer (26.x: 25) | `CraftMCP-NeoForge-…+<minecraft>` |

The Paper and Velocity versions send anonymous usage statistics (server version, number of players and the like) to [bStats](https://bstats.org). To turn it off, set `enabled: false` in `plugins/bStats/config.yml` (on Velocity, `enabled=false` in `config.txt`).

## Layout

| Folder | |
|---|---|
| `plugin/common` | Shared Java: tools, guard (modes, approval, rate limit, audit), path and secret handling, relay client |
| `plugin/paper` | The Paper plugin |
| `plugin/velocity` | The Velocity plugin |
| `relay` | The MCP server and relay (TypeScript, official MCP SDK); `relay/src/cloud` is the hosted part (accounts, OAuth, pairing, dashboard API) |
| `web` | The website and dashboard of the hosted version (React, Vite) |
| `docs` | [Protocol](docs/protocol.md) and [requirements](docs/requirements.ja.md) |
| `e2e`, `scripts` | End-to-end tests with a real Paper server, a real Velocity proxy and an MCP client |

## Development

```bash
./gradlew build                        # Java plugins and unit tests
cd relay && pnpm test                  # relay tests
cd web && pnpm dev                     # website, with the API proxied to a local relay on :8787
scripts/e2e.sh 1.21.11                 # relay + real Paper server + MCP client
scripts/velocity-e2e.sh 3.5.1          # relay + real Velocity (Paper behind it) + MCP client
scripts/cloud-test.sh                  # hosted relay against PostgreSQL in Docker
scripts/cloud-e2e.sh 1.21.11           # hosted relay + /craftmcp pair + OAuth with a real Paper server
```

## License

[MIT](LICENSE)
