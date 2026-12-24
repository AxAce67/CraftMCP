# Fabric 與 NeoForge 伺服器

CraftMCP 也提供 Fabric 與 NeoForge 的伺服器端模組。連線方式、可用工具與安全機制（等級、核准、稽核日誌、每次變更前的備份）都與 Paper 外掛相同。

## 安裝 {#install}

1. 需要 Minecraft 1.21.1、1.21.11、26.1.2、26.2 或 26.3 的 Fabric 伺服器（含 [Fabric API](https://modrinth.com/mod/fabric-api)）或 NeoForge 伺服器。Minecraft 1.21.x 需要 Java 21 以上，26.x 需要 Java 25。
2. 在[下載頁面](/download)選擇載入器與 Minecraft 版本：`CraftMCP-Fabric-<版本>+<minecraft>.jar` 或 `CraftMCP-NeoForge-<版本>+<minecraft>.jar`。放入 `mods/`（Fabric 還需要 Fabric API），然後重新啟動伺服器。
3. 在主控台或遊戲中執行 `/craftmcp pair`，並開啟顯示的連結。

設定檔是 `config/craftmcp/config.yml`。設定項目與 Paper 相同（[設定](/docs/config)）；AI 預設可使用的檔案是 `config/` 與 `server.properties`。

## 指令與核准 {#commands}

`/craftmcp`（或 `/cmcp`）供 4 級管理員使用：`status`、`pair`、`backup`、`reload`。3 級以上的管理員可以在遊戲內用按鈕，或用 `/craftmcp approve <id>`、`/craftmcp deny <id>` 回答核准請求。主控台隨時都可以回答。

## AI 能做什麼 {#tools}

與 Paper 相同的[工具](/docs/tools)，只是以模組取代外掛：

- `list_mods`：所有模組，或某個模組的說明、作者、相依、jar 與設定檔。
- `mod_updates` 與 `install_mod`：在 CraftShelf 和 Modrinth 上尋找適用於此載入器與 Minecraft 版本的新版本並安裝（舊 jar 移到 `config/craftmcp/old-jars`）。
- `profile_server` 顯示每個模組佔用的時間。
- 模組沒有 CoreProtect，因此 `block_history` 讀取 CraftMCP 自己的[方塊日誌](/docs/config#block-log)。

## 與 Paper 的差異 {#differences}

- 一個世界是包含所有維度的一個資料夾，所以備份包含整個世界。不過仍可只還原某個維度中的區域（`dimension`，例如 `the_nether`）。
- 遊戲規則的名稱依 Minecraft 版本而定：1.21.11 之前是 `keepInventory`，從 1.21.11 起是 `keep_inventory`。
- 遊戲內操作透過原版指令執行，因此回覆與這些指令相同。
