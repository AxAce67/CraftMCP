いつも使っている AI に話しかけて、Minecraft サーバーの管理を頼めます。Claude、ChatGPT、Gemini、Cursor など、[MCP](https://modelcontextprotocol.io) に対応したアプリで使えます。

AI はサーバーの中を調べ、許可した範囲で作業します。コンソールコマンドや危険な操作は、初期設定ではあなたが承認するまで実行しません。

## できること

### たとえば、こう頼めます

- 「今朝からサーバーが重い。原因を調べて」
- 「古いプラグインを更新して」
- 「描画距離を 12 に上げて」
- 「昨日の夜、スポーンを壊したのは誰？」
- 「0, 0 の周りを昨日の状態に戻して」
- 「朝 4 時に再起動して。10 分前にみんなに知らせて」
- 「Alex が /home を使えないのはなぜ？」

### 作業のしかた

- 設定ファイルは、変える前のものを残すので、元に戻せます
- ワールドのバックアップは、サーバーを動かしたまま取れます
- 新しいプラグインは CraftShelf と Modrinth から探します
- Velocity のプロキシもつなげます

## はじめ方

1. jar を `plugins/` に入れてサーバーを起動します。Fabric と NeoForge では、Minecraft のバージョンに合う jar を `mods/` に入れます（Fabric では Fabric API も入れます）。
2. `/craftmcp pair` と打ち、出てきたリンクを開きます。Discord か、メールで届くコードでサインインします。
3. AI アプリに、リモートの MCP サーバーとして `https://craftmcp.aki.sh/mcp` を追加します。サインインの画面はアプリが開きます。

Claude Code では `claude mcp add --transport http craftmcp https://craftmcp.aki.sh/mcp` と打ちます。サーバー側から接続するので、ポートを開ける必要はありません。

## AI にどこまで任せるか

サーバーごとに、[ダッシュボード](https://craftmcp.aki.sh/dashboard)で 4 つから選びます。

| モード | AI がすること |
|---|---|
| 見るだけ | 調べるだけで、何も変えない |
| 確認あり（初期設定） | 設定ファイルは変える。コンソールコマンドと危険な操作は、承認を待つ |
| 自動 | コマンドも実行する。危険な操作だけ、承認を待つ |
| フルアクセス | 何でも確認なしで実行する |

### 危険な操作を承認する

![ゲーム内で AI の操作を承認](https://shelf.aki.sh/media/68e679a611333104ddd9c75169f102c3defd31736130db69eaded39483bd8fa2)

op、stop、ban、fill、プラグインの導入、ワールドの復元などは、危険な操作として扱います。90 秒以内に返事がなければ実行しません。

承認は、ゲームのチャット、コンソール、ダッシュボードのどれでもできます。

### まとめて確認する

![管理画面の承認待ち](https://shelf.aki.sh/media/b4feeff8833a946a4c3644dac5868729314bd5b429f845ff6c03e4d0394c1f0f)

ダッシュボードには、承認を待っている操作が並びます。設定ファイルは、どこが変わるかを見てから決められます。

### あとから見返す

![AI が行った操作の履歴](https://shelf.aki.sh/media/4743902e932cdd370d79649899238f5e58f625956ec6181e3fd13237a5e311ce)

AI の操作は、すべてサーバーに記録します。設定ファイルにあるパスワードやトークンは、AI には隠します。

## 保存する情報

craftmcp.aki.sh は、AI アプリとサーバーをつなぐ中継サービスです。お試し中で、無料です。

| 保存する | 保存しない |
|---|---|
| メールアドレス | ファイルの中身 |
| サーバーの名前とバージョン | コマンドの結果 |
| どのツールをいつ使ったか（90 日で消えます） | AI との会話 |

自分で中継を動かすこともできます。

## コマンド

| コマンド | 内容 |
|---|---|
| `/craftmcp pair` | サーバーをアカウントにつなぐ |
| `/craftmcp status` | つながっているか、今のモード |
| `/craftmcp approve <ID>`、`deny <ID>` | 承認する、断る。チャットのボタンでもできる |
| `/craftmcp backup [ワールド]` | ワールドを今すぐバックアップする |
| `/craftmcp reload` | 設定を再読み込みする |

初期設定では OP が使えます。Velocity では、LuckPerms などで `craftmcp.approve` を付けた人が承認できます。

## 困ったとき

### サーバーがつながらない

`/craftmcp status` で、つながっているかと直近のエラーを見られます。まだなら `/craftmcp pair` を実行し、出てきたリンクをブラウザで開いて、最後まで進めてください。コードは 10 分で切れますが、もう一度実行すれば新しいコードが出ます。

ファイアウォールで外への通信を止めているときは、`craftmcp.aki.sh` の 443 番ポートへの通信を許可します。

### サーバーのフォルダーをコピーしたら、片方が切れる

コピーしたサーバーは同じ鍵を使うので、同時にはつながりません。どちらか片方で `/craftmcp pair` をやり直してください。

### AI からサーバーが見えない

[ダッシュボード](https://craftmcp.aki.sh/dashboard)で、サーバーがオンラインかを確かめます。オンラインなら、AI アプリで新しい会話を始めるか、アプリを再起動してください。

### AI が「許可されていない」と言う

ダッシュボードで、そのサーバーのモードを変えます。選べないモードは、`config.yml` の `max-mode` を上げて `/craftmcp reload` を実行すると選べます。

### 承認を求めるメッセージが出ない

出るのは、`craftmcp.approve` の権限を持つ人だけです。OP は最初から持っています。90 秒のあいだに返事がないと、その操作は実行されません。

他の問題は [うまくいかないとき](https://craftmcp.aki.sh/docs/troubleshooting) にあります。

## 動作環境

| サーバー | バージョン | Java | jar |
|---|---|---|---|
| Paper、Purpur、Folia | 1.20.6〜26.3 | 21 以降 | `CraftMCP-Paper` |
| Velocity | 3.4 以降（4.x も可） | 21 以降（4.x は 25） | `CraftMCP-Velocity` |
| Fabric（Fabric API が必要） | 1.21.1、1.21.11、26.1.2、26.2、26.3 | 21 以降（26.x は 25） | `CraftMCP-Fabric-…+<Minecraft>` |
| NeoForge | 1.21.1、1.21.11、26.1.2、26.2、26.3 | 21 以降（26.x は 25） | `CraftMCP-NeoForge-…+<Minecraft>` |

Paper 版と Velocity 版は、サーバーのバージョンや人数などの統計を、匿名で [bStats](https://bstats.org) に送ります。止めるには `plugins/bStats/config.yml` で `enabled: false` にします（Velocity では `config.txt` で `enabled=false`）。

使い方の詳しい説明は [craftmcp.aki.sh/docs](https://craftmcp.aki.sh/docs) にあります。おかしなところがあれば、[GitHub](https://github.com/AxAce67/CraftMCP/issues) で教えてください。
