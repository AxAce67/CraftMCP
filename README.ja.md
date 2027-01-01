<div align="center">

<img src=".github/icon.png" width="96" height="96" alt="">

# CraftMCP

AI に話しかけて、サーバーの構築や管理を任せる（Minecraft プラグイン、Paper / Purpur / Folia / Velocity / Fabric / NeoForge）

[![build](https://img.shields.io/github/actions/workflow/status/AxAce67/CraftMCP/ci.yml?branch=main&label=build)](https://github.com/AxAce67/CraftMCP/actions/workflows/ci.yml) [![release](https://img.shields.io/github/v/release/AxAce67/CraftMCP?include_prereleases&label=release)](https://github.com/AxAce67/CraftMCP/releases) [![license](https://img.shields.io/github/license/AxAce67/CraftMCP)](LICENSE)<br>
![Minecraft](https://img.shields.io/badge/Minecraft-1.20.6%E2%80%9326.3-62B47A) ![server](https://img.shields.io/badge/server-Paper%20%7C%20Purpur%20%7C%20Folia%20%7C%20Velocity%20%7C%20Fabric%20%7C%20NeoForge-1E88E5) ![Java](https://img.shields.io/badge/Java-21%2B-E76F00) ![MCP](https://img.shields.io/badge/MCP-2026--07--28-6E56CF)

[English](README.md) | **日本語**

</div>

ダウンロード: [CraftShelf](https://shelf.aki.sh/p/craftmcp) · [GitHub Releases](https://github.com/AxAce67/CraftMCP/releases) · [craftmcp.aki.sh](https://craftmcp.aki.sh/download)

「Alex が `/home` を使えないのはなぜ？」と、普段使っている AI アプリからサーバーの設定や権限を調べられます。CraftMCP は Minecraft サーバーと [MCP](https://modelcontextprotocol.io) 対応アプリをつなぎます。調査だけを任せるなら「見るだけ」を選んでください。

<img src=".github/images/ja/approve.jpg" width="100%" alt="AI が頼んだコマンドをゲームの中で承認する">

## できること

### まず原因を調べる

- 「`/home` はどのプラグインのコマンド？ 必要な権限も教えて」
- 「使える人と Alex の権限を比べて」
- 「関係するログを見せて。設定を変えるならどこ？」

### 変更を任せる前に

初期設定の「確認あり」でも、設定ファイルの編集は承認なしで進みます。コンソールコマンドや、プラグインの導入、ワールドの復元などは承認が必要です。90 秒以内に承認しなければ実行されません。

新しいプラグインは [CraftShelf](https://shelf.aki.sh) と Modrinth から探します。設定ファイルは変える前のものを残すので、元に戻せます。ワールドのバックアップは、サーバーを動かしたまま取れます。Velocity のプロキシもつなげます。

## はじめ方

1. jar を `plugins/` に入れてサーバーを起動します。Fabric と NeoForge では、Minecraft のバージョンに合う jar を `mods/` に入れます（Fabric では Fabric API も入れます）。
2. `/craftmcp pair` と打ち、出てきたリンクを開きます。Discord か、メールで届くコードでサインインします。
3. AI アプリに、リモートの MCP サーバーとして `https://craftmcp.aki.sh/mcp` を追加します。サインインの画面はアプリが開きます。

Claude Code では `claude mcp add --transport http craftmcp https://craftmcp.aki.sh/mcp` と打ちます。サーバー側から接続するので、ポートを開ける必要はありません。

### 接続後に権限を確認する

ゲームで `/craftmcp status` を実行し、接続先のモードを確認します。調査だけなら、ダッシュボードで「見るだけ」に切り替えてから、AI アプリに「このサーバーで /home を提供しているプラグインを調べて」と頼んでみてください。

初期設定の「確認あり」では設定ファイルの変更に承認は求められません。コマンドの承認依頼が来たら、対象と引数を読んでから、チャットのボタンか `/craftmcp deny <ID>` で断ることもできます。

![夜にするコマンドの実行を断る](docs/images/deny-ja.gif)

### 「朝にして」と頼んだら

「朝にして」という依頼に対し、`time set day` の実行を求める通知が届きます。送信元とコマンドを確かめて承認すると、村に朝が来ます。撮影では AI アプリの代わりに手元の MCP テストクライアント `LocalDemo` を使いました。

チャットの承認ボタンか `/craftmcp approve <id>` で、表示された番号の依頼だけを承認します。心当たりのない依頼は拒否してください。

<details>
<summary>実演を見る　「朝にして」と頼んだら</summary>

![LocalDemo からのコマンドを確認し、承認した後に空が明るくなる](docs/images/allow-ja.gif)

</details>

## AI にどこまで任せるか

サーバーごとに、[ダッシュボード](https://craftmcp.aki.sh/dashboard)で 4 つから選びます。

| モード | AI がすること |
|---|---|
| 見るだけ | 調べるだけで、何も変えない |
| 確認あり（初期設定） | 設定ファイルは変える。コンソールコマンドと危険な操作は、承認を待つ |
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
| `/craftmcp reload` | 設定を再読み込みする |

初期設定では OP が使えます。Velocity では、LuckPerms などで `craftmcp.approve` を付けた人が承認できます。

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

「~」で始まるZIPはワールド名を符号化しています。元の名前はZIPコメントで確認できます。旧形式で「_」を含むZIPは複数のワールドに該当し得るため、自動整理の対象外です。これらのZIPや「~~」で始まる短縮名を復元する際は、中身を確認して復元先を明示してください。

## 安全の仕組み

- **モード**: 任せる範囲を、サーバーごとにダッシュボードで選びます。選べる上限は、サーバー側の `max-mode` で決まります（初期設定は
  フルアクセス）。フルアクセスにするときは、もう一度本人確認をし、メールで知らせます。
- **承認**: 危険な操作は、`craftmcp.approve` の権限を持つ人が承認するまで実行しません。op、stop、ban、fill、execute などのコマンドと、
  プラグインの導入がこれにあたります。承認待ちになったことを、Discord やメールで知らせることもできます。
- **触れるファイル**: AI がファイルとして読み書きできるのは、`plugins/`、`config/`、`server.properties` などの設定ファイルだけです。サーバーの
  フォルダーの外、jar、ワールド、CraftMCP 自身の設定には触れません。ワールドの復元とプラグインの導入には専用のツールを使い、どちらも承認が必要です。
- **パスワードなど**: パスワード、トークン、キー、Webhook は `<hidden:N>` という印に置き換えて AI に見せます。AI がファイルを書き換えても、
  元の値は残ります。
- **記録と控え**: 設定ファイルは、変える前のものを残します。AI の操作はすべて `plugins/CraftMCP/audit.log` に記録し、1 分間の回数にも上限が
  あります。

## AI が使うツール

| ツール | 内容 | 種類 |
|---|---|---|
| `server_status` | バージョン、TPS、処理時間、メモリ、ワールド、プラグインを見る | 閲覧 |
| `performance` | 直近 100 tick の処理時間、GC、CPU、スレッドを見る | 閲覧 |
| `profile_server` | 重い原因を探す。プラグインや処理の種類ごとにかかった時間と、重いメソッドを出す | 閲覧 |
| `world_stats` | ワールドごとに、エンティティの数、混んでいるチャンク、重さに関わる設定を見る | 閲覧 |
| `world_settings` | ワールドごとのゲームルール、難易度、時刻、天気、スポーン地点、ワールドボーダー | 閲覧 |
| `list_plugins` | プラグインの一覧。1 つを指定すると詳細、コマンド、使い方、権限 | 閲覧 |
| `plugin_updates` | 入っているプラグインの新しい版を CraftShelf と Modrinth で探す（送るのは、Modrinth への jar のハッシュだけ） | 閲覧 |
| `install_plugin` | CraftShelf か Modrinth からプラグインを導入、更新する。ファイルが本物か確かめ、古い jar は残す。再起動で反映 | 危険 |
| `update_craftmcp` | CraftMCP を GitHub のリリースから更新する。ファイルが本物か確かめる。再起動で反映 | 危険 |
| `read_logs` | 最近のログ、エラーと警告（スタックトレース付き）、文字での検索 | 閲覧 |
| `search_logs` | 過去数日分のログ（圧縮された `.log.gz` も）を検索 | 閲覧 |
| `list_files`、`read_file` | 設定ファイルを見る。パスワードなどは隠す | 閲覧 |
| `write_file` | 設定ファイルを書き換える。前のものは残し、書式が壊れた YAML と JSON は書き込まない | 変更 |
| `list_backups`、`restore_backup` | 変更を元に戻す | 閲覧 / 変更 |
| `list_players` | オンラインのプレイヤー | 閲覧 |
| `player_info` | プレイヤー 1 人の詳細（オフラインでも）：最終ログイン、プレイ時間、OP、ホワイトリスト、BAN、位置、体力 | 閲覧 |
| `access_lists` | ホワイトリスト、OP、BAN の一覧 | 閲覧 |
| `player_inventory` | オンラインのプレイヤーの持ち物とエンダーチェスト | 閲覧 |
| `message_players`、`give_item`、`teleport_player` | プレイヤーへのメッセージ、アイテムを渡す、テレポート | コマンド |
| `moderate_player` | 警告、キック、BAN（期間つき・無期限）、BAN の解除 | コマンド（警告）/ 危険 |
| `block_history` | 誰が、いつ、どこで、どのブロックを壊したり置いたりしたか（CoreProtect が必要） | 閲覧 |
| `permissions` | グループの権限とメンバー、プレイヤーのグループと権限（LuckPerms が必要） | 閲覧 |
| `backup_world`、`list_world_backups` | サーバーを動かしたまま、ワールドをバックアップする。初期設定ではワールドごとに新しい 5 個を残す。毎日自動で取ることも、S3 互換のストレージにコピーすることもできる | 変更 / 閲覧 |
| `restore_world`、`cancel_world_restore` | ワールド全体、または一部の範囲を、次の起動時にバックアップの状態へ戻す | 危険 / 変更 |
| `world_rule` | 時刻と天気。難易度、ゲームルール、ワールドボーダー | コマンド / 危険 |
| `run_command` | コンソールコマンドと、その結果 | コマンド / 危険 |
| `schedule_command`、`list_scheduled`、`cancel_scheduled` | コマンドを決めた時間に、または繰り返し実行する。再起動などの前に、プレイヤーに知らせることもできる | コマンド / 危険 |

Velocity では、プロキシそのものを 1 台のサーバーとしてつなぎます（裏のサーバーは、それぞれ Paper 版でつなぎます）。
ファイル、ログ、バックアップのツールは同じです。加えて、次のツールがあります。

| ツール | 内容 | 種類 |
|---|---|---|
| `proxy_status` | プロキシのバージョン、メモリ、プレイヤー、裏のサーバーそれぞれの応答、バージョン、人数、遅延 | 閲覧 |
| `list_players` | プロキシ上のプレイヤーと、いるサーバー、ping、バージョン | 閲覧 |
| `player_info` | プレイヤー 1 人のサーバー、接続、権限の有無 | 閲覧 |
| `list_plugins` | プロキシのプラグイン。1 つを指定すると詳細と依存関係 | 閲覧 |
| `plugin_updates`、`install_plugin` | プロキシのプラグインの新しい版を CraftShelf と Modrinth で探す、導入する | 閲覧 / 危険 |
| `permissions` | プロキシの LuckPerms | 閲覧 |
| `run_command` | プロキシのコンソールコマンド（`glist`、`send` など）と、その結果 | コマンド / 危険 |
| `schedule_command`、`list_scheduled`、`cancel_scheduled` | プロキシのコマンドを決めた時間に、または繰り返し実行する | コマンド / 危険 |
| `message_players`、`send_players`、`kick_player` | メッセージ、サーバー間でプレイヤーを移す、キック | コマンド / 危険 |

Fabric（Minecraft 1.21.1〜26.4.1）と NeoForge（1.21.1〜26.3）でも、Mod が Paper と同じツールを提供します。
プラグインの代わりに Mod を扱います（`list_mods`、`mod_updates`、`install_mod`）。CoreProtect がないサーバー（Mod 版を含む）では、
`block_history` は CraftMCP 自身のブロックログを読みます。[Fabric・NeoForge サーバー](https://craftmcp.aki.sh/docs/fabric)を参照してください。

## 自分で中継を動かす

```
 AI アプリ ── MCP ──> 中継 ── WebSocket ──> サーバーの CraftMCP
```

Node.js 22 以降が必要です。

1. `cd relay && pnpm install && pnpm build` のあと `node relay/dist/main.js`。最初に起動したとき、
   `craftmcp-relay.json` に 2 つのトークンを作り、どこに何を書くかを表示します。
2. `plugins/CraftMCP/config.yml` の `relay.url`（例: `ws://127.0.0.1:8787/agent`）と `relay.token` を設定します。
   `/craftmcp reload` と打ってから、`/craftmcp status` でつながったか確かめます。
3. AI アプリに、HTTP の MCP サーバーとして `http://127.0.0.1:8787/mcp` を追加します。ヘッダーには
   `Authorization: Bearer <clientToken>` を付けます。Claude Code では次のように打ちます。
   `claude mcp add --transport http craftmcp http://127.0.0.1:8787/mcp --header "Authorization: Bearer <clientToken>"`。
   stdio にしか対応していないアプリでは、中継を `--stdio` 付きで起動します。

craftmcp.aki.sh も、同じコードを `--cloud` 付きで起動したものです。PostgreSQL を使います。設定は `relay/Dockerfile` と
`relay/src/cloud/settings.ts` にあります。

自分で動かす中継では、プラグインの設定の `mode`（`read`、`ask`、`auto`、`full`）で AI のモードを決めます。

## 動作環境

| サーバー | バージョン | Java | jar |
|---|---|---|---|
| Paper、Purpur、Folia | 1.20.6〜26.3 | 21 以降 | `CraftMCP-Paper` |
| Velocity | 3.4 以降（4.x も可） | 21 以降（4.x は 25） | `CraftMCP-Velocity` |
| Fabric（Fabric API が必要） | 1.21.1〜26.4.1 | 21 以降（26.x は 25） | `CraftMCP-Fabric-…+<Minecraft>` |
| NeoForge | 1.21.1〜26.3 | 21 以降（26.x は 25） | `CraftMCP-NeoForge-…+<Minecraft>` |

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
