<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset=".github/logo-dark.svg">
  <img src=".github/logo.svg" alt="CraftMCP" height="56">
</picture>

AI（Claude、ChatGPT、Gemini、Cursor など）に Minecraft サーバー（Paper / Purpur / Folia / Velocity / Fabric / NeoForge）の構築と管理を安全に任せられる、プラグインと MCP サーバー

[![build](https://img.shields.io/github/actions/workflow/status/AxAce67/CraftMCP/ci.yml?branch=main&label=build)](https://github.com/AxAce67/CraftMCP/actions/workflows/ci.yml) [![license](https://img.shields.io/github/license/AxAce67/CraftMCP)](LICENSE)<br>
![Minecraft](https://img.shields.io/badge/Minecraft-1.20.6%E2%80%9326.3-62B47A) ![server](https://img.shields.io/badge/server-Paper%20%7C%20Purpur%20%7C%20Folia%20%7C%20Velocity%20%7C%20Fabric%20%7C%20NeoForge-1E88E5) ![Java](https://img.shields.io/badge/Java-21%2B-E76F00) ![MCP](https://img.shields.io/badge/MCP-2026--07--28-6E56CF)

[English](README.md) | **日本語**

</div>

AI に話しかけるだけで、Minecraft サーバーの構築・設定・管理を安全に任せられるようにするプロジェクトです。
MCP に対応したどの AI クライアント（Claude、ChatGPT、Gemini、Cursor、VS Code など）からも使える
[MCP](https://modelcontextprotocol.io) サーバーと、サーバー側で実際の作業をするプラグインでできています。

> 開発中です（全 5 段階がそろいました）。Paper と Velocity のプラグイン、ワールドのバックアップと巻き戻し、公開版の中継と
> ダッシュボード [craftmcp.aki.sh](https://craftmcp.aki.sh)（お試し中）、自分で動かす中継ができています。

```
 AI クライアント ── MCP ──> 中継（TypeScript） ── WebSocket ──> Paper・Velocity 上の CraftMCP プラグイン
```

プラグインのほうから中継につなぐので、サーバー側のポート開放は不要です。プラグインは自分のツールを中継に伝え、
中継がそれを AI に見せます。

## AI ができること

| ツール | | レベル |
|---|---|---|
| `server_status` | バージョン、TPS と処理時間、メモリ、ワールド、プラグイン | 閲覧 |
| `performance` | 直近 100 tick の処理時間、GC、CPU、スレッド | 閲覧 |
| `profile_server` | ラグの原因を探す。サーバースレッドを計測し、プラグインごと・処理の種類ごとの時間と重いメソッドを出す | 閲覧 |
| `world_stats` | ワールドごとのエンティティとブロックエンティティの種類別の数、混んでいるチャンク、ラグに関わる設定 | 閲覧 |
| `world_settings` | ワールドごとのゲームルール、難易度、時刻、天気、スポーン地点、ワールドボーダー | 閲覧 |
| `list_plugins` | プラグインの一覧。1 つを指定すると詳細、コマンド、使い方、権限 | 閲覧 |
| `plugin_updates` | 入っているプラグインの新しい版を Modrinth で探す（送るのは jar のハッシュだけ） | 閲覧 |
| `install_plugin` | Modrinth からプラグインを導入・更新（ハッシュを確認、古い jar は退避、再起動で反映） | 危険 |
| `read_logs` | 最近のログ、エラーと警告（スタックトレース付き）、文字での検索 | 閲覧 |
| `search_logs` | 過去数日分のログ（圧縮された `.log.gz` も）を検索 | 閲覧 |
| `list_files`、`read_file` | 設定ファイル（秘密の値は伏せる） | 閲覧 |
| `write_file` | 設定ファイルの書き換え（書く前にバックアップ、壊れた YAML・JSON は拒否） | 変更 |
| `list_backups`、`restore_backup` | 変更を元に戻す | 閲覧 / 変更 |
| `list_players` | オンラインのプレイヤー | 閲覧 |
| `player_info` | プレイヤー 1 人の詳細（オフラインでも）：最終ログイン、プレイ時間、OP、ホワイトリスト、BAN、位置、体力 | 閲覧 |
| `access_lists` | ホワイトリスト、OP、BAN の一覧 | 閲覧 |
| `player_inventory` | オンラインのプレイヤーの持ち物とエンダーチェスト | 閲覧 |
| `message_players`、`give_item`、`teleport_player` | プレイヤーへのメッセージ、アイテムを渡す、テレポート | コマンド |
| `moderate_player` | 警告、キック、BAN（期間つき・無期限）、BAN の解除 | コマンド（警告）/ 危険 |
| `block_history` | CoreProtect があるとき：誰が、いつ、どこで、どのブロックを壊した・置いた・使ったか | 閲覧 |
| `permissions` | LuckPerms があるとき：グループ、グループの権限とメンバー、プレイヤーのグループと権限の有無 | 閲覧 |
| `backup_world`、`list_world_backups` | サーバーを動かしたままワールドを zip に（ワールドごとに新しい 5 個を残す。毎日自動でも取れる。S3 互換ストレージにもコピーできる） | 変更 / 閲覧 |
| `restore_world`、`cancel_world_restore` | ワールド全体、または一部の範囲を、次の起動時にバックアップの状態へ戻す | 危険 / 変更 |
| `world_rule` | 時刻と天気。難易度、ゲームルール、ワールドボーダー | コマンド / 危険 |
| `run_command` | コンソールコマンドと、その結果 | コマンド / 危険 |
| `schedule_command`、`list_scheduled`、`cancel_scheduled` | コマンドを後で・繰り返し実行。前もってプレイヤーに告知できる（再起動など） | コマンド / 危険 |

Velocity では、プロキシそのものを 1 台のサーバーとしてつなぎます（裏のサーバーは、それぞれ Paper 版でつなぎます）。
ファイル・ログ・バックアップのツールは同じで、ほかに次のツールがあります。

| ツール | | レベル |
|---|---|---|
| `proxy_status` | プロキシのバージョン、メモリ、プレイヤー、裏のサーバーそれぞれの応答・バージョン・人数・遅延 | 閲覧 |
| `list_players` | プロキシ上のプレイヤーと、いるサーバー、ping、バージョン | 閲覧 |
| `player_info` | プレイヤー 1 人のサーバー、接続、権限の有無 | 閲覧 |
| `list_plugins` | プロキシのプラグイン。1 つを指定すると詳細と依存関係 | 閲覧 |
| `plugin_updates`、`install_plugin` | プロキシのプラグインの新しい版を Modrinth で探す・導入する | 閲覧 / 危険 |
| `permissions` | プロキシの LuckPerms | 閲覧 |
| `run_command` | プロキシのコンソールコマンド（`glist`、`send` など）と、その結果 | コマンド / 危険 |
| `schedule_command`、`list_scheduled`、`cancel_scheduled` | プロキシのコマンドを後で・繰り返し実行 | コマンド / 危険 |
| `message_players`、`send_players`、`kick_player` | メッセージ、サーバー間でプレイヤーを移す、キック | コマンド / 危険 |

Fabric と NeoForge（Minecraft 1.21.1、1.21.11、26.1.2、26.2、26.3）でも、Mod が Paper と同じツールを提供します。
プラグインの代わりに Mod を扱います（`list_mods`、`mod_updates`、`install_mod`）。CoreProtect がないサーバー（Mod 版を含む）では、
`block_history` は CraftMCP 自身のブロックログを読みます。[Fabric・NeoForge サーバー](https://craftmcp.aki.sh/docs/fabric)を参照してください。

## 安全のしくみ

- **モード**: 見るだけ・確認あり（標準）・自動・フルアクセス。ダッシュボードでサーバーごとに選べますが、上限はサーバー側の
  `max-mode`（標準はフルアクセス）です。フルアクセスにするときは、もう一度本人確認をして、通知が届きます。
- **承認**: 危険なコマンド（op、stop、ban、fill、execute、権限プラグイン、CoreProtect の巻き戻しなど）とプラグインの導入は、`craftmcp.approve` を持つ人が
  ゲーム内の [承認] を押すか、コンソールかダッシュボードで答えるまで実行しません。返事がなければ実行しません。
  承認待ちは Discord やメールで知らせることもできます。
- **範囲**: ファイルのツールが触れるのは `plugins/`、`config/`、`server.properties` などの設定ファイルだけ。
  サーバーフォルダーの外、リンクの先、jar、ワールド、CraftMCP 自身の設定には触れません。ワールドを変えるのは
  `restore_world` だけ、jar を変えるのは `install_plugin` だけで、どちらも承認が要ります。
- **秘密の値**: パスワード、トークン、キー、Webhook は `<hidden:N>` と表示し、書き戻すときは元の値を保ちます。
- 変更前の**バックアップ**、**回数制限**、すべての操作の**記録**（`plugins/CraftMCP/audit.log`）。

## 使い方

必要なもの: Paper 1.20.6〜26.x（または Purpur、Folia）か Velocity 3.4 以降（4.x を含む。4.x は Java 25）、Java 21 以降。または Minecraft 1.21.1、1.21.11、26.1.2、26.2、26.3 の Fabric（Fabric API が必要）か NeoForge（26.x は Java 25）。
[craftmcp.aki.sh/download](https://craftmcp.aki.sh/download) か [Releases](https://github.com/AxAce67/CraftMCP/releases)
から `CraftMCP-Paper-*.jar`（Velocity は `CraftMCP-Velocity-*.jar`）をダウンロードし、`plugins/` に入れます。
`./gradlew build` で作ることもできます（`plugin/*/build/libs/` にできます）。Velocity の設定は
`plugins/craftmcp/config.yml` です。Velocity のプレイヤーに承認させるには、権限プラグイン（LuckPerms など）で
`craftmcp.approve` を与えます（コンソールはいつでも答えられます）。Fabric と NeoForge では、Minecraft のバージョンに合う jar
（Fabric API と一緒に `CraftMCP-Fabric-<バージョン>+<Minecraft>.jar`、または `CraftMCP-NeoForge-<バージョン>+<Minecraft>.jar`）を
`mods/` に入れます。設定は `config/craftmcp/config.yml` です。

### 公開版の中継（craftmcp.aki.sh）を使う

1. サーバーで（またはコンソールで）`/craftmcp pair` を実行します。コードとリンクが表示されます。
2. リンクを開き、Discord かメールのコードでサインインして確認します。これでサーバーがアカウントにつながり、
   `/craftmcp status` に表示されます。
3. AI クライアントに `https://craftmcp.aki.sh/mcp` をリモートの MCP サーバーとして追加します。サインイン（OAuth）は
   クライアントが自分で進めます。Claude Code の例: `claude mcp add --transport http craftmcp https://craftmcp.aki.sh/mcp`

[ダッシュボード](https://craftmcp.aki.sh/dashboard)では、つないだサーバーとツール、AI が行った操作、接続中の AI アプリを確認できます。
サーバーの名前の変更や解除、AI アプリの接続解除もここで行えます。サーバーは「本番」「テスト用」のような
プロジェクトにまとめられ、AI アプリごとに使えるプロジェクトを絞れます（許可するときか、ダッシュボードで選びます）。

### 自分で中継を動かす

Node.js 22 以降が必要です。

1. `cd relay && pnpm install && pnpm build` のあと `node relay/dist/main.js`。初回は `craftmcp-relay.json` に
   2つのトークンを作り、どこに何を書くかを表示します。
2. `plugins/CraftMCP/config.yml` の `relay.url`（例: `ws://127.0.0.1:8787/agent`）と `relay.token` を設定し、
   `/craftmcp reload` のあと `/craftmcp status` で接続を確認します。
3. AI クライアントに HTTP の MCP サーバーとして追加します: `http://127.0.0.1:8787/mcp`、ヘッダー
   `Authorization: Bearer <clientToken>`。Claude Code の例:
   `claude mcp add --transport http craftmcp http://127.0.0.1:8787/mcp --header "Authorization: Bearer <clientToken>"`。
   stdio にしか対応していないクライアントは、中継を `--stdio` 付きで起動します。

公開版も同じコードを `--cloud` で起動したものです（PostgreSQL を使います。設定は `relay/Dockerfile` と
`relay/src/cloud/settings.ts` を参照）。

自分で動かす中継では、プラグインの設定の `mode`（`read`、`ask`、`auto`、`full`）で AI のモードを決めます。

## フォルダー構成

| フォルダー | |
|---|---|
| `plugin/common` | Java の共通部分: ツール、ガード（モード・承認・回数制限・記録）、パスと秘密の値の扱い、中継との通信 |
| `plugin/paper` | Paper プラグイン |
| `plugin/velocity` | Velocity プラグイン |
| `relay` | MCP サーバーと中継（TypeScript、公式の MCP SDK）。`relay/src/cloud` が公開版の部分（アカウント、OAuth、ペアリング、ダッシュボードの API） |
| `web` | 公開版のウェブサイトとダッシュボード（React、Vite） |
| `docs` | [通信の形式](docs/protocol.md)と[要件](docs/requirements.ja.md) |
| `e2e`、`scripts` | 実際の Paper サーバー・Velocity と MCP クライアントを使う通しのテスト |

## 開発

```bash
./gradlew build                        # Java のプラグインと単体テスト
cd relay && pnpm test                  # 中継のテスト
cd web && pnpm dev                     # ウェブサイト（API は手元の :8787 の中継へ転送）
scripts/e2e.sh 1.21.11                 # 中継 + 実際の Paper サーバー + MCP クライアント
scripts/velocity-e2e.sh 3.5.1          # 中継 + 実際の Velocity（裏に Paper）+ MCP クライアント
scripts/cloud-test.sh                  # 公開版の中継（Docker の PostgreSQL を使う）
scripts/cloud-e2e.sh 1.21.11           # 公開版の中継 + /craftmcp pair + OAuth（実際の Paper サーバー）
```

## ライセンス

[MIT](LICENSE)
