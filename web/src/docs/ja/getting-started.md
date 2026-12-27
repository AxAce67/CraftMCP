# はじめ方

CraftMCP は、Paper・Purpur・Folia・Velocity・Fabric・NeoForge のサーバーを Claude や ChatGPT などの AI アシスタントにつなぎます。準備は 5 分ほどで終わります。

> Paper・Purpur・Folia の 1.20.6〜26.x、または Velocity 3.4 以降と、Java 21 以降が必要です（Velocity 4.x は Java 25）。

## 1. プラグインを入れる {#install}

[ダウンロードページ](/download)から jar を入手し、サーバーの `plugins/` フォルダーに入れて再起動します。

- Paper・Purpur・Folia: `CraftMCP-Paper-<バージョン>.jar`
- Velocity: `CraftMCP-Velocity-<バージョン>.jar`（[Velocity のネットワーク](/docs/velocity)を参照）
- Fabric・NeoForge: Minecraft のバージョン（1.21.1〜26.4.1、NeoForge は 26.3 まで）に合う `CraftMCP-Fabric-<バージョン>+<Minecraft>.jar` か `CraftMCP-NeoForge-<バージョン>+<Minecraft>.jar` を `mods/` へ（[Fabric・NeoForge サーバー](/docs/fabric)を参照）

初回の起動で `plugins/CraftMCP/config.yml` ができます。この時点では何も変えなくてかまいません。

## 2. サーバーをつなぐ {#pair}

コンソールか、ゲーム内で OP として次を実行します。

```
/craftmcp pair
```

コードとリンクが表示されます。リンクを開いてサインインし（メールのコード、パスキー、Discord、GitHub、Google のどれか）、確認します。これでサーバーがあなたのアカウントにつながります。コードは 10 分間有効です。

`/craftmcp status` で接続を確かめられます。

> サーバーから CraftMCP へ外向きにつなぐので、ポートを開ける必要はありません。

## 3. AI に追加する {#connect}

この URL を、AI クライアントにリモートの MCP サーバーとして追加します。初回はクライアントがブラウザを開くので、サインインして、使ってよいサーバーを選びます。

:::clients

そのほかのクライアント: 上の URL を、リモート（HTTP）の MCP サーバーとして追加してください。

## 4. 頼んでみる {#ask}

普段の言葉で AI に話しかけます。必要なツールは AI が選びます。

- 「今朝からサーバーが重い。原因を調べて」
- 「更新があるプラグインは？ 更新して、今夜 4 時に再起動して」
- 「昨日スポーンの近くのブロックを壊したのは誰？」（CoreProtect があるとき）
- 「描画距離を 8 にして、変更を見せて」
- 「ワールドをバックアップして、大きさを教えて」

最初は「確認あり」モードです。AI は様子を見て、設定ファイルを編集（先にバックアップします）でき、コマンドや危険な操作はあなたの承認を待ちます。モードはダッシュボードで変えられます。[権限と承認](/docs/levels)を見てください。
