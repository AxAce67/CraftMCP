# ツール

AI が使えるツールと、それぞれに必要な段階です。ツールは AI が自分で選ぶので、名前を指定する必要はありません。[権限と承認](/docs/levels)も見てください。

## 状態とラグ {#status}

| ツール | できること | 段階 |
|---|---|---|
| `server_status` | バージョン、TPS とティック時間、メモリ、ワールド、プラグイン | read |
| `performance` | 直近 100 ティックの時間、ガベージコレクション、CPU、スレッド | read |
| `profile_server` | サーバーのスレッドをしばらく観察し、時間の使いみちをプラグインごと・処理の種類ごと・重いメソッドごとに示す | read |
| `world_stats` | ワールドごとの種類別エンティティとブロックエンティティ、混んでいるチャンク、ラグに関わる設定 | read |
| `world_settings` | 各ワールドのゲームルール、難易度、時刻、天気、スポーン、ワールドボーダー | read |

## ログ {#logs}

| ツール | できること | 段階 |
|---|---|---|
| `read_logs` | 最近のログ、スタックトレース付きのエラーと警告、文字列での検索 | read |
| `search_logs` | 圧縮された `.log.gz` を含む、ここ数日のログの検索 | read |

## ファイルとバックアップ {#files}

| ツール | できること | 段階 |
|---|---|---|
| `list_files`、`read_file` | 許可したフォルダーの設定ファイル。秘密の値は伏せます | read |
| `write_file` | 設定ファイルを書き込む。古いものは先にバックアップし、壊れた YAML・JSON は受け付けません | modify |
| `list_backups`、`restore_backup` | 変更前に取ったバックアップと、変更の取り消し | read / modify |

