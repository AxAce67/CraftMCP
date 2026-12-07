# Commands and permissions

## Commands {#commands}

`/craftmcp` (or `/cmcp`) works in the console and in game.

| Command | What it does | Permission |
|---|---|---|
| `/craftmcp status` | Whether the server is connected, the server name, the relay, and the allowed levels | `craftmcp.admin` |
| `/craftmcp pair` | Shows a code and a link to connect the server to your account | `craftmcp.admin` |
| `/craftmcp approve <number>` | Approves a waiting action | `craftmcp.approve` |
| `/craftmcp deny <number>` | Denies a waiting action | `craftmcp.approve` |
| `/craftmcp backup [world]` | Backs up the worlds now (or one world) | `craftmcp.admin` |
| `/craftmcp reload` | Reads `config.yml` again and reconnects | `craftmcp.admin` |

`/craftmcp` alone is the same as `/craftmcp status`.

## Permissions {#permissions}

| Permission | | Default |
|---|---|---|
| `craftmcp.admin` | Status, pairing and reload. Includes `craftmcp.approve` | operators |
| `craftmcp.approve` | Is asked about dangerous actions and can answer them | operators |

On Velocity there are no operators: give these with a permission plugin such as LuckPerms. The console can always use every command.

## Files {#files}

| Path | |
|---|---|
| `plugins/CraftMCP/config.yml` | The [configuration](/docs/config) |
| `plugins/CraftMCP/audit.log` | Every AI call: time, app, tool, arguments, result |
| `plugins/CraftMCP/backups/` | Config files as they were before each change |
| `plugins/CraftMCP/old-jars/` | Plugin jars replaced by `install_plugin` |
| `backups/worlds/` | World backups made by `backup_world` |
