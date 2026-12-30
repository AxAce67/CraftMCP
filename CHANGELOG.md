# Changelog

All notable changes to this project are documented here. Versions follow
[Semantic Versioning](https://semver.org/).

## 0.5.2 - 2026-12-30

### Fixed

- Included the bStats license in the Paper and Velocity jars

## 0.5.1 - 2026-12-30

### Fixed

- Restoring two worlds with similar folder names could overwrite one of the original worlds kept for recovery
- After an interrupted restore, restarting the server could repeat a completed restore or leave a world missing
- An old approval timer could cancel a new request that reused the same number

## 0.5.0 - 2026-12-28

### Added

- Fabric on every Minecraft version from 1.21.1 to 26.4.1, and NeoForge from 1.21.1 to 26.3. New are 1.21.2 to 1.21.10, 26.1 and 26.1.1, and on Fabric 26.4 and 26.4.1

## 0.4.9 - 2026-12-25

### Fixed

- A world backup could contain a file the server was still writing, and that file could not be read after a restore

## 0.4.8 - 2026-12-25

### Added

- `plugin_updates` and `install_plugin` also find and install plugins from CraftShelf (shelf.aki.sh). On Fabric and NeoForge, `mod_updates` and `install_mod` do

### Changed

- What is on both CraftShelf and Modrinth is taken from CraftShelf

### Fixed

- `/craftmcp reload` with a mistake in `config.yml` cut the connection
- On Paper, `/craftmcp pair` with a mistake in `config.yml` wrote over the file
- On Fabric and NeoForge, a mistake in `config.yml` could stop the server from starting

## 0.4.7 - 2026-12-24

### Changed

- New look for the chat: a mark shows whether something worked, `/craftmcp status` and the help are easier to read, and commands can be clicked
- The help on Velocity no longer lists `backup`, which only servers have

## 0.4.6 - 2026-12-24

### Changed

- Changing `spigot.yml` and `config/paper-global.yml` now needs approval
- Approval requests show everything the AI asked for, and always the real file or plugin. A ban with an unclear length is refused
- New servers also ask before `worldborder set`, `fillbiome`, `place`, `damage` and a few more. On existing servers, add them to `commands.dangerous` in `config.yml`
- An unknown `max-mode` now means the same as `mode`, not `full`

### Fixed

- The AI could approve its own requests by reading the number in the server log. Please update if you use the Auto mode
- `return run`, aliases from `commands.yml` and other names of a command got past the check that asks for your approval. Chat messages with a click that runs a command, and command blocks, now ask too
- When the connection died silently, the plugin did not notice. It now reconnects within about two minutes. Two servers with the same token (a copied folder) no longer keep throwing each other out
- `read_logs` could not read a log with broken characters, and a search also showed unrelated errors
- Some AI apps were shown as "unknown client"

## 0.4.5 - 2026-12-23

### Added

- The Paper and Velocity versions send anonymous usage statistics to bStats. Turn it off in `plugins/bStats/config.yml` (on Velocity, `config.txt`)

### Fixed

- Some ways of writing a console command got past the check that asks for your approval or refuses the command. Scheduled commands are checked the same way, and do not run in Look only
- Some passwords, tokens and webhook addresses in config files were not hidden from the AI
- A world backup now says when it could not read some files, and only backups made by CraftMCP are deleted when old ones are cleared
- When restoring an area of a world failed halfway, the world is put back as it was. Large chunks stored in their own files are restored too
- A broken connection could stop the relay for everyone. If you run your own relay, update it

## 0.4.4 - 2026-12-10

Backups made on 26.1 or newer before this version hold only the overworld. Make a new backup after updating.

### Fixed

- On Paper 26.1 and newer, world backups held only the overworld's terrain. From 26.1 the nether, the end, `level.dat` and the player data are inside the world folder, and they were left out, so a restore did not bring them back. Now the whole world folder is backed up and restored as one, and an area restore takes the dimension it is in (e.g. `world_nether`)

## 0.4.3 - 2026-12-08

The relay no longer runs `update_craftmcp` of 0.4.1 and 0.4.2. Replace those jars by hand once; from 0.4.3 the update button works.

### Fixed

- On Paper and Velocity, `update_craftmcp` (the dashboard's update button) moved the old jar out and then failed before putting the new one in, leaving the server without CraftMCP. `install_plugin` could lose a plugin's jar the same way when updating it. Replacing a jar is now all or nothing: if anything fails, the old jar goes back

## 0.4.2 - 2026-12-08

Full access can be chosen right on the dashboard.

### Changed

- `max-mode` is now `full` by default. Choosing Full access asks you to confirm and to prove it is you again, with a passkey or an email code
- Turning on Full access sends an email to your account's address, whatever the other notification choices are
- Existing servers have `max-mode: auto` in their `config.yml`. To choose Full access on the dashboard, change it to `full` and run `/craftmcp reload`
- The dashboard shows servers going online or offline, mode changes and approvals at once, without reloading. Times like "5 seconds ago" keep counting

## 0.4.1 - 2026-12-08

Update CraftMCP from the dashboard or by asking the AI.

### Added

- New tool `update_craftmcp`: CraftMCP updates itself from its GitHub releases, on Paper, Velocity, Fabric and NeoForge. It picks the jar for the server (and, for the mods, its Minecraft version), checks it against the release's SHA-256 sums, and moves the old jar to `old-jars`. It needs approval like installing a plugin, and takes effect on the next restart
- The dashboard shows when a newer CraftMCP is out, on the server list and on the server's page, with a button to update

## 0.4.0 - 2026-12-08

Choose how freely the AI may act, per server, on the dashboard.

### Added

- Four modes: Look only, Ask first, Auto and Full access. Ask first, the default, lets the AI edit config files on its own and waits for your approval before console commands and dangerous actions. Auto waits only for dangerous actions. Full access asks for nothing
- Choose the mode on the server's page in the dashboard. It applies at once, without restarting or editing files
- The dashboard can choose up to `max-mode` in the server's `config.yml`, `auto` by default. Full access needs that raised on the server itself, so someone who takes over your CraftMCP account cannot hand the AI free rein

### Changed

- `allowed-levels` is replaced by `mode`. Older configs keep working: `[read]` becomes Look only, `[read, modify]` Ask first, and a list with `command` Auto
- Settings such as `force-key-authentication = true` or a key that names a file are no longer hidden from the AI as secrets. Words like `author` no longer count as secrets either
- The dashboard is easier to find your way around. A server's page is split into tabs (Overview, Worlds, Activity, Tools, Settings). What the AI is doing now has moved to Activity, and the history there, the server's Activity tab and the counts on the server list update without reloading. The MCP server URL is on the AI apps page, and on the server list only until an AI app is connected

## 0.3.2 - 2026-12-08

See what a file change does before approving it.

### Added

- When the AI wants to change a config file that needs approval, the dashboard's Approvals page shows the lines that change (a diff), removed in red and added in green. Passwords and other secret values stay hidden, as they are for the AI
- In game and in the console, the request names the file and how many lines change, for example `write_file server.properties (+2 -2 lines)`

## 0.3.1 - 2026-12-08

Security fixes. Update when you can.

### Changed

- Writing the files that decide permissions and access now needs the `dangerous` level and an admin's approval every time, even though `modify` is allowed: `server.properties`, `permissions.yml`, `commands.yml`, `bukkit.yml`, `ops.json`, `whitelist.json`, `velocity.toml`, and the folders of LuckPerms, Essentials, GroupManager, Geyser, Floodgate and similar plugins. Before, the AI could change them with `modify` alone, for example to let everyone use `op`
- `op`, `deop`, `stop`, `execute`, `function`, `schedule`, `sudo`, `lp`, `lpv`, `lpb`, `shutdown`, `end`, `velocity reload` and a few more always need approval, even when `commands.dangerous` in an older `config.yml` leaves them out
- Approval requests for file changes show the path and the size instead of the whole file

### Fixed

- A file in folders that do not exist yet can no longer be written through a symbolic link that leads outside the server folder

## 0.3.0 - 2026-12-08

The same tools everywhere.

### Added

- NeoForge support: a server-side mod, like the Fabric one
- Fabric and NeoForge now run on Minecraft 1.21.1, 1.21.11, 26.1.2, 26.2 and 26.3, with one jar per version (`CraftMCP-Fabric-0.3.0+1.21.1.jar`, ...). The download page asks for the Minecraft version
- The mods have the same tools as Paper: `world_stats`, `world_settings`, `profile_server` (time per mod), `player_info`, `player_inventory`, `block_history`, `list_mods` with details, `mod_updates` and `install_mod` from Modrinth, bans that end after some minutes, and area restores in one dimension (`dimension`)
- `block_history` works without CoreProtect: CraftMCP keeps its own block log (who broke, placed or used which blocks), one file a day for 30 days by default (`block-log` in `config.yml`). With CoreProtect installed, CoreProtect is used as before
- Velocity: `performance` (memory, garbage collection, CPU, threads of the proxy) and `profile_server` (time per plugin on the proxy's network and event threads)
- `/download/fabric/<minecraft>` and `/download/neoforge/<minecraft>` link to the newest jar for a Minecraft version

## 0.2.0 - 2026-12-07

Worlds and the game.

### Added

- `restore_world`: put a world back from a backup, or only an area of it (whole region files). The restore is planned while the server runs and done at the next start, before the worlds load; the world as it was is kept in `backups/worlds/replaced`. Needs approval. `cancel_world_restore` cancels a planned restore
- Daily world backups: `world-backups.daily-at` in `config.yml` (for example `"04:00"`), with `world-backups.keep` and `world-backups.worlds`. `/craftmcp backup [world]` backs up now
- New tools for the game: `message_players`, `give_item`, `teleport_player`, `moderate_player` (warn, kick, ban for a while or for good, unban) and `world_rule` (time, weather, difficulty, game rules, world border). Kicks, bans, difficulty, game rules and the border need approval
- `/craftmcp status` shows a planned world restore
- Velocity: `message_players` (everyone, one backend server or one player), `send_players` (one player, or everyone on a server, needs approval) and `kick_player`
- Fabric support: a server-side mod for Minecraft 26.3 (with Fabric API, Java 25). Status, performance, players, mods, access lists, console and scheduled commands, in-game actions, world backups and restores (whole worlds), S3 copies, files and logs, with the same levels, approvals and audit log. `/craftmcp` in game and in the console
- Folia support: the Paper plugin also runs on Folia. Work on a player runs in the player's region, `performance` shows the TPS of each region and `profile_server` samples the region threads. Folia cannot save a world on request, so a world backup there holds what was last auto-saved
- World backups can also be copied to S3-compatible storage (AWS S3, Cloudflare R2, Backblaze B2, Wasabi, MinIO, ...), with their own number kept; backups only in the storage are listed and fetched by `restore_world`
- Dashboard: a live view of the AI's tool calls as they run (overview and each server), and world backups on each server's page: back up now, put a world back (with approval right there or in game), cancel a planned restore

### Changed

- Scheduled commands are saved and come back after a restart. A one-time command whose time passed while the server was off is dropped; a repeating one moves on to its next time
- The AI can never read `plugins/CraftMCP/`, even if the config's denied list is changed
- The base level of `world_rule`, `moderate_player` and `send_players` is now command, so a server that allows commands but not dangerous ones can still use their harmless parts

### Fixed

- On Velocity, `list_players` could not filter by server, because the relay uses the `server` argument to choose the Minecraft server. The filter is now called `backend`

## 0.1.0 - 2026-12-07

The first release.

### Added

- Paper, Purpur (1.20.6 – 26.x) and Velocity (3.4+) plugins that connect your server to CraftMCP, with no ports to open
- Tools for the AI: server status and logs, a stack profiler for lag, players and their inventories, world settings, config files (with a backup before every change), console commands, and scheduled commands with countdowns
- Plugins: find updates on Modrinth and install them, with approval
- With CoreProtect: who changed a block. With LuckPerms: groups and permissions
- World backups as zip files
- Four levels (read, modify, command, dangerous), set in `plugins/CraftMCP/config.yml`. Dangerous commands wait for approval in game, in the console or on the dashboard
