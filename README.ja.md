<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset=".github/logo-dark.svg">
  <img src=".github/logo.svg" alt="CraftMCP" height="56">
</picture>

AI（Claude、ChatGPT、Gemini、Cursor など）に Minecraft サーバー（Paper / Purpur / Folia / Velocity / Fabric / NeoForge）の構築と管理を安全に任せられる、プラグインと MCP サーバー

[![build](https://img.shields.io/github/actions/workflow/status/AxAce67/CraftMCP/ci.yml?branch=main&label=build)](https://github.com/AxAce67/CraftMCP/actions/workflows/ci.yml) [![release](https://img.shields.io/github/v/release/AxAce67/CraftMCP?include_prereleases&label=release)](https://github.com/AxAce67/CraftMCP/releases) [![license](https://img.shields.io/github/license/AxAce67/CraftMCP)](LICENSE)<br>
![Minecraft](https://img.shields.io/badge/Minecraft-1.20.6%E2%80%9326.3-62B47A) ![server](https://img.shields.io/badge/server-Paper%20%7C%20Purpur%20%7C%20Folia%20%7C%20Velocity%20%7C%20Fabric%20%7C%20NeoForge-1E88E5) ![Java](https://img.shields.io/badge/Java-21%2B-E76F00) ![MCP](https://img.shields.io/badge/MCP-2026--07--28-6E56CF)

[English](README.md) | **日本語**

</div>

ダウンロード: [CraftShelf](https://shelf.aki.sh/p/craftmcp) · [GitHub Releases](https://github.com/AxAce67/CraftMCP/releases) · [craftmcp.aki.sh](https://craftmcp.aki.sh/download)

いつも使っている AI に話しかけて、Minecraft サーバーの管理を頼めます。Claude、ChatGPT、Gemini、Cursor など、[MCP](https://modelcontextprotocol.io) に対応したアプリで使えます。

AI はサーバーの中を調べ、許可した範囲で作業します。コンソールコマンドや危険な操作は、標準ではあなたが承認するまで実行しません。

## できること

たとえば、こんなふうに頼めます。

- 「今朝からサーバーが重い。原因を調べて」
- 「古いプラグインを更新して」
- 「描画距離を 12 に上げて」
- 「昨日の夜、スポーンを壊したのはだれ？」
- 「0, 0 の周りを昨日の状態に戻して」
- 「朝 4 時に再起動して。10 分前にみんなに知らせて」
- 「Alex が /home を使えないのはなぜ？」

新しいプラグインは Modrinth から探します。設定ファイルは変える前のものを残すので、元に戻せます。ワールドのバックアップは、サーバーを動かしたまま取れます。Velocity のプロキシもつなげます。

## はじめかた

1. jar を `plugins/` に入れてサーバーを起動します。Fabric と NeoForge では、Minecraft のバージョンに合う jar を `mods/` に入れます（Fabric では Fabric API も入れます）。
2. `/craftmcp pair` と打ち、出てきたリンクを開きます。Discord か、メールで届くコードでサインインします。
3. AI アプリに、リモートの MCP サーバーとして `https://craftmcp.aki.sh/mcp` を足します。サインインの画面はアプリが開きます。

Claude Code では `claude mcp add --transport http craftmcp https://craftmcp.aki.sh/mcp` と打ちます。サーバーのほうからつなぎに行くので、ポートを開ける必要はありません。

## AI にどこまで任せるか

サーバーごとに、[ダッシュボード](https://craftmcp.aki.sh/dashboard)で 4 つから選びます。

| モード | AI がすること |
|---|---|
| 見るだけ | 調べるだけで、何も変えない |
| 確認あり（標準） | 設定ファイルは変える。コンソールコマンドと危険な操作は、承認を待つ |
| 自動 | コマンドも実行する。危険な操作だけ、承認を待つ |
| フルアクセス | 何でも確認なしで実行する |

危険な操作は、op、stop、ban、fill、プラグインの導入、ワールドの復元などです。承認は、ゲームのチャット、コンソール、ダッシュボードのどれでもできます。90 秒以内に返事がなければ実行しません。

設定ファイルにあるパスワードやトークンは、AI には隠します。AI の操作はすべてサーバーに記録します。

craftmcp.aki.sh が保存するのは、メールアドレス、サーバーの名前とバージョン、どのツールをいつ使ったかです。ファイルの中身、コマンドの結果、AI との会話は保存しません。使った記録は 90 日で消えます。craftmcp.aki.sh はお試し中で、無料です。自分で中継を動かすこともできます。

## コマンドと権限

| コマンド | 内容 |
|---|---|
| `/craftmcp pair` | サーバーをアカウントにつなぐ |
| `/craftmcp status` | つながっているか、今のモード |
| `/craftmcp approve <ID>`、`deny <ID>` | 承認する、断る。チャットのボタンでもできる |
| `/craftmcp backup [ワールド]` | ワールドを今すぐバックアップする |
| `/craftmcp reload` | 設定を読み直す |

標準では OP が使えます。Velocity では、LuckPerms などで `craftmcp.approve` を付けた人が承認できます。

## 設定

Paper では `plugins/CraftMCP/config.yml`、Velocity では `plugins/craftmcp/config.yml`、Fabric と NeoForge では `config/craftmcp/config.yml` にあります。
ファイルの中に英語の説明も付いています。よく変えるものは次のとおりです。

| 項目 | 初期設定 | 内容 |
|---|---|---|
| `language` | `auto` | メッセージの言語。`auto` はプレイヤーのゲームの言語 |
| `mode` | `ask` | AI のモード（`read`、`ask`、`auto`、`full`）。ダッシュボードで選ぶと、そちらを使う |
| `max-mode` | `full` | ダッシュボードで選べる一番上のモード |
| `calls-per-minute` | `60` | 1 分間に AI が操作できる回数 |
| `files.allowed`、`files.denied` | | AI が読み書きできる場所と、できない場所 |
| `commands.dangerous` | | 承認が要るコマンド |
| `approval.timeout-seconds` | `90` | 承認を待つ秒数 |
| `world-backups.keep` | `5` | ワールドごとに残すバックアップの数 |
| `world-backups.daily-at` | 空 | 毎日バックアップを取る時刻。例: `"04:00"` |

## 安全のしくみ

- モード: 見るだけ・確認あり（標準）・自動・フルアクセス。ダッシュボードでサーバーごとに選べますが、上限はサーバー側の
  `max-mode`（標準はフルアクセス）です。フルアクセスにするときは、もう一度本人確認をして、通知が届きます。
- 承認: 危険なコマンド（op、stop、ban、fill、execute、権限プラグイン、CoreProtect の巻き戻しなど）とプラグインの導入は、`craftmcp.approve` を持つ人が
  ゲーム内の [承認] を押すか、コンソールかダッシュボードで答えるまで実行しません。返事がなければ実行しません。
  承認待ちは Discord やメールで知らせることもできます。
- 範囲: ファイルのツールが触れるのは `plugins/`、`config/`、`server.properties` などの設定ファイルだけ。
  サーバーフォルダーの外、リンクの先、jar、ワールド、CraftMCP 自身の設定には触れません。ワールドを変えるのは
  `restore_world` だけ、jar を変えるのは `install_plugin` だけで、どちらも承認が要ります。
- 秘密の値: パスワード、トークン、キー、Webhook は `<hidden:N>` と表示し、書き戻すときは元の値を保ちます。
- 変更前のバックアップ、回数制限、すべての操作の記録（`plugins/CraftMCP/audit.log`）。

## AI が使うツール

| ツール | 内容 | 種類 |
|---|---|---|
| `server_status` | バージョン、TPS と処理時間、メモリ、ワールド、プラグイン | 閲覧 |
| `performance` | 直近 100 tick の処理時間、GC、CPU、スレッド | 閲覧 |
| `profile_server` | ラグの原因を探す。サーバースレッドを計測し、プラグインごと・処理の種類ごとの時間と重いメソッドを出す | 閲覧 |
| `world_stats` | ワールドごとのエンティティとブロックエンティティの種類別の数、混んでいるチャンク、ラグに関わる設定 | 閲覧 |
| `world_settings` | ワールドごとのゲームルール、難易度、時刻、天気、スポーン地点、ワールドボーダー | 閲覧 |
| `list_plugins` | プラグインの一覧。1 つを指定すると詳細、コマンド、使い方、権限 | 閲覧 |
| `plugin_updates` | 入っているプラグインの新しい版を Modrinth で探す（送るのは jar のハッシュだけ） | 閲覧 |
| `install_plugin` | Modrinth からプラグインを導入・更新（ハッシュを確認、古い jar は退避、再起動で反映） | 危険 |
| `update_craftmcp` | CraftMCP 自身を GitHub のリリースから更新する（ハッシュを確認、再起動で反映） | 危険 |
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

| ツール | 内容 | 種類 |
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

## 自分で中継を動かす

```
 AI アプリ ── MCP ──> 中継 ── WebSocket ──> サーバーの CraftMCP
```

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

## 動作環境

| サーバー | バージョン | Java | jar |
|---|---|---|---|
| Paper、Purpur、Folia | 1.20.6〜26.3 | 21 以降 | `CraftMCP-Paper` |
| Velocity | 3.4 以降（4.x も可） | 21 以降（4.x は 25） | `CraftMCP-Velocity` |
| Fabric（Fabric API が必要） | 1.21.1、1.21.11、26.1.2、26.2、26.3 | 21 以降（26.x は 25） | `CraftMCP-Fabric-…+<Minecraft>` |
| NeoForge | 1.21.1、1.21.11、26.1.2、26.2、26.3 | 21 以降（26.x は 25） | `CraftMCP-NeoForge-…+<Minecraft>` |

Paper 版と Velocity 版は、サーバーのバージョンや人数などの統計を、匿名で [bStats](https://bstats.org) に送ります。止めるには `plugins/bStats/config.yml` で `enabled: false` にします（Velocity では `config.txt` で `enabled=false`）。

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
