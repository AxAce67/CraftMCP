<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset=".github/logo-dark.svg">
  <img src=".github/logo.svg" alt="CraftMCP" height="56">
</picture>

A plugin and MCP server that let AI assistants (Claude, ChatGPT, Gemini, Cursor, ...) build and manage Minecraft servers (Paper / Purpur / Folia / Velocity / Fabric / NeoForge) safely

[![build](https://img.shields.io/github/actions/workflow/status/AxAce67/CraftMCP/ci.yml?branch=main&label=build)](https://github.com/AxAce67/CraftMCP/actions/workflows/ci.yml) [![license](https://img.shields.io/github/license/AxAce67/CraftMCP)](LICENSE)<br>
![Minecraft](https://img.shields.io/badge/Minecraft-1.20.6%E2%80%9326.3-62B47A) ![server](https://img.shields.io/badge/server-Paper%20%7C%20Purpur%20%7C%20Folia%20%7C%20Velocity%20%7C%20Fabric%20%7C%20NeoForge-1E88E5) ![Java](https://img.shields.io/badge/Java-21%2B-E76F00) ![MCP](https://img.shields.io/badge/MCP-2026--07--28-6E56CF)

**English** | [日本語](README.ja.md)

</div>

Let AI assistants set up and manage Minecraft servers in plain language, safely. CraftMCP is an
[MCP](https://modelcontextprotocol.io) server for any MCP client (Claude, ChatGPT, Gemini, Cursor, VS Code, ...)
and a plugin that does the work on the server.

> Early development (all 5 stages in place): Paper and Velocity plugins, world backups and restores, the hosted relay
> and dashboard at [craftmcp.aki.sh](https://craftmcp.aki.sh) (preview), and a relay you can run yourself.

```
 AI client ── MCP ──> relay (TypeScript) ── WebSocket ──> CraftMCP plugin on Paper or Velocity
```

The plugin connects out to the relay, so the server needs no open port. It tells the relay which tools it has;
the relay offers them to the AI.

## What the AI can do

| Tool | | Level |
|---|---|---|
| `server_status` | Version, TPS and tick time, memory, worlds, plugins | read |
| `performance` | Tick times of the last 100 ticks, garbage collection, CPU, threads | read |
| `profile_server` | Finds the cause of lag: samples the server thread and shows the time per plugin, per kind of work and the hottest methods | read |
| `world_stats` | Entities and block entities by type per world, the busiest chunks, lag-related settings | read |
| `world_settings` | Game rules, difficulty, time, weather, spawn and world border of each world | read |
| `list_plugins` | Installed plugins; for one plugin its details, commands, usage and permissions | read |
| `plugin_updates` | Newer versions of the installed plugins on Modrinth (only the jars' hashes are sent) | read |
| `install_plugin` | Install or update a plugin from Modrinth (hash checked, old jar moved aside, takes effect on restart) | dangerous |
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

| Tool | | Level |
|---|---|---|
| `proxy_status` | Proxy version, memory, players; for each backend server whether it answers, its version, players and latency | read |
| `list_players` | Players on the proxy with their server, ping and version | read |
| `player_info` | One player: server, connection, and whether they have a permission | read |
| `list_plugins` | The proxy's plugins; for one plugin its details and dependencies | read |
| `plugin_updates`, `install_plugin` | Newer versions of the proxy's plugins on Modrinth, and installing them | read / dangerous |
| `permissions` | With LuckPerms on the proxy | read |
| `run_command` | Proxy console commands (`glist`, `send`, ...) with their output | command / dangerous |
| `schedule_command`, `list_scheduled`, `cancel_scheduled` | Proxy commands later or repeatedly | command / dangerous |
| `message_players`, `send_players`, `kick_player` | Messages, moving players between servers, kicks | command / dangerous |

On Fabric and NeoForge (Minecraft 1.21.1, 1.21.11, 26.1.2, 26.2 and 26.3), the mod offers the same tools as Paper, with
mods in place of plugins (`list_mods`, `mod_updates`, `install_mod`). Where CoreProtect is not installed, including on the
mods, `block_history` reads CraftMCP's own block log. See [Fabric and NeoForge servers](https://craftmcp.aki.sh/docs/fabric).

## Safety

- **Modes**: look only, ask first (the default), auto, full access. Chosen per server on the dashboard, up to the
  `max-mode` set on the server (`full` by default). Full access asks you to sign in again and sends a notification.
- **Approval**: dangerous commands (op, stop, ban, fill, execute, permission plugins, CoreProtect rollbacks, ...) and plugin installs wait until someone with
  `craftmcp.approve` clicks [Approve] in game or answers in the console, or you answer on the dashboard. No answer means
  no. You can be told about waiting approvals on Discord or by email.
- **Scope**: the file tools only touch config files in `plugins/`, `config/`, `server.properties` and similar.
  Never outside the server folder, never through links, never jars or worlds, never CraftMCP's own settings.
  Worlds only change through `restore_world`, and jars only through `install_plugin`, both with approval.
- **Secrets**: passwords, tokens, keys and webhooks are shown as `<hidden:N>` and kept when the file is written.
- **Backups** before every change, a **rate limit**, and an **audit log** of every call
  (`plugins/CraftMCP/audit.log`).

## Use it

Requirements: Paper 1.20.6 – 26.x (or Purpur, Folia) or Velocity 3.4+ (including 4.x, which needs Java 25), Java 21+; or Fabric (with Fabric API) or NeoForge for Minecraft 1.21.1, 1.21.11, 26.1.2, 26.2 or 26.3 (26.x needs Java 25).
Download `CraftMCP-Paper-*.jar` (on Velocity: `CraftMCP-Velocity-*.jar`) from
[craftmcp.aki.sh/download](https://craftmcp.aki.sh/download) or [Releases](https://github.com/AxAce67/CraftMCP/releases)
and put it into `plugins/`, or build them with `./gradlew build` (into `plugin/*/build/libs/`). On Velocity the config is
`plugins/craftmcp/config.yml`, and players need `craftmcp.approve` from a permission plugin such as LuckPerms to
answer approvals (the console always can). On Fabric and NeoForge, put the jar for your Minecraft version
(`CraftMCP-Fabric-<version>+<minecraft>.jar` with Fabric API, or `CraftMCP-NeoForge-<version>+<minecraft>.jar`) into
`mods/`; the config is `config/craftmcp/config.yml`.

### With the hosted relay (craftmcp.aki.sh)

1. Run `/craftmcp pair` on the server (or in its console). It shows a code and a link.
2. Open the link, sign in with Discord or an emailed code, and confirm. The server is now connected to your
   account; `/craftmcp status` shows it.
3. Add `https://craftmcp.aki.sh/mcp` to your AI client as a remote MCP server. It signs in with OAuth by itself.
   For example, in Claude Code: `claude mcp add --transport http craftmcp https://craftmcp.aki.sh/mcp`.

The [dashboard](https://craftmcp.aki.sh/dashboard) shows your servers and their tools, what the AI did
and which AI apps are connected. You can rename or remove a server and disconnect an app there.
Servers can be grouped into projects such as production and testing, and each AI app can be limited to
some projects (chosen when you allow it, or later on the dashboard).

### With a relay you run yourself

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
