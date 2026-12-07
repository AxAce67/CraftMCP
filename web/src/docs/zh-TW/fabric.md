# Fabric 伺服器

CraftMCP 也提供 Fabric 伺服器端 Mod。連接方式與 Paper 外掛相同，安全機制也一樣：等級、核准、操作紀錄以及每次變更前的備份。

## 安裝 {#install}

1. 需要 Minecraft 26.3 的 Fabric 伺服器、[Fabric API](https://modrinth.com/mod/fabric-api) 和 Java 25。
2. 將 `CraftMCP-Fabric-<版本>.jar` 和 Fabric API 放入 `mods/`，然後重新啟動伺服器。
3. 在主控台或遊戲內執行 `/craftmcp pair`，開啟顯示的連結。

設定檔是 `config/craftmcp/config.yml`。設定與 Paper 相同（[設定](/docs/config)）；AI 預設可以使用的檔案是 `config/` 和 `server.properties`。

## 指令與核准 {#commands}

`/craftmcp`（或 `/cmcp`）供 4 級管理員使用：`status`、`pair`、`backup`、`reload`。3 級以上的管理員可以在遊戲內用按鈕，或用 `/craftmcp approve <id>`、`/craftmcp deny <id>` 回答核准請求。主控台隨時都可以回答。

## AI 能做什麼 {#tools}

- `server_status`、`performance`、`list_players`、`list_mods`、`access_lists`
- `run_command` 和 `schedule_command`，危險指令與 Paper 相同
- `message_players`、`give_item`、`teleport_player`、`moderate_player`、`world_rule`
- 世界備份：`backup_world`、`list_world_backups`、`restore_world`、`cancel_world_restore`，以及複製到相容 S3 的儲存空間
- 記錄檔、設定檔及其備份，安裝 LuckPerms 時還有 `permissions`

## 與 Paper 的不同 {#differences}

- Fabric 的世界是一個包含所有維度的資料夾，所以備份的是整個世界，也只能還原整個世界（不能只還原某個區域）。
- 封禁是永久的；在 Fabric 上 `moderate_player` 不能設定期限。
- 沒有外掛相關的工具（`list_plugins`、`install_plugin`），也暫時沒有 `world_stats`、`profile_server`、`player_info`、`player_inventory` 和 `block_history`。
- 遊戲內操作透過原版指令執行，所以結果就是這些指令的回覆。
