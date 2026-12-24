# Fabric・NeoForge サーバー

CraftMCP は Fabric と NeoForge のサーバー用 Mod としても使えます。つなぎ方、使えるツール、安全の仕組み（レベル、承認、監査ログ、変更前のバックアップ）は Paper プラグインと同じです。

## 導入 {#install}

1. Minecraft 1.21.1、1.21.11、26.1.2、26.2、26.3 のいずれかで動く、[Fabric API](https://modrinth.com/mod/fabric-api) 入りの Fabric サーバーか NeoForge サーバーが必要です。Java は 1.21.x なら 21 以降、26.x なら 25 が必要です。
2. [ダウンロードページ](/download)で、ローダーと Minecraft のバージョンに合う jar を選びます（`CraftMCP-Fabric-<バージョン>+<Minecraft>.jar` または `CraftMCP-NeoForge-<バージョン>+<Minecraft>.jar`）。`mods/` に入れて（Fabric では Fabric API も）、サーバーを再起動します。
3. コンソールかゲーム内で `/craftmcp pair` を実行し、表示されたリンクを開きます。

設定ファイルは `config/craftmcp/config.yml` です。項目は Paper と同じです（[設定](/docs/config)）。AI が使えるファイルは、標準では `config/` と `server.properties` です。

## コマンドと承認 {#commands}

`/craftmcp`（または `/cmcp`）はレベル 4 のオペレーター用で、`status`、`pair`、`backup`、`reload` があります。レベル 3 以上のオペレーターは、ゲーム内のボタンか `/craftmcp approve <id>`、`/craftmcp deny <id>` で承認に答えられます。コンソールはいつでも答えられます。

## AI ができること {#tools}

Paper と同じ[ツール](/docs/tools)が使えます。プラグインの代わりに Mod を扱います。

- `list_mods`: すべての Mod の一覧、または 1 つの Mod の説明、作者、依存、jar、設定ファイル。
- `mod_updates` と `install_mod`: このローダーと Minecraft バージョン向けの新しい版を CraftShelf と Modrinth で探し、入れます（古い jar は `config/craftmcp/old-jars` に移します）。
- `profile_server` は Mod ごとにかかった時間を出します。
- Mod 版には CoreProtect がないため、`block_history` は CraftMCP 自身の[ブロックログ](/docs/config#block-log)を読みます。

## Paper との違い {#differences}

- ワールドはすべてのディメンションを含む 1 つのフォルダーなので、バックアップはワールド全体です。範囲の巻き戻しは、ディメンションを 1 つ選んで行えます（`dimension`、例: `the_nether`）。
- ゲームルールの名前は Minecraft のバージョンに従います。1.21.11 より前は `keepInventory`、1.21.11 からは `keep_inventory` です。
- ゲーム内の操作はバニラのコマンドで行うので、返答もそのコマンドのものです。
