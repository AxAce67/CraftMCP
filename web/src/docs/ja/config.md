# 設定

設定はすべて `plugins/CraftMCP/config.yml` にあります（Velocity では `plugins/craftmcp/config.yml`）。変えたら `/craftmcp reload` を実行します。

## 接続 {#connection}

```yaml
relay:
  url: "wss://craftmcp.aki.sh/agent"
  token: ""
server-name: ""
```

| 項目 | |
|---|---|
| `relay.url` | サーバーの接続先。[リレーを自分で動かす](/docs/self-hosting)ときだけ変えます |
| `relay.token` | `/craftmcp pair` で書き込まれます。これがあればあなたのサーバーとしてつなげるので、人に見せないでください |
| `server-name` | AI から見える名前。空ならサーバーのフォルダー名です |

## モード {#levels}

```yaml
mode: ask
max-mode: auto
calls-per-minute: 60
```

| 項目 | |
|---|---|
| `mode` | `read`、`ask`、`auto`、`full` のどれか。ダッシュボードでモードを選ぶまでと、[自分で動かすリレー](/docs/self-hosting)ではこれを使います。[権限と承認](/docs/levels#modes)を見てください |
| `max-mode` | ダッシュボードで選べるいちばん上のモード |
| `calls-per-minute` | AI の操作は 1 分あたりこの回数まで |

`mode` がなければ、前の `allowed-levels` を読みます。

## ファイル {#files}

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

| 項目 | |
|---|---|
| `files.allowed` | AI が読み書きしてよい場所。フォルダーは `/` で終えます。設定ファイルの形式（`.yml`、`.properties`、`.json`、`.toml` など）だけです |
| `files.denied` | 許可したフォルダーの中でも、決して開かない場所 |
| `files.max-size-kb` | これより大きいファイルは開きません |

> ここに何を書いても、AI がサーバーのフォルダーの外に出たり、リンクをたどったり、jar やワールドを開いたりすることはできません。

## コマンド {#commands}

```yaml
commands:
  dangerous: [op, deop, stop, restart, reload, ...]
  output-ticks: 10
```

| 項目 | |
|---|---|
| `commands.dangerous` | 承認が必要なコマンド。名前空間付き（`minecraft:op`）も対象です。`"co rollback"` は、最初の引数が `rollback` の `co` コマンドを表します |
| `commands.output-ticks` | コマンドの出力を集める時間（ティック、1 ティック = 50 ミリ秒） |

Paper での最初の一覧: `op`、`deop`、`stop`、`restart`、`reload`、`rl`、`ban`、`ban-ip`、`pardon`、`pardon-ip`、`kick`、`whitelist`、`save-off`、`kill`、`clear`、`fill`、`clone`、`setblock`、`execute`、`lp`、`luckperms`、`pex`、`permissions`、`plugman`、`worldedit`、`we`、`mv`、`multiverse-core`、`difficulty`、`gamerule`、`transfer`、そして CoreProtect（`co`、`core`、`coreprotect`）の巻き戻し・復元・削除・取り消し。

Velocity: `shutdown`、`end`、`stop`、`velocity`、`send`、`kick`、`ban`、`tempban`、`ipban`、`unban`、`lpv`、`luckpermsvelocity`、`lp`、`luckperms`、`plugman`、`alert`、`server`。

## 承認とバックアップ {#approval}

```yaml
approval:
  timeout-seconds: 90
backups:
  keep: 100
language: auto
```

| 項目 | |
|---|---|
| `approval.timeout-seconds` | 返事を待つ時間。返事がなければ実行しません |
| `backups.keep` | `plugins/CraftMCP/backups` に残すファイルのバックアップの数 |
| `language` | メッセージの言語。`auto`（プレイヤーごとのゲームの言語）、`en`、`ja` |

## ブロックログ {#block-log}

CraftMCP は `block_history` のために、誰がブロックを壊した・置いた・使ったか（チェスト、ドア、ボタン、レバーなど）を記録します。Paper では CoreProtect がないときだけ記録し、CoreProtect があればその記録を使います。

```yaml
block-log:
  enabled: true
  keep-days: 30
```

| 項目 | |
|---|---|
| `block-log.enabled` | `false` にすると何も記録しません |
| `block-log.keep-days` | 記録を残す日数（最大 365）。CraftMCP のフォルダーの `block-log/` に 1 日 1 ファイルで保存します |

## ワールドのバックアップ {#worlds}

```yaml
world-backups:
  keep: 5
  daily-at: "04:00"
  worlds: []
```

| 設定 | |
|---|---|
| `world-backups.keep` | `backups/worlds` にワールドごとに残すバックアップの数 |
| `world-backups.daily-at` | 毎日この時刻（サーバーの時計）にバックアップする。例：`"04:00"`。空なら頼まれたときだけ |
| `world-backups.worlds` | 毎日のバックアップの対象にするワールド。空ならすべて |

### 外部ストレージ {#storage}

ワールドのバックアップを S3 互換のストレージ（AWS S3、Cloudflare R2、Backblaze B2、Wasabi、MinIO など）にもコピーできます。ディスクが壊れてもバックアップは残ります。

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
| `storage.endpoint` | ストレージのアドレス。空なら使いません |
| `storage.region` | バケットのリージョン。R2 は `auto` |
| `storage.bucket` | バケット |
| `storage.access-key`, `storage.secret-key` | バケットで読み書き・一覧・削除ができるアクセスキー。`secret-key` の代わりに環境変数 `CRAFTMCP_STORAGE_SECRET_KEY` も使えます |
| `storage.prefix` | ファイル名の前に付けるもの。既定はサーバー名と `/` |
| `storage.path-style` | `true` なら `https://endpoint/bucket/file`、`false` なら `https://bucket.endpoint/file` |
| `storage.keep` | ストレージに残すワールドごとのコピー数。既定は `keep` と同じ |

ストレージにしかないバックアップも `list_world_backups` とダッシュボードに出て、`restore_world` は先にそれをダウンロードします。AI は `plugins/CraftMCP/` を読めないので、キーが AI に渡ることはありません。
