# Velocity のネットワーク

ネットワークでは、プロキシと裏のサーバーをそれぞれ別につなぎます。AI からは別々のサーバーとして見えます。

## 入れ方 {#install}

1. プロキシの `plugins/` に `CraftMCP-Velocity-<バージョン>.jar` を入れて、プロキシを再起動します。
2. AI に使わせたい裏のサーバー（Paper・Purpur・Folia）に、それぞれ `CraftMCP-Paper-<バージョン>.jar` を入れます。
3. プロキシと、裏のサーバーのそれぞれで `/craftmcp pair` を実行します。

プロキシの設定は `plugins/craftmcp/config.yml` です（Paper と違って小文字です）。

## プロキシで AI ができること {#tools}

- `proxy_status`: プロキシのバージョン・メモリ・プレイヤーと、裏のサーバーごとの応答の有無・バージョン・プレイヤー・遅延。
- `list_players`: プレイヤーと、その接続先・Ping・バージョン。
- `performance`、`profile_server`、`player_info`、`list_plugins`、`plugin_updates`、`install_plugin`、`permissions`（プロキシに LuckPerms があるとき）。
- ログ、設定ファイル（`velocity.toml` と `plugins/`）、バックアップは Paper と同じです。
- `glist` や `send` などのプロキシのコマンドを `run_command` と `schedule_command` で。

全体は[ツール](/docs/tools#velocity)を見てください。

## プロキシでの承認 {#approvals}

Velocity には OP がないので、LuckPerms などの権限プラグインで `craftmcp.approve` を与えます。

```
/lpv user Steve permission set craftmcp.approve true
```

プロキシのコンソールはいつでも答えられます。プロキシの危険なコマンドには `shutdown`、`send`、`kick`、`ban`、`server`、`alert` などがあります。

## コツ {#tips}

- それぞれの設定で `server-name` を付けると、AI がサーバーを見分けやすくなります（例: `lobby`、`survival`）。
- まとめて[プロジェクト](/docs/dashboard#projects)に入れ、使える AI アプリを絞れます。
