# 更新

## プラグインを更新する {#update}

1. [ダウンロードページ](/download)から最新の jar を入手します。変更履歴も同じページにあります。
2. サーバーを止めます。
3. `plugins/` の古い `CraftMCP-Paper-*.jar` を消して、新しいものを入れます。
4. サーバーを起動し、`/craftmcp status` で確かめます。

設定、つないだ状態、バックアップはそのまま残るので、つなぎ直す必要はありません。

> 最新の jar を指す固定のリンクもあります。スクリプトから使うときに便利です: `{{origin}}/download/paper`（または `/download/velocity`）

## 新しい設定項目 {#settings}

CraftMCP は `config.yml` を書き換えません。新しいバージョンで項目が増えたときは、自分で書き足すまで初期値が使われます。増えた項目は変更履歴に書きます。

## 更新を知る {#check}

[ダウンロードページ](/download)の変更履歴と、[GitHub のリリース](https://github.com/AxAce67/CraftMCP/releases)にすべてのバージョンがあります。新しいバージョンを知らせてほしいときは、GitHub のリポジトリを Watch してください（Watch → Custom → Releases）。
