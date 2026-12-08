# 指令與權限

## 指令 {#commands}

`/craftmcp`（或 `/cmcp`）可以在主控台和遊戲內使用。

| 指令 | 功能 | 權限 |
|---|---|---|
| `/craftmcp status` | 是否已連線、伺服器名稱、中繼以及 AI 的模式 | `craftmcp.admin` |
| `/craftmcp pair` | 顯示將伺服器連接到帳號的代碼和連結 | `craftmcp.admin` |
| `/craftmcp approve <編號>` | 核准等待中的操作 | `craftmcp.approve` |
| `/craftmcp deny <編號>` | 拒絕等待中的操作 | `craftmcp.approve` |
| `/craftmcp backup [世界]` | 立即備份世界（也可以只備份一個） | `craftmcp.admin` |
| `/craftmcp reload` | 重新讀取 `config.yml` 並重新連線 | `craftmcp.admin` |

單獨輸入 `/craftmcp` 等同於 `/craftmcp status`。

## 權限 {#permissions}

| 權限 | | 預設 |
|---|---|---|
| `craftmcp.admin` | 查看狀態、配對和重新載入。包含 `craftmcp.approve` | OP |
| `craftmcp.approve` | 會被詢問危險操作，並可以回答 | OP |

Velocity 沒有 OP，請用 LuckPerms 等權限外掛授予。主控台隨時都能使用所有指令。

## 檔案 {#files}

| 路徑 | |
|---|---|
| `plugins/CraftMCP/config.yml` | [設定](/docs/config) |
| `plugins/CraftMCP/audit.log` | 所有 AI 呼叫：時間、應用程式、工具、參數、結果 |
| `plugins/CraftMCP/backups/` | 每次修改前的設定檔 |
| `plugins/CraftMCP/old-jars/` | 被 `install_plugin` 取代的外掛 jar |
| `backups/worlds/` | `backup_world` 產生的世界備份 |
