# Fabric サーバー

CraftMCP は Fabric のサーバー用 Mod としても使えます。つなぎ方は Paper のプラグインと同じで、段階、承認、操作の記録、変更前のバックアップといった安全の仕組みもそのままです。

## 入れ方 {#install}

1. Minecraft 26.3 の Fabric サーバー、[Fabric API](https://modrinth.com/mod/fabric-api)、Java 25 が必要です。
2. `CraftMCP-Fabric-<バージョン>.jar` と Fabric API を `mods/` に入れて、サーバーを再起動します。
3. コンソールかゲーム内で `/craftmcp pair` を実行し、表示されたリンクを開きます。

設定ファイルは `config/craftmcp/config.yml` です。設定項目は Paper と同じです（[設定](/docs/config)）。AI が扱えるファイルは、既定では `config/` と `server.properties` です。

## コマンドと承認 {#commands}

`/craftmcp`（`/cmcp`）は権限レベル 4 のオペレーター用です: `status`、`pair`、`backup`、`reload`。承認には、権限レベル 3 以上のオペレーターがゲーム内のボタンか `/craftmcp approve <id>`、`/craftmcp deny <id>` で答えられます。コンソールからはいつでも答えられます。

## AI ができること {#tools}

- `server_status`、`performance`、`list_players`、`list_mods`、`access_lists`
- `run_command` と `schedule_command`（危険なコマンドの扱いは Paper と同じ）
- `message_players`、`give_item`、`teleport_player`、`moderate_player`、`world_rule`
- ワールドのバックアップ: `backup_world`、`list_world_backups`、`restore_world`、`cancel_world_restore`、S3 互換ストレージへのコピー
- ログ、設定ファイルとそのバックアップ、LuckPerms を入れていれば `permissions`

## Paper との違い {#differences}

- Fabric のワールドはすべてのディメンションを 1 つのフォルダーに持つため、バックアップはワールド全体で、戻すのもワールド全体だけです（範囲を指定しての巻き戻しはできません）。
- BAN は無期限です。Fabric では `moderate_player` に期間を付けられません。
- プラグイン関係のツール（`list_plugins`、`install_plugin`）はありません。`world_stats`、`profile_server`、`player_info`、`player_inventory`、`block_history` もまだありません。
- ゲーム内の操作はバニラのコマンドで実行するため、結果もそのコマンドの返事になります。
