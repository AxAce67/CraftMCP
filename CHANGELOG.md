# Changelog

## 0.2.0

Worlds and the game.

- `restore_world`: put a world back from a backup, or only an area of it (whole region files). The restore is planned while the server runs and done at the next start, before the worlds load; the world as it was is kept in `backups/worlds/replaced`. Needs approval. `cancel_world_restore` cancels a planned restore.
- Daily world backups: `world-backups.daily-at` in `config.yml` (for example `"04:00"`), with `world-backups.keep` and `world-backups.worlds`. `/craftmcp backup [world]` backs up now.
- New tools for the game: `message_players`, `give_item`, `teleport_player`, `moderate_player` (warn, kick, ban for a while or for good, unban) and `world_rule` (time, weather, difficulty, game rules, world border). Kicks, bans, difficulty, game rules and the border need approval.
- `/craftmcp status` shows a planned world restore.

## 0.1.0

The first release.

- Paper, Purpur (1.20.6 – 26.x) and Velocity (3.4+) plugins that connect your server to CraftMCP, with no ports to open.
- Tools for the AI: server status and logs, a stack profiler for lag, players and their inventories, world settings, config files (with a backup before every change), console commands, and scheduled commands with countdowns.
- Plugins: find updates on Modrinth and install them, with approval.
- With CoreProtect: who changed a block. With LuckPerms: groups and permissions.
- World backups as zip files.
- Four levels (read, modify, command, dangerous), set in `plugins/CraftMCP/config.yml`. Dangerous commands wait for approval in game, in the console or on the dashboard.
