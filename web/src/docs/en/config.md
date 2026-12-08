# Configuration

All settings are in `plugins/CraftMCP/config.yml` (on Velocity, `plugins/craftmcp/config.yml`). After a change, run `/craftmcp reload`.

## Connection {#connection}

```yaml
relay:
  url: "wss://craftmcp.aki.sh/agent"
  token: ""
server-name: ""
```

| Setting | |
|---|---|
| `relay.url` | Where the server connects. Change it only for a [relay you run yourself](/docs/self-hosting) |
| `relay.token` | Filled in by `/craftmcp pair`. Keep it secret: it lets a server connect as yours |
| `server-name` | The name the AI sees. Empty: the server folder's name |

## Mode {#levels}

```yaml
mode: ask
max-mode: full
calls-per-minute: 60
```

| Setting | |
|---|---|
| `mode` | `read`, `ask`, `auto` or `full`. Used until you choose a mode on the dashboard, and always with a [relay you run yourself](/docs/self-hosting). See [Levels and approvals](/docs/levels#modes) |
| `max-mode` | The highest mode the dashboard may choose |
| `calls-per-minute` | At most this many AI actions per minute |

An older `allowed-levels` setting is still read when `mode` is missing.

## Files {#files}

```yaml
files:
  allowed:
    - plugins/
    - config/
    - server.properties
    - bukkit.yml
    - spigot.yml
    - commands.yml
    - permissions.yml
    - help.yml
  denied:
    - plugins/CraftMCP/
    - plugins/.paper-remapped/
  max-size-kb: 512
```

| Setting | |
|---|---|
| `files.allowed` | Paths the AI may read and write. Folders end with `/`. Only config-like files (`.yml`, `.properties`, `.json`, `.toml`, ...) |
| `files.denied` | Never, even inside an allowed folder |
| `files.max-size-kb` | Larger files are not opened |

> The AI can never reach outside the server folder, follow links, or open jars and worlds, whatever is listed here.

## Commands {#commands}

```yaml
commands:
  dangerous: [op, deop, stop, restart, reload, ...]
  output-ticks: 10
```

| Setting | |
|---|---|
| `commands.dangerous` | Commands that need approval. Namespaces (`minecraft:op`) are covered too. `"co rollback"` means the `co` command with `rollback` as its first argument |
| `commands.output-ticks` | How long to collect a command's output, in ticks (1 tick = 50 ms) |

The default list on Paper: `op`, `deop`, `stop`, `restart`, `reload`, `rl`, `ban`, `ban-ip`, `pardon`, `pardon-ip`, `kick`, `whitelist`, `save-off`, `kill`, `clear`, `fill`, `clone`, `setblock`, `execute`, `lp`, `luckperms`, `pex`, `permissions`, `plugman`, `worldedit`, `we`, `mv`, `multiverse-core`, `difficulty`, `gamerule`, `transfer`, and the rollback, restore, purge and undo commands of CoreProtect (`co`, `core`, `coreprotect`).

On Velocity: `shutdown`, `end`, `stop`, `velocity`, `send`, `kick`, `ban`, `tempban`, `ipban`, `unban`, `lpv`, `luckpermsvelocity`, `lp`, `luckperms`, `plugman`, `alert`, `server`.

## Approvals and backups {#approval}

```yaml
approval:
  timeout-seconds: 90
backups:
  keep: 100
language: auto
```

| Setting | |
|---|---|
| `approval.timeout-seconds` | How long to wait for an answer. No answer means no |
| `backups.keep` | How many file backups to keep in `plugins/CraftMCP/backups` |
| `language` | Message language: `auto` (each player's game language), `en` or `ja` |

## Block log {#block-log}

CraftMCP records who breaks, places and uses blocks (chests, doors, buttons, levers, ...) for `block_history`. On Paper this happens only when CoreProtect is not installed; with CoreProtect, its records are used.

```yaml
block-log:
  enabled: true
  keep-days: 30
```

| Setting | |
|---|---|
| `block-log.enabled` | `false`: record nothing |
| `block-log.keep-days` | Days to keep the records (at most 365). They are in `block-log/` in CraftMCP's folder, one file a day |

## World backups {#worlds}

```yaml
world-backups:
  keep: 5
  daily-at: "04:00"
  worlds: []
```

| Setting | |
|---|---|
| `world-backups.keep` | How many world backups to keep per world in `backups/worlds` |
| `world-backups.daily-at` | Back up every day at this time of the server's clock, e.g. `"04:00"`. Empty: only when asked |
| `world-backups.worlds` | Which worlds the daily backup covers. Empty: all |

### External storage {#storage}

Each world backup can also be copied to S3-compatible storage (AWS S3, Cloudflare R2, Backblaze B2, Wasabi, MinIO, ...), so losing the disk does not lose the backups.

```yaml
world-backups:
  storage:
    endpoint: "https://<account>.r2.cloudflarestorage.com"
    region: "auto"
    bucket: "minecraft-backups"
    access-key: "..."
    secret-key: "..."
```

| Setting | |
|---|---|
| `storage.endpoint` | The storage's address. Empty: off |
| `storage.region` | The bucket's region; `auto` for R2 |
| `storage.bucket` | The bucket |
| `storage.access-key`, `storage.secret-key` | An access key that may read, write, list and delete in the bucket. Instead of `secret-key`, the `CRAFTMCP_STORAGE_SECRET_KEY` environment variable also works |
| `storage.prefix` | Put before every file name. Default: the server name and `/` |
| `storage.path-style` | `true`: `https://endpoint/bucket/file`. `false`: `https://bucket.endpoint/file` |
| `storage.keep` | Copies kept per world in the storage. Default: the same as `keep` |

A backup that is only in the storage still shows up in `list_world_backups` and on the dashboard, and `restore_world` downloads it first. The AI can never read `plugins/CraftMCP/`, so the keys stay out of its reach.
