# 配置

所有设置都在 `plugins/CraftMCP/config.yml` 中（Velocity 为 `plugins/craftmcp/config.yml`）。修改后运行 `/craftmcp reload`。

## 连接 {#connection}

```yaml
relay:
  url: "wss://craftmcp.aki.sh/agent"
  token: ""
server-name: ""
```

| 设置 | |
|---|---|
| `relay.url` | 服务器连接的地址。只有在[自己运行中继](/docs/self-hosting)时才需要修改 |
| `relay.token` | 由 `/craftmcp pair` 写入。有了它就能以你的服务器身份连接，请勿泄露 |
| `server-name` | AI 看到的名称。留空则使用服务器文件夹名 |

## 模式 {#levels}

```yaml
mode: ask
max-mode: auto
calls-per-minute: 60
```

| 设置 | |
|---|---|
| `mode` | `read`、`ask`、`auto` 或 `full`。在控制台选择模式之前，以及使用[自己运行的中继](/docs/self-hosting)时使用。参见[权限与批准](/docs/levels#modes) |
| `max-mode` | 控制台可以选择的最高模式 |
| `calls-per-minute` | AI 每分钟最多操作这么多次 |

没有 `mode` 时，仍会读取旧的 `allowed-levels`。

## 文件 {#files}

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

| 设置 | |
|---|---|
| `files.allowed` | AI 可以读写的路径。文件夹以 `/` 结尾。仅限配置类文件（`.yml`、`.properties`、`.json`、`.toml` 等） |
| `files.denied` | 即使在允许的文件夹中也绝不打开 |
| `files.max-size-kb` | 不打开超过此大小的文件 |

> 无论这里写了什么，AI 都无法离开服务器文件夹、跟随链接，或打开 jar 和世界。

## 命令 {#commands}

```yaml
commands:
  dangerous: [op, deop, stop, restart, reload, ...]
  output-ticks: 10
```

| 设置 | |
|---|---|
| `commands.dangerous` | 需要批准的命令。带命名空间的形式（`minecraft:op`）也包括在内。`"co rollback"` 表示第一个参数为 `rollback` 的 `co` 命令 |
| `commands.output-ticks` | 收集命令输出的时间（tick，1 tick = 50 毫秒） |

Paper 上的默认列表：`op`、`deop`、`stop`、`restart`、`reload`、`rl`、`ban`、`ban-ip`、`pardon`、`pardon-ip`、`kick`、`whitelist`、`save-off`、`kill`、`clear`、`fill`、`clone`、`setblock`、`execute`、`lp`、`luckperms`、`pex`、`permissions`、`plugman`、`worldedit`、`we`、`mv`、`multiverse-core`、`difficulty`、`gamerule`、`transfer`，以及 CoreProtect（`co`、`core`、`coreprotect`）的回滚、恢复、清除和撤销命令。

Velocity 上：`shutdown`、`end`、`stop`、`velocity`、`send`、`kick`、`ban`、`tempban`、`ipban`、`unban`、`lpv`、`luckpermsvelocity`、`lp`、`luckperms`、`plugman`、`alert`、`server`。

## 批准与备份 {#approval}

```yaml
approval:
  timeout-seconds: 90
backups:
  keep: 100
language: auto
```

| 设置 | |
|---|---|
| `approval.timeout-seconds` | 等待回答的时间。没有回答就不执行 |
| `backups.keep` | 在 `plugins/CraftMCP/backups` 中保留的文件备份数量 |
| `language` | 消息语言：`auto`（每个玩家的游戏语言）、`en` 或 `ja` |

## 方块日志 {#block-log}

CraftMCP 为 `block_history` 记录谁破坏、放置和使用了方块（箱子、门、按钮、拉杆等）。在 Paper 上，只有未安装 CoreProtect 时才记录；安装了 CoreProtect 则使用它的记录。

```yaml
block-log:
  enabled: true
  keep-days: 30
```

| 设置 | |
|---|---|
| `block-log.enabled` | `false`：不记录 |
| `block-log.keep-days` | 记录保留的天数（最多 365）。保存在 CraftMCP 文件夹的 `block-log/` 中，每天一个文件 |

## 世界备份 {#worlds}

```yaml
world-backups:
  keep: 5
  daily-at: "04:00"
  worlds: []
```

| 设置 | |
|---|---|
| `world-backups.keep` | 在 `backups/worlds` 中每个世界保留的备份数量 |
| `world-backups.daily-at` | 每天在服务器时钟的这个时间备份，例如 `"04:00"`。留空：仅在需要时备份 |
| `world-backups.worlds` | 每日备份包含的世界。留空：全部 |

### 外部存储 {#storage}

每个世界备份还可以复制到兼容 S3 的存储（AWS S3、Cloudflare R2、Backblaze B2、Wasabi、MinIO 等），即使磁盘损坏，备份也不会丢失。

```yaml
world-backups:
  storage:
    endpoint: "https://<account>.r2.cloudflarestorage.com"
    region: "auto"
    bucket: "minecraft-backups"
    access-key: "..."
    secret-key: "..."
```

| 设置 | |
|---|---|
| `storage.endpoint` | 存储的地址。留空：不使用 |
| `storage.region` | 存储桶的区域；R2 用 `auto` |
| `storage.bucket` | 存储桶 |
| `storage.access-key`, `storage.secret-key` | 可以在存储桶中读写、列出和删除的访问密钥。也可以用环境变量 `CRAFTMCP_STORAGE_SECRET_KEY` 代替 `secret-key` |
| `storage.prefix` | 加在每个文件名前面。默认：服务器名称加 `/` |
| `storage.path-style` | `true`：`https://endpoint/bucket/file`。`false`：`https://bucket.endpoint/file` |
| `storage.keep` | 存储中每个世界保留的副本数。默认与 `keep` 相同 |

只在存储中的备份也会显示在 `list_world_backups` 和控制台中，`restore_world` 会先下载它。AI 永远无法读取 `plugins/CraftMCP/`，所以密钥不会落到 AI 手中。
