# 権限と承認

AI に何をさせるかは、サーバーごとにあなたが決めます。AI が自分で変えることはできません。

## 4 つの段階 {#levels}

| 段階 | AI ができること |
|---|---|
| `read` | 状態・ログ・プレイヤー・プラグイン・設定ファイルを見る |
| `modify` | 設定ファイルの書き換え（先にバックアップ）、バックアップからの復元、ワールドのバックアップ |
| `command` | コンソールコマンドの実行と予約 |
| `dangerous` | `op`・`stop`・`ban` などのコマンドと、プラグインの導入、権限やアクセスを決める設定ファイルの書き換え。必ず承認を待ちます |

`plugins/CraftMCP/config.yml` の `allowed-levels` で決めます。

```yaml title="plugins/CraftMCP/config.yml"
allowed-levels: [read, modify, command]
```

変えたら `/craftmcp reload` を実行します。最初の設定は `[read, modify]` です。

> 危険なコマンドを使うには `command` も必要です。危険なコマンドもコンソールコマンドだからです。

## 危険なコマンド {#dangerous}

一覧は設定の `commands.dangerous` です。元に戻しにくいコマンドや、誰が何をできるかを変えるコマンドが最初から入っています。`op`、`deop`、`stop`、`restart`、`ban`、`kick`、`whitelist`、`fill`、`execute`、`gamerule`、権限プラグイン（`lp`、`luckperms`）、WorldEdit、Multiverse、CoreProtect の巻き戻しなどです。全体は[設定](/docs/config#commands)を見てください。

`minecraft:op` のような名前空間付きの形も対象です。`co rollback` のように 2 語の項目は、そのコマンドの最初の引数がそれのときだけ当てはまります。`co lookup` は対象外です。

## 承認が必要なファイル {#sensitive-files}

誰が何をできるか、サーバーにどう入れるかを決めるファイルは、`modify` でも書き換えられません。`dangerous` を許可したうえで、毎回承認を待ちます。`server.properties`、`permissions.yml`、`commands.yml`、`bukkit.yml`、`ops.json`、`whitelist.json`、`velocity.toml` と、LuckPerms・Essentials・GroupManager・Geyser・Floodgate などのフォルダーです。書き換えたファイルのバックアップからの復元も同じです。

危険なコマンドのうち、`op`、`deop`、`stop`、`execute`、`function`、`sudo`、`lp`、`lpv` などは、設定の一覧になくても必ず承認を待ちます。

## 承認のしかた {#approve}

AI が危険な操作をしようとすると、実行せずに待ちます。`craftmcp.approve` の権限を持つ人（最初は OP）には、ゲーム内に次のように表示されます。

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
