# うまくいかないとき

## サーバーがつながらない {#connect}

`/craftmcp status` を実行します。未接続なら、直近のエラーも表示されます。

- **トークンがない**: `/craftmcp pair` を実行し、ブラウザで最後まで進めます。
- **トークンが受け付けられない**: ダッシュボードでサーバーを削除したか、トークンが変わっています。つなぎ直してください。
- **リレーに届かない**: サーバーから `craftmcp.aki.sh` の 443 番ポートへ外向きにつなげる必要があります。ホストのファイアウォールを確かめてください。多くのホスティングでは最初から許可されています。

`config.yml` を変えたら `/craftmcp reload` を実行します。

## ペアリングできない {#pair}

- コードは 10 分間有効です。もう一度 `/craftmcp pair` を実行すると新しいコードが出ます。
- 1 つのサーバーで同時に進められるペアリングは 1 つです。先のものが終わるか、期限が切れるのを待ってください。
- 設定の `relay.url` が必要です。最初はホスティング版のリレーが入っています。

## AI からサーバーが見えない {#not-seen}

- [ダッシュボード](/docs/dashboard)で、サーバーがオンラインか確かめます。
- AI アプリが一部の[プロジェクト](/docs/dashboard#projects)に絞られているかもしれません。**AI アプリ** で確かめてください。
- クライアントによっては、起動したときにしかツールの一覧を読みません。クライアントを再起動するか、新しい会話を始めてください。

## AI が「許可されていない」と言う {#not-allowed}

サーバーのモードで許可されていません。ダッシュボードのサーバーのページで、別のモードを選びます。`max-mode` より上のモードは、`plugins/CraftMCP/config.yml` の `max-mode` を上げて `/craftmcp reload` を実行すると選べます。[権限と承認](/docs/levels#modes)を見てください。

ファイルが許可された場所の外だと言われたら、`files.allowed` に追加します（[設定](/docs/config#files)）。jar・ワールド・CraftMCP 自身のフォルダーは、どうしても開けません。

## 承認が表示されない {#approvals}

- 表示されるのは `craftmcp.approve` を持つプレイヤーだけです。OP は最初から持っています。Velocity では権限プラグインで与えてください。
- 権限を持つ人がオンラインにいなければ、コンソールかダッシュボードで答えるか、[通知](/docs/notifications)を設定してください。
- 承認待ちは `approval.timeout-seconds`（90 秒）で期限が切れ、操作は実行されません。

## 変更で何かが壊れた {#undo}

ファイルを変える前には必ずバックアップを取っています。AI に「server.properties への最後の変更を元に戻して」と頼むか、`plugins/CraftMCP/backups/` を見てください。`install_plugin` で置き換えたプラグインは `plugins/CraftMCP/old-jars/` にあります。

## それでも解決しない {#help}

`/craftmcp status` の出力と、サーバーのログの該当する行を添えて、[GitHub で報告](https://github.com/AxAce67/CraftMCP/issues)してください。`relay.token` は含めないでください。
