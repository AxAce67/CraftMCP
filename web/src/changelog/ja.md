## 0.4.3

- 修正: Paper と Velocity で、`update_craftmcp`（ダッシュボードの更新ボタン）が古い jar を移したあとに失敗し、新しい jar が入らずに CraftMCP がなくなっていました。`install_plugin` でプラグインを更新するときも、同じように jar がなくなることがありました。jar の入れ替えは、途中で失敗したら古い jar を元に戻すようにしました。
- 0.4.1 と 0.4.2 の `update_craftmcp` は、中継が実行しないようにしました。この 2 つは一度だけ手で jar を入れ替えてください。0.4.3 からは更新ボタンが使えます。

## 0.4.2

フルアクセスを、ダッシュボードからそのまま選べるようになりました。

- `max-mode` の標準を `full` にしました。フルアクセスを選ぶと確認画面が出て、パスキーかメールのコードでもう一度本人確認をします。
- フルアクセスにすると、Discord（Webhook を設定していれば）とメールに通知が届きます。ほかの通知の設定に関係なく届きます。
- これまでのサーバーの `config.yml` には `max-mode: auto` と書かれています。ダッシュボードからフルアクセスを選べるようにするには、`full` に変えて `/craftmcp reload` を実行してください。
- ダッシュボードは、サーバーのオンライン・オフライン、モードの変更、承認待ちを、リロードしなくてもすぐに表示します。「○秒前」のような表示も進みます。

## 0.4.1

CraftMCP を、ダッシュボードや AI から更新できるようになりました。

- 新しいツール `update_craftmcp`：CraftMCP 自身を GitHub のリリースから更新します（Paper・Velocity・Fabric・NeoForge）。サーバーに合う jar（MOD は Minecraft のバージョンも）を選び、リリースの SHA-256 と照らし合わせ、古い jar は `old-jars` に移します。プラグインの導入と同じく承認が必要で、次の再起動で反映されます。
- 新しい CraftMCP が出ると、ダッシュボードのサーバー一覧とサーバーのページに表示され、ボタンから更新できます。

## 0.4.0

AI にどこまで任せるかを、ダッシュボードでサーバーごとに選べるようになりました。

- モードは「見るだけ」「確認あり」「自動」「フルアクセス」の 4 つです。標準の「確認あり」では、設定ファイルの書き換えは AI に任せ、コンソールコマンドと危険な操作はあなたの承認を待ちます。「自動」は危険な操作だけ、「フルアクセス」は何も承認を待ちません。
- モードはダッシュボードのサーバーのページで選びます。再起動もファイルの編集も要らず、すぐに反映されます。
- ダッシュボードで選べるのは、サーバーの `config.yml` の `max-mode`（標準は `auto`）までです。フルアクセスはサーバー側でこれを上げたときだけ選べるので、CraftMCP のアカウントを乗っ取られても AI に何でもさせることはできません。
- `allowed-levels` は `mode` に変わりました。前の設定もそのまま使えます。`[read]` は「見るだけ」、`[read, modify]` は「確認あり」、`command` を含むものは「自動」になります。
- `force-key-authentication = true` のような設定や、ファイルの場所を指すキーを、秘密の値として隠さないようにしました。`author` のような語も秘密とみなしません。
- ダッシュボードを見やすくしました。サーバーのページはタブ（概要・ワールド・履歴・機能・設定）に分けました。AI がいま何をしているかは「操作の履歴」に移し、そこやサーバーの「履歴」タブ、サーバー一覧の数字は、リロードしなくても更新されます。MCP サーバーの URL は「AI アプリ」に置き、サーバー一覧には AI アプリをつなぐまでだけ表示します。

## 0.3.2

ファイルの書き換えを、中身を見てから承認できるようになりました。

- 承認が必要な設定ファイルの書き換えでは、ダッシュボードの「承認待ち」に、変わる行（差分）が表示されます。消える行は赤、増える行は緑です。パスワードなどの秘密の値は、AI に見せるときと同じく隠したままです。
- ゲーム内とコンソールでは、ファイル名と変わる行の数が表示されます（例：`write_file server.properties (+2 -2 lines)`）。

## 0.3.1

セキュリティの修正です。早めに更新してください。

- 権限やアクセスを決めるファイルの書き換えは、`modify` を許可していても、`dangerous` の段階と毎回の承認が必要になりました。`server.properties`、`permissions.yml`、`commands.yml`、`bukkit.yml`、`ops.json`、`whitelist.json`、`velocity.toml` と、LuckPerms・Essentials・GroupManager・Geyser・Floodgate などのフォルダーです。これまでは `modify` だけで書き換えられ、たとえば誰でも `op` を使えるようにできました。
- `op`、`deop`、`stop`、`execute`、`function`、`schedule`、`sudo`、`lp`、`lpv`、`lpb`、`shutdown`、`end`、`velocity reload` などは、古い `config.yml` の `commands.dangerous` になくても、必ず承認が必要になりました。
- まだないフォルダーの中のファイルを、サーバーのフォルダーの外を指すシンボリックリンク越しに書けないようにしました。
- ファイルの書き換えの承認依頼には、ファイルの中身全体ではなく、パスと大きさを表示します。

## 0.3.0

どのサーバーでも同じツールが使えるようになりました。

