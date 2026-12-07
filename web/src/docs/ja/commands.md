# コマンドと権限

## コマンド {#commands}

`/craftmcp`（または `/cmcp`）は、コンソールでもゲーム内でも使えます。

| コマンド | できること | 権限 |
|---|---|---|
| `/craftmcp status` | 接続しているか、サーバー名、リレー、許可している段階 | `craftmcp.admin` |
| `/craftmcp pair` | サーバーをアカウントにつなぐためのコードとリンクを表示 | `craftmcp.admin` |
| `/craftmcp approve <番号>` | 承認待ちの操作を承認 | `craftmcp.approve` |
| `/craftmcp deny <番号>` | 承認待ちの操作を拒否 | `craftmcp.approve` |
| `/craftmcp backup [ワールド]` | 今すぐワールドをバックアップする（1 つだけでも可） | `craftmcp.admin` |
| `/craftmcp reload` | `config.yml` を読み直して、つなぎ直す | `craftmcp.admin` |

`/craftmcp` だけなら `/craftmcp status` と同じです。

## 権限 {#permissions}

| 権限 | | 初期値 |
|---|---|---|
| `craftmcp.admin` | 状態の確認、ペアリング、再読み込み。`craftmcp.approve` を含みます | OP |
| `craftmcp.approve` | 危険な操作について尋ねられ、答えられる | OP |

Velocity には OP がないので、LuckPerms などの権限プラグインで与えます。コンソールはいつでもすべてのコマンドを使えます。

## ファイル {#files}

| 場所 | |
|---|---|
| `plugins/CraftMCP/config.yml` | [設定](/docs/config) |
| `plugins/CraftMCP/audit.log` | AI の呼び出しすべて。時刻、アプリ、ツール、引数、結果 |
| `plugins/CraftMCP/backups/` | 変更前の設定ファイル |
| `plugins/CraftMCP/old-jars/` | `install_plugin` で置き換えたプラグインの jar |
| `backups/worlds/` | `backup_world` で取ったワールドのバックアップ |
