# Velocity 網路

在網路中，代理和每台後端伺服器需要分別連接。AI 會把它們視為不同的伺服器。

## 安裝 {#install}

1. 將 `CraftMCP-Velocity-<版本>.jar` 放進代理的 `plugins/` 資料夾並重新啟動代理。
2. 在每台希望 AI 使用的後端伺服器（Paper、Purpur、Folia）放入 `CraftMCP-Paper-<版本>.jar`。
3. 在代理和每台後端伺服器上分別執行 `/craftmcp pair`。

代理的設定是 `plugins/craftmcp/config.yml`（和 Paper 不同，為小寫）。

## AI 在代理上能做什麼 {#tools}

- `proxy_status`：代理的版本、記憶體和玩家，以及每台後端伺服器是否回應、版本、玩家和延遲。
- `list_players`：玩家及其所在伺服器、Ping 和版本。
- `performance`、`profile_server`、`player_info`、`list_plugins`、`plugin_updates`、`install_plugin`、`permissions`（代理上有 LuckPerms 時）。
- 日誌、設定檔（`velocity.toml` 和 `plugins/`）和備份，與 Paper 相同。
- 用 `run_command` 和 `schedule_command` 執行 `glist`、`send` 等代理指令。

完整清單請參閱[工具](/docs/tools#velocity)。

## 代理上的核准 {#approvals}

Velocity 沒有 OP，請用 LuckPerms 等權限外掛授予 `craftmcp.approve`：

```
/lpv user Steve permission set craftmcp.approve true
```

代理主控台隨時都可以回答。代理上的危險指令包括 `shutdown`、`send`、`kick`、`ban`、`server`、`alert` 等。

## 小技巧 {#tips}

- 在每個設定中設定 `server-name`，方便 AI 分辨伺服器（例如 `lobby`、`survival`）。
- 把它們放進同一個[專案](/docs/dashboard#projects)，並限制可以使用的 AI 應用程式。