- NeoForge に対応しました。Fabric 版と同じく、サーバー側だけに入れる Mod です。
- Fabric 版と NeoForge 版が Minecraft 1.21.1、1.21.11、26.1.2、26.2、26.3 で動くようになりました。jar は版ごとに分かれています（`CraftMCP-Fabric-0.3.0+1.21.1.jar` など）。ダウンロードページで Minecraft の版を選べます。
- Mod 版にも Paper 版と同じツールがそろいました: `world_stats`、`world_settings`、`profile_server`（Mod ごとの時間）、`player_info`、`player_inventory`、`block_history`、詳細付きの `list_mods`、Modrinth からの `mod_updates` と `install_mod`、期限付きの BAN、1 つのディメンションでの範囲の巻き戻し（`dimension`）。
- `block_history` が CoreProtect なしでも使えます。CraftMCP 自身がブロックログ（誰がどのブロックを壊した・置いた・使ったか）を残します。標準では 1 日 1 ファイルで 30 日分です（`config.yml` の `block-log`）。CoreProtect が入っていれば、これまでどおり CoreProtect を使います。
- Velocity: `performance`（プロキシのメモリ、GC、CPU、スレッド）と `profile_server`（プロキシのネットワークとイベントのスレッドで、プラグインごとの時間）を追加しました。
- `/download/fabric/<minecraft>` と `/download/neoforge/<minecraft>` で、その Minecraft の版に合う最新の jar を取れます。

## 0.2.0

ワールドとゲームの操作。

- `restore_world`: バックアップからワールドを戻します。一部の範囲だけ（リージョンファイル単位）も戻せます。サーバーの動作中に予約し、次の起動時、ワールドを読み込む前に戻します。戻す前のワールドは `backups/worlds/replaced` に残ります。承認が必要です。予約は `cancel_world_restore` で取り消せます。
- ワールドの毎日のバックアップ: `config.yml` の `world-backups.daily-at`（例: `"04:00"`）、`world-backups.keep`、`world-backups.worlds`。`/craftmcp backup [world]` ですぐにバックアップします。
- ゲーム内の操作用に新しいツールを追加しました: `message_players`、`give_item`、`teleport_player`、`moderate_player`（警告、キック、期限付きまたは無期限の BAN、BAN 解除）、`world_rule`（時刻、天気、難易度、ゲームルール、ワールドボーダー）。キック、BAN、難易度、ゲームルール、ボーダーには承認が必要です。
- `/craftmcp status` に予約中のワールドの巻き戻しが出ます。
- 予約したコマンドが保存され、再起動後も残ります。サーバーが止まっている間に時刻が過ぎた 1 回限りのコマンドは捨て、繰り返しのコマンドは次の時刻に進めます。
- Velocity: `message_players`（全員、1 つの裏のサーバー、または 1 人）、`send_players`（1 人、またはあるサーバーにいる全員。承認が必要）、`kick_player`。
- Fabric に対応しました。Minecraft 26.3 用のサーバー側 Mod です（Fabric API と Java 25 が必要）。状態、性能、プレイヤー、Mod、各種リスト、コンソールと予約コマンド、ゲーム内の操作、ワールドのバックアップと巻き戻し（ワールド全体）、S3 へのコピー、ファイルとログに対応し、レベル、承認、監査ログも同じです。`/craftmcp` はゲーム内とコンソールで使えます。
- Folia に対応しました。Paper 版のプラグインがそのまま Folia でも動きます。プレイヤーへの操作はそのプレイヤーのリージョンで実行され、`performance` はリージョンごとの TPS を、`profile_server` はリージョンのスレッドを調べます。Folia ではワールドをその場で保存できないため、バックアップには最後の自動保存の内容が入ります。
- ワールドのバックアップを S3 互換のストレージ（AWS S3、Cloudflare R2、Backblaze B2、Wasabi、MinIO など）にもコピーできます。残す数は別に決められ、ストレージにしかないバックアップも `restore_world` で一覧・取得できます。
- AI は、設定の拒否リストを変えても `plugins/CraftMCP/` を読めません。
- ダッシュボード: AI のツール呼び出しを実行中に見られる画面（概要と各サーバー）と、各サーバーのページでのワールドのバックアップ（今すぐバックアップ、ワールドを戻す（その場またはゲーム内で承認）、予約の取り消し）を追加しました。
- `world_rule`、`moderate_player`、`send_players` の基本のレベルを command にしました。command までを許可し dangerous を許可していないサーバーでも、危険のない部分は使えます。
- 修正: Velocity で `list_players` をサーバーで絞り込めませんでした。リレーが `server` 引数を Minecraft サーバーの選択に使うためです。絞り込みの引数は `backend` になりました。

## 0.1.0

最初のリリースです。

- サーバーを CraftMCP につなぐ Paper・Purpur（1.20.6〜26.x）と Velocity（3.4 以降）のプラグイン。ポートを開ける必要はありません。
- AI が使えるツール: サーバーの状態とログ、ラグを調べるスタックプロファイラー、プレイヤーとインベントリ、ワールドの設定、設定ファイル（変更の前に毎回バックアップ）、コンソールコマンド、カウントダウン付きの予約コマンド。
- プラグイン: Modrinth で更新を探し、承認のうえでインストール。
- CoreProtect があれば、誰がブロックを変えたか。LuckPerms があれば、グループと権限。
- ワールドの zip バックアップ。
- 4 つのレベル（read、modify、command、dangerous）を `plugins/CraftMCP/config.yml` で設定。危険なコマンドは、ゲーム内、コンソール、ダッシュボードでの承認を待ちます。
