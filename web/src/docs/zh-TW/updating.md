# 更新

## 更新外掛 {#update}

1. 從[下載頁面](/download)取得最新的 jar。更新紀錄也在同一頁。
2. 停止伺服器。
3. 刪除 `plugins/` 中舊的 `CraftMCP-Paper-*.jar`，放入新的。
4. 啟動伺服器，用 `/craftmcp status` 確認。

設定、連接狀態和備份都會保留，不需要重新連接。

> 還有一個永遠指向最新 jar 的固定連結，適合在腳本中使用：`{{origin}}/download/paper`（或 `/download/velocity`）。

## 新的設定項目 {#settings}

CraftMCP 不會改寫你的 `config.yml`。新版本增加設定項目時，在你自己加入之前會使用預設值。新增的項目會寫在更新紀錄中。

## 得知更新 {#check}

[下載頁面](/download)的更新紀錄和 [GitHub 上的版本](https://github.com/AxAce67/CraftMCP/releases)列出了所有版本。想收到新版本通知，可以在 GitHub 儲存庫上 Watch（Watch → Custom → Releases）。
