# 工具

AI 可以使用的工具，以及每個工具需要的等級。工具由 AI 自己選擇，你不需要指定名稱。請參閱[權限與核准](/docs/levels)。

## 狀態與延遲 {#status}

| 工具 | 功能 | 等級 |
|---|---|---|
| `server_status` | 版本、TPS 和 tick 時間、記憶體、世界、外掛 | read |
| `performance` | 最近 100 個 tick 的時間、垃圾回收、CPU、執行緒 | read |
| `profile_server` | 對伺服器執行緒取樣一段時間，依外掛、工作類型和最耗時的方法顯示時間花在哪裡 | read |
| `world_stats` | 每個世界依類型統計的實體和方塊實體、最忙碌的區塊、與延遲相關的設定 | read |
| `world_settings` | 每個世界的遊戲規則、難度、時間、天氣、重生點和世界邊界 | read |

## 日誌 {#logs}

| 工具 | 功能 | 等級 |
|---|---|---|
| `read_logs` | 最近的日誌；附堆疊追蹤的錯誤和警告；文字搜尋 | read |
| `search_logs` | 搜尋最近幾天的日誌，包括封存的 `.log.gz` 檔案 | read |

## 檔案與備份 {#files}

| 工具 | 功能 | 等級 |
|---|---|---|
| `list_files`、`read_file` | 允許的資料夾中的設定檔；機密會被隱藏 | read |
| `write_file` | 寫入設定檔。先備份舊檔；無效的 YAML 或 JSON 會被拒絕 | modify |
| `list_backups`、`restore_backup` | 每次修改前的備份，以及復原修改 | read / modify |

允許哪些檔案在[設定](/docs/config#files)中決定。

## 世界 {#worlds}

| 工具 | 功能 | 等級 |
|---|---|---|
| `backup_world`、`list_world_backups` | 在伺服器運作時將世界打包成 zip。每個世界保留最新的 5 個，也可以每天定時備份（[設定](/docs/config#worlds)） | modify / read |
| `restore_world` | 從備份還原世界，也可以只還原其中一塊區域 | dangerous |
| `cancel_world_restore` | 取消尚未執行的還原 | modify |
| `world_rule` | 變更時間或天氣；也可以變更難度、遊戲規則或世界邊界 | command / dangerous |

正在使用的世界無法替換，因此 `restore_world` 會先排定還原，在伺服器下次啟動、載入世界之前執行。之後 AI 通常會排定一次附公告的重新啟動。指定區域時，只還原涵蓋該區域的區域檔（每個 512 × 512 方塊），世界的其他部分維持不變。還原前的世界保存在 `backups/worlds/replaced`，可以手動復原。

## 玩家 {#players}

| 工具 | 功能 | 等級 |
|---|---|---|
| `list_players` | 線上玩家 | read |
| `player_info` | 單一玩家（線上或離線）：最後上線、遊玩時間、OP、白名單、封鎖、位置、生命值 | read |
| `access_lists` | 白名單、OP 和封鎖清單 | read |
| `player_inventory` | 線上玩家的物品欄和終界箱 | read |
| `message_players` | 向所有人或某位玩家傳送聊天訊息 | command |
| `give_item` | 給線上玩家物品 | command |
| `teleport_player` | 將線上玩家傳送到另一位玩家身邊或指定座標 | command |
| `moderate_player` | 警告、踢出、封鎖（限時或永久）或解除封鎖玩家 | command（警告）/ dangerous |

## 外掛 {#plugins}

| 工具 | 功能 | 等級 |
|---|---|---|
| `list_plugins` | 已安裝的外掛；單一外掛的詳細資訊、指令和權限 | read |
| `plugin_updates` | 已安裝外掛在 [CraftShelf](https://shelf.aki.sh) 和 Modrinth 上的新版本。只向 Modrinth 傳送 jar 的雜湊值 | read |
| `install_plugin` | 從 CraftShelf 或 Modrinth 安裝或更新外掛。下載會用雜湊值驗證，舊 jar 會移到 `plugins/CraftMCP/old-jars`，下次重新啟動後生效 | dangerous |
| `update_craftmcp` | 從 GitHub 發布更新 CraftMCP 本身（Paper、Velocity、Fabric、NeoForge）。jar 會與發布的 SHA-256 核對，舊 jar 移到 `old-jars`，下次重新啟動時生效。加上 `check` 時只回答是否有新版本 | dangerous（`check` 時為 read） |

## 指令 {#commands}

| 工具 | 功能 | 等級 |
|---|---|---|
| `run_command` | 主控台指令及其輸出 | command / dangerous |
| `schedule_command` | 稍後或每隔幾分鐘執行指令，並事先提醒玩家（例如 10 分鐘後重新啟動） | command / dangerous |
| `list_scheduled`、`cancel_scheduled` | 已排程的指令及取消 | read / command |

在[危險指令清單](/docs/config#commands)中的指令屬於 dangerous。排程會存到檔案，重新啟動後仍然保留；伺服器關閉期間已過時間的一次性排程會被取消。最多可排程 20 個，重複間隔至少 5 分鐘。

## 搭配其他外掛 {#integrations}

只有安裝了相應外掛時才會出現。

| 工具 | 需要 | 功能 | 等級 |
|---|---|---|---|
| `block_history` | CoreProtect | 誰在何時何地破壞、放置或使用了哪些方塊 | read |
| `permissions` | LuckPerms | 群組和晉升路線、群組的權限和成員、玩家所屬的群組、玩家是否擁有某權限 | read |

沒有 CoreProtect 時，`block_history` 會讀取 CraftMCP 自己的[方塊日誌](/docs/config#block-log)，因此所有伺服器都能使用，包括 Fabric 與 NeoForge。

AI 也可以透過指令（`run_command`）和設定檔（`read_file`、`write_file`）操作任何外掛。

## Fabric 與 NeoForge {#mods}

與 Paper 相同的工具，只是以模組取代外掛：`list_mods`、`mod_updates` 與 `install_mod`（來自 CraftShelf 或 Modrinth）。請參閱 [Fabric 與 NeoForge 伺服器](/docs/fabric)。

## Velocity {#velocity}

代理擁有相同的日誌、檔案和備份工具，另外還有：

| 工具 | 功能 | 等級 |
|---|---|---|
| `proxy_status` | 代理的版本、記憶體、玩家；每台後端伺服器是否回應、版本、玩家和延遲 | read |
| `list_players` | 代理上的玩家及其所在伺服器、Ping 和版本 | read |
| `player_info` | 單一玩家：所在伺服器、連線狀況、是否擁有某權限 | read |
| `list_plugins` | 代理的外掛及其相依性 | read |
| `plugin_updates`、`install_plugin` | 代理外掛在 CraftShelf 和 Modrinth 上的更新及安裝 | read / dangerous |
| `permissions` | 代理上有 LuckPerms 時 | read |
| `run_command`、`schedule_command` | `glist`、`send` 等代理指令 | command / dangerous |
| `message_players` | 向所有人、某個後端伺服器上的玩家或某位玩家傳送聊天訊息 | command |
| `send_players` | 將某位玩家或某個後端伺服器上的所有人移到另一台伺服器 | command / dangerous |
| `kick_player` | 將玩家從代理中斷連線 | dangerous |
| `performance` | 代理的記憶體、垃圾回收、CPU 負載、執行緒與運作時間 | read |
| `profile_server` | 取樣代理的網路與事件執行緒，顯示每個外掛佔用的時間 | read |