どのファイルを許可するかは[設定](/docs/config#files)で決めます。

## ワールド {#worlds}

| ツール | できること | レベル |
|---|---|---|
| `backup_world`、`list_world_backups` | サーバーを動かしたままワールドを zip にする。ワールドごとに新しい 5 個を残し、毎日決まった時刻に取ることもできます（[設定](/docs/config#worlds)） | modify / read |
| `restore_world` | バックアップからワールドを戻す。一部の範囲だけ戻すこともできます | dangerous |
| `cancel_world_restore` | まだ行われていない巻き戻しを取りやめる | modify |
| `world_rule` | 時刻や天気を変える。難易度、ゲームルール、ワールドボーダーも変えられます | command / dangerous |

使っているワールドは入れ替えられないため、`restore_world` は巻き戻しを予約し、次にサーバーが起動したとき、ワールドを読み込む前に戻します。そのあと AI は、たいてい告知つきの再起動を予約します。範囲を指定すると、その範囲を含むリージョンファイル（512 × 512 ブロック単位）だけを戻し、ほかはそのままです。戻す前のワールドは `backups/worlds/replaced` に残るので、手で元に戻すこともできます。

## プレイヤー {#players}

| ツール | できること | 段階 |
|---|---|---|
| `list_players` | オンラインのプレイヤー | read |
| `player_info` | オフラインも含めた 1 人の情報。最終ログイン、プレイ時間、OP、ホワイトリスト、BAN、位置、体力 | read |
| `access_lists` | ホワイトリスト、OP、BAN の一覧 | read |
| `player_inventory` | オンラインのプレイヤーの持ち物とエンダーチェスト | read |
| `message_players` | 全員、または 1 人のプレイヤーにチャットでメッセージを送る | command |
| `give_item` | オンラインのプレイヤーにアイテムを渡す | command |
| `teleport_player` | オンラインのプレイヤーを、別のプレイヤーのところや座標へ移す | command |
| `moderate_player` | プレイヤーへの警告、キック、BAN（期間つき・無期限）、BAN の解除 | command（警告）/ dangerous |

## プラグイン {#plugins}

| ツール | できること | 段階 |
|---|---|---|
| `list_plugins` | 入っているプラグイン。1 つについては詳細、コマンド、権限 | read |
| `plugin_updates` | 入っているプラグインの新しい版を [CraftShelf](https://shelf.aki.sh) と Modrinth で探す。Modrinth に送るのは jar のハッシュだけです | read |
| `install_plugin` | CraftShelf か Modrinth からプラグインを導入・更新する。ダウンロードはハッシュで確かめ、古い jar は `plugins/CraftMCP/old-jars` に移し、次の再起動で読み込まれます | dangerous |
| `update_craftmcp` | CraftMCP 自身を GitHub のリリースから更新する（Paper・Velocity・Fabric・NeoForge）。jar はリリースの SHA-256 と照らし合わせ、古い jar は `old-jars` に移し、次の再起動で読み込まれます。`check` を付けると、新しい版があるかだけを答えます | dangerous（`check` なら read） |

## コマンド {#commands}

| ツール | できること | 段階 |
|---|---|---|
| `run_command` | コンソールコマンドを実行し、出力を返す | command / dangerous |
| `schedule_command` | コマンドをあとで、または数分おきに実行する。先にプレイヤーへ予告します（例: 10 分後に再起動） | command / dangerous |
| `list_scheduled`、`cancel_scheduled` | 予約したコマンドの一覧と取り消し | read / command |

[危険なコマンドの一覧](/docs/config#commands)にあるコマンドは dangerous になります。予約はファイルに保存され、再起動したあとも残ります。サーバーが止まっている間に時刻が過ぎた 1 回きりの予約は取りやめます。予約は最大 20 件で、繰り返しの間隔は 5 分以上です。

## ほかのプラグインと組み合わせる {#integrations}

そのプラグインが入っているときだけ使えます。

| ツール | 必要なもの | できること | 段階 |
|---|---|---|---|
| `block_history` | CoreProtect | 誰が、どこで、いつ、どのブロックを壊した・置いた・使ったか | read |
| `permissions` | LuckPerms | グループとトラック、グループの権限とメンバー、プレイヤーのグループ、プレイヤーが権限を持っているか | read |

CoreProtect がなくても、`block_history` は CraftMCP 自身の[ブロックログ](/docs/config#block-log)を読みます。Fabric や NeoForge を含め、どのサーバーでも使えます。

どのプラグインも、コマンド（`run_command`）と設定ファイル（`read_file`、`write_file`）を通して操作できます。

## Fabric・NeoForge {#mods}

Paper と同じツールが使えます。プラグインの代わりに Mod を扱い、`list_mods`、`mod_updates`、`install_mod`（CraftShelf か Modrinth から）があります。[Fabric・NeoForge サーバー](/docs/fabric)を参照してください。

## Velocity {#velocity}

プロキシにも同じログ・ファイル・バックアップのツールがあり、さらに次を使えます。

| ツール | できること | 段階 |
|---|---|---|
| `proxy_status` | プロキシのバージョン、メモリ、プレイヤーと、裏のサーバーごとの応答の有無、バージョン、プレイヤー、遅延 | read |
| `list_players` | プロキシのプレイヤーと、その接続先、Ping、バージョン | read |
| `player_info` | 1 人の接続先と接続の状態、権限を持っているか | read |
| `list_plugins` | プロキシのプラグインと依存関係 | read |
| `plugin_updates`、`install_plugin` | プロキシのプラグインの CraftShelf と Modrinth 上の更新と導入 | read / dangerous |
| `permissions` | プロキシに LuckPerms があるとき | read |
| `run_command`、`schedule_command` | `glist` や `send` などのプロキシのコマンド | command / dangerous |
| `message_players` | 全員、1 つの裏のサーバーにいる人、または 1 人にチャットでメッセージを送る | command |
| `send_players` | プレイヤー 1 人、または 1 つのサーバーにいる全員を、別のサーバーへ移す | command / dangerous |
| `kick_player` | プレイヤーをプロキシから切断する | dangerous |
| `performance` | プロキシのメモリ、GC、CPU 負荷、スレッド、稼働時間 | read |
| `profile_server` | プロキシのネットワークとイベントのスレッドを調べ、プラグインごとにかかった時間を出す | read |
