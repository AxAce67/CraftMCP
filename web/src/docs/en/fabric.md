# Fabric servers

CraftMCP also comes as a server-side mod for Fabric. It connects the same way as the Paper plugin and keeps the same safety: levels, approvals, the audit log and backups before every change.

## Install {#install}

1. You need a Fabric server for Minecraft 26.3, [Fabric API](https://modrinth.com/mod/fabric-api) and Java 25.
2. Put `CraftMCP-Fabric-<version>.jar` and Fabric API into `mods/` and restart the server.
3. Run `/craftmcp pair` in the console or in game, and open the link it shows.

The config is `config/craftmcp/config.yml`. The settings are the same as on Paper ([Config](/docs/config)); the files the AI may use are `config/` and `server.properties` by default.

## Commands and approvals {#commands}

`/craftmcp` (or `/cmcp`) is for operators of level 4: `status`, `pair`, `backup`, `reload`. Operators of level 3 or more can answer approvals in game with the buttons, or with `/craftmcp approve <id>` and `/craftmcp deny <id>`. The console can always answer.

## What the AI can do {#tools}

- `server_status`, `performance`, `list_players`, `list_mods`, `access_lists`
- `run_command` and `schedule_command`, with the same dangerous commands as on Paper
- `message_players`, `give_item`, `teleport_player`, `moderate_player`, `world_rule`
- World backups: `backup_world`, `list_world_backups`, `restore_world`, `cancel_world_restore`, and copies to S3-compatible storage
- Logs, config files and their backups, and `permissions` when LuckPerms is installed

## Differences from Paper {#differences}

- A Fabric world is one folder with every dimension in it, so a backup holds the whole world, and only the whole world can be put back (not an area).
- Bans are for good; `moderate_player` has no time limit on Fabric.
- There are no plugin tools (`list_plugins`, `install_plugin`), and no `world_stats`, `profile_server`, `player_info`, `player_inventory` or `block_history` yet.
- The in-game actions run the vanilla commands, so they answer as those commands do.
