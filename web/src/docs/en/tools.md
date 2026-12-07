# Tools

The tools the AI can use, and the level each needs. The AI chooses them itself; you never call them by name. See [Levels and approvals](/docs/levels).

## Status and lag {#status}

| Tool | What it does | Level |
|---|---|---|
| `server_status` | Version, TPS and tick time, memory, worlds, plugins | read |
| `performance` | Tick times of the last 100 ticks, garbage collection, CPU, threads | read |
| `profile_server` | Samples the server thread for a while and shows where the time goes: per plugin, per kind of work, and the hottest methods | read |
| `world_stats` | Entities and block entities by type per world, the busiest chunks, lag-related settings | read |
| `world_settings` | Game rules, difficulty, time, weather, spawn and world border of each world | read |

## Logs {#logs}

| Tool | What it does | Level |
|---|---|---|
| `read_logs` | Recent log lines; errors and warnings with their stack traces; text search | read |
| `search_logs` | Search the logs of the last days, including archived `.log.gz` files | read |

## Files and backups {#files}

| Tool | What it does | Level |
|---|---|---|
| `list_files`, `read_file` | Config files in the allowed folders; secrets are hidden | read |
| `write_file` | Write a config file. The old one is backed up first; invalid YAML or JSON is refused | modify |
| `list_backups`, `restore_backup` | The backups made before each change, and undoing a change | read / modify |
| `backup_world`, `list_world_backups` | Zip a world while the server runs (the newest 5 per world are kept) | modify / read |

Which files are allowed is set in [Configuration](/docs/config#files).

## Players {#players}

| Tool | What it does | Level |
|---|---|---|
| `list_players` | Online players | read |
| `player_info` | One player, online or not: last seen, play time, operator, whitelist, ban, position, health | read |
| `access_lists` | The whitelist, operators and bans | read |
| `player_inventory` | What an online player carries and has in their ender chest | read |

## Plugins {#plugins}

| Tool | What it does | Level |
|---|---|---|
| `list_plugins` | Installed plugins; for one plugin its details, commands and permissions | read |
| `plugin_updates` | Newer versions of the installed plugins on Modrinth. Only the jars' hashes are sent | read |
| `install_plugin` | Install or update a plugin from Modrinth. The download is checked against its hash, the old jar is moved to `plugins/CraftMCP/old-jars`, and it takes effect on the next restart | dangerous |

## Commands {#commands}

| Tool | What it does | Level |
|---|---|---|
| `run_command` | A console command, with its output | command / dangerous |
| `schedule_command` | Run a command later or every few minutes, warning players first (for example a restart in 10 minutes) | command / dangerous |
| `list_scheduled`, `cancel_scheduled` | The scheduled commands, and cancelling one | read / command |

A command counts as dangerous when it is on the [dangerous list](/docs/config#commands). Scheduled commands are kept in memory: a restart clears them. At most 20 can be scheduled, and repeats are at least 5 minutes apart.

## With other plugins {#integrations}

These appear only when the plugin is installed.

| Tool | Needs | What it does | Level |
|---|---|---|---|
| `block_history` | CoreProtect | Who broke, placed or used which blocks, where and when | read |
| `permissions` | LuckPerms | Groups and tracks, a group's permissions and members, a player's groups, and whether a player has a permission | read |

The AI can also use any plugin through its commands (`run_command`) and its config files (`read_file`, `write_file`).

## On Velocity {#velocity}

The proxy has the same log, file and backup tools, plus:

| Tool | What it does | Level |
|---|---|---|
| `proxy_status` | Proxy version, memory, players; for each backend server whether it answers, its version, players and latency | read |
| `list_players` | Players on the proxy with their server, ping and version | read |
| `player_info` | One player: server, connection, and whether they have a permission | read |
| `list_plugins` | The proxy's plugins and their dependencies | read |
| `plugin_updates`, `install_plugin` | Updates for the proxy's plugins on Modrinth, and installing them | read / dangerous |
| `permissions` | With LuckPerms on the proxy | read |
| `run_command`, `schedule_command` | Proxy commands such as `glist` and `send` | command / dangerous |
