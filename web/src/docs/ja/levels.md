# 権限と承認

AI に何をさせるかは、サーバーごとにあなたが決めます。AI が自分で変えることはできません。

## 4 つのモード {#modes}

[ダッシュボード](/docs/dashboard)のサーバーのページで、サーバーごとに選びます。すぐに反映されます。

| モード | 見る | 設定ファイルの書き換え | コンソールコマンド | 危険な操作 |
|---|---|---|---|---|
| 見るだけ（`read`） | ✓ | — | — | — |
| 確認あり（`ask`） | ✓ | ✓ | 承認 | 承認 |
| 自動（`auto`） | ✓ | ✓ | ✓ | 承認 |
| フルアクセス（`full`） | ✓ | ✓ | ✓ | ✓ |

最初は「確認あり」です。

### 選べるいちばん上のモード {#max-mode}

ダッシュボードで選べるのは、`plugins/CraftMCP/config.yml` の `max-mode` までです。最初は `full` で、4 つとも選べます。フルアクセスを選ぶときは確認画面が出て、パスキーかメールのコードでもう一度本人確認をします。フルアクセスにすると、アカウントのメールアドレスに通知が届きます。本人確認から 5 分のあいだは確認だけで続けて変えられ、続けて変えた分の通知は 1 通にまとめます。乗っ取られたセッションだけではフルアクセスにできず、気づかないうちに変わることもありません。ダッシュボードからフルアクセスを選べないようにするには、`max-mode` を `auto` にします。

```yaml title="plugins/CraftMCP/config.yml"
mode: ask        # ダッシュボードで選ぶまでのモード
max-mode: auto   # ダッシュボードでフルアクセスを選べないようにする
```

変えたら `/craftmcp reload` を実行します。0.4.0 より前の設定もそのまま使えます。`allowed-levels: [read]` は「見るだけ」、`[read, modify]` は「確認あり」、`command` を含むものは「自動」になります。

## 操作の段階 {#levels}

| 段階 | AI ができること |
|---|---|
| `read` | 状態・ログ・プレイヤー・プラグイン・設定ファイルを見る |
| `modify` | 設定ファイルの書き換え（先にバックアップ）、バックアップからの復元、ワールドのバックアップ |
| `command` | コンソールコマンドの実行と予約 |
| `dangerous` | `op`・`stop`・`ban` などのコマンド、プラグインの導入、ワールドの巻き戻し、権限やアクセスを決める設定ファイルの書き換え |

## 危険なコマンド {#dangerous}

一覧は設定の `commands.dangerous` です。元に戻しにくいコマンドや、誰が何をできるかを変えるコマンドが最初から入っています。`op`、`deop`、`stop`、`restart`、`ban`、`kick`、`whitelist`、`fill`、`execute`、`gamerule`、権限プラグイン（`lp`、`luckperms`）、WorldEdit、Multiverse、CoreProtect の巻き戻しなどです。全体は[設定](/docs/config#commands)を見てください。

`minecraft:op` のような名前空間付きの形も対象です。`co rollback` のように 2 語の項目は、そのコマンドの最初の引数がそれのときだけ当てはまります。`co lookup` は対象外です。

## 承認が必要なファイル {#sensitive-files}

誰が何をできるか、サーバーにどう入れるかを決めるファイルは、設定ファイルでも危険な操作として扱います。フルアクセス以外では、毎回承認を待ちます。`server.properties`、`permissions.yml`、`commands.yml`、`bukkit.yml`、`ops.json`、`whitelist.json`、`velocity.toml` と、LuckPerms・Essentials・GroupManager・Geyser・Floodgate などのフォルダーです。書き換えたファイルのバックアップからの復元も同じです。

危険なコマンドのうち、`op`、`deop`、`stop`、`execute`、`function`、`sudo`、`lp`、`lpv` などは、設定の一覧になくても必ず承認を待ちます。

## 承認のしかた {#approve}

モードで承認が必要な操作を AI がしようとすると、実行せずに待ちます。`craftmcp.approve` の権限を持つ人（最初は OP）には、ゲーム内に次のように表示されます。

```
[CraftMCP] Claude が /op Steve を実行しようとしています（#3、あと 90 秒）
[承認] [拒否]
```

答えられる場所は 3 つです。

- **ゲーム内**: [承認] か [拒否] をクリックします。
- **コンソール**: `/craftmcp approve 3` か `/craftmcp deny 3` を実行します。
- **ダッシュボード**: 「承認待ち」から答えます。設定ファイルの書き換えなら、変わる行（差分）も見られます。パスワードなどは隠したままです。

`approval.timeout-seconds`（最初は 90 秒）のうちに返事がなければ、実行しません。承認待ちを Discord やメールで知らせることもできます。[通知](/docs/notifications)を見てください。

## AI に決してできないこと {#never}

- 許可したフォルダーの外のファイルを開くこと。リンクをたどって外に出ることもできません。
- ファイルのツールで jar・ワールド・CraftMCP 自身の設定を読み書きすること。ワールドを読むのは `backup_world` だけで、jar が変わるのは承認を経た `install_plugin` だけです。
- 秘密の値を見ること。設定ファイルのパスワード・トークン・キー・Webhook は `<hidden:N>` と表示され、書き込むときもそのまま残ります。

すべての呼び出しは `plugins/CraftMCP/audit.log` と、[ダッシュボード](/docs/dashboard)の操作の履歴に記録されます。
