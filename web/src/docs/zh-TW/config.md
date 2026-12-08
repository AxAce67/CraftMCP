# 設定

所有設定都在 `plugins/CraftMCP/config.yml` 中（Velocity 為 `plugins/craftmcp/config.yml`）。修改後執行 `/craftmcp reload`。

## 連線 {#connection}

```yaml
relay:
  url: "wss://craftmcp.aki.sh/agent"
  token: ""
server-name: ""
```

| 設定 | |
|---|---|
| `relay.url` | 伺服器連線的位址。只有在[自行執行中繼](/docs/self-hosting)時才需要修改 |
| `relay.token` | 由 `/craftmcp pair` 寫入。有了它就能以你的伺服器身分連線，請勿外流 |
| `server-name` | AI 看到的名稱。留空則使用伺服器資料夾名稱 |

## 模式 {#levels}

```yaml
mode: ask
max-mode: full
calls-per-minute: 60
```

| 設定 | |
|---|---|
| `mode` | `read`、`ask`、`auto` 或 `full`。在控制台選擇模式之前，以及使用[自己執行的中繼](/docs/self-hosting)時使用。參見[權限與核准](/docs/levels#modes) |
| `max-mode` | 控制台可以選擇的最高模式 |
| `calls-per-minute` | AI 每分鐘最多操作這麼多次 |

沒有 `mode` 時，仍會讀取舊的 `allowed-levels`。

## 檔案 {#files}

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

| 設定 | |
|---|---|
| `files.allowed` | AI 可以讀寫的路徑。資料夾以 `/` 結尾。僅限設定類檔案（`.yml`、`.properties`、`.json`、`.toml` 等） |
| `files.denied` | 即使在允許的資料夾中也絕不開啟 |
| `files.max-size-kb` | 不開啟超過此大小的檔案 |

> 無論這裡寫了什麼，AI 都無法離開伺服器資料夾、跟隨連結，或開啟 jar 和世界。

## 指令 {#commands}

```yaml
commands:
  dangerous: [op, deop, stop, restart, reload, ...]
  output-ticks: 10
```

| 設定 | |
|---|---|
| `commands.dangerous` | 需要核准的指令。帶命名空間的形式（`minecraft:op`）也包含在內。`"co rollback"` 表示第一個參數為 `rollback` 的 `co` 指令 |
| `commands.output-ticks` | 收集指令輸出的時間（tick，1 tick = 50 毫秒） |

Paper 上的預設清單：`op`、`deop`、`stop`、`restart`、`reload`、`rl`、`ban`、`ban-ip`、`pardon`、`pardon-ip`、`kick`、`whitelist`、`save-off`、`kill`、`clear`、`fill`、`clone`、`setblock`、`execute`、`lp`、`luckperms`、`pex`、`permissions`、`plugman`、`worldedit`、`we`、`mv`、`multiverse-core`、`difficulty`、`gamerule`、`transfer`，以及 CoreProtect（`co`、`core`、`coreprotect`）的回溯、還原、清除和復原指令。

Velocity 上：`shutdown`、`end`、`stop`、`velocity`、`send`、`kick`、`ban`、`tempban`、`ipban`、`unban`、`lpv`、`luckpermsvelocity`、`lp`、`luckperms`、`plugman`、`alert`、`server`。

## 核准與備份 {#approval}

```yaml
approval:
  timeout-seconds: 90
backups:
  keep: 100
language: auto
```

| 設定 | |
|---|---|
| `approval.timeout-seconds` | 等待回答的時間。沒有回答就不執行 |
| `backups.keep` | 在 `plugins/CraftMCP/backups` 中保留的檔案備份數量 |
| `language` | 訊息語言：`auto`（每位玩家的遊戲語言）、`en` 或 `ja` |

## 方塊日誌 {#block-log}

CraftMCP 為 `block_history` 記錄誰破壞、放置與使用了方塊（箱子、門、按鈕、拉桿等）。在 Paper 上，只有未安裝 CoreProtect 時才會記錄；安裝了 CoreProtect 則使用它的紀錄。

```yaml
block-log:
  enabled: true
  keep-days: 30
```

| 設定 | |
|---|---|
| `block-log.enabled` | `false`：不記錄 |
| `block-log.keep-days` | 紀錄保留的天數（最多 365）。存放在 CraftMCP 資料夾的 `block-log/` 中，每天一個檔案 |

## 世界備份 {#worlds}

```yaml
world-backups:
  keep: 5
  daily-at: "04:00"
  worlds: []
```

| 設定 | |
|---|---|
| `world-backups.keep` | 在 `backups/worlds` 中每個世界保留的備份數量 |
| `world-backups.daily-at` | 每天在伺服器時鐘的這個時間備份，例如 `"04:00"`。留空：只在需要時備份 |
| `world-backups.worlds` | 每日備份包含的世界。留空：全部 |

### 外部儲存空間 {#storage}

每個世界備份還可以複製到相容 S3 的儲存空間（AWS S3、Cloudflare R2、Backblaze B2、Wasabi、MinIO 等），即使磁碟損壞，備份也不會遺失。

```yaml
world-backups:
  storage:
    endpoint: "https://<account>.r2.cloudflarestorage.com"
    region: "auto"
    bucket: "minecraft-backups"
    access-key: "..."
    secret-key: "..."
```

| 設定 | |
|---|---|
| `storage.endpoint` | 儲存空間的位址。留空：不使用 |
| `storage.region` | 儲存桶的區域；R2 用 `auto` |
| `storage.bucket` | 儲存桶 |
| `storage.access-key`, `storage.secret-key` | 可以在儲存桶中讀寫、列出和刪除的存取金鑰。也可以用環境變數 `CRAFTMCP_STORAGE_SECRET_KEY` 代替 `secret-key` |
| `storage.prefix` | 加在每個檔名前面。預設：伺服器名稱加 `/` |
| `storage.path-style` | `true`：`https://endpoint/bucket/file`。`false`：`https://bucket.endpoint/file` |
| `storage.keep` | 儲存空間中每個世界保留的副本數。預設與 `keep` 相同 |

只在儲存空間中的備份也會顯示在 `list_world_backups` 和控制台中，`restore_world` 會先下載它。AI 永遠無法讀取 `plugins/CraftMCP/`，所以金鑰不會落到 AI 手中。
