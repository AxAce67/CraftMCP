## 0.5.2

### 修正

- 在 Paper 和 Velocity 的 jar 檔中加入了 bStats 授權條款

## 0.5.1

### 修正

- 還原資料夾名稱相近的兩個世界時，保留的原始世界副本可能會互相覆寫
- 還原中斷後重新啟動伺服器時，可能會重複執行已完成的還原作業，或是少了一個世界
- 重複使用核准編號時，舊請求到期可能會取消新請求

## 0.5.0

### 新增

- Fabric 支援 Minecraft 1.21.1 到 26.4.1 的所有版本，NeoForge 支援 1.21.1 到 26.3 的所有版本。新增的是 1.21.2 到 1.21.10、26.1 和 26.1.1，以及 Fabric 的 26.4 和 26.4.1

## 0.4.9

### 修正

- 世界備份可能包含伺服器仍在寫入的檔案，還原後該檔案無法讀取

## 0.4.8

### 新增

- `plugin_updates` 與 `install_plugin` 也能從 CraftShelf（shelf.aki.sh）尋找並安裝外掛。Fabric 與 NeoForge 上為 `mod_updates` 與 `install_mod`

### 變更

- CraftShelf 與 Modrinth 上都有的內容會從 CraftShelf 取得

### 修正

- `config.yml` 有錯誤時執行 `/craftmcp reload` 會中斷連線
- 在 Paper 上，`config.yml` 有錯誤時執行 `/craftmcp pair` 會覆寫該檔案
- 在 Fabric 與 NeoForge 上，`config.yml` 有錯誤時伺服器可能無法啟動

## 0.4.7

### 變更

- 聊天介面有了新樣式：以符號顯示操作是否成功，`/craftmcp status` 和說明更易讀，指令可以點擊
- Velocity 上的說明不再列出只有伺服器才有的 `backup`

## 0.4.6

### 變更

- 修改 `spigot.yml` 和 `config/paper-global.yml` 現在需要核准
- 核准請求會顯示 AI 請求的全部內容，檔案和插件名稱一定是真實的。時間長度不明確的封禁會被拒絕
- 新伺服器在執行 `worldborder set`、`fillbiome`、`place`、`damage` 等指令前也會請求核准。現有伺服器請將它們加入 `config.yml` 的 `commands.dangerous`
- `max-mode` 的值無法辨識時，現在與 `mode` 相同，而不是 `full`

### 修正

- AI 可以從伺服器記錄中讀取編號，自行核准自己的請求。如果你使用「自動」模式，請更新
- 使用 `return run`、`commands.yml` 中的別名或指令的其他名稱，可以繞過請求核准的檢查。點擊後會執行指令的聊天訊息和指令方塊現在也會請求核准
- 連線無聲中斷時，插件沒有察覺。現在會在約兩分鐘內重新連線。使用相同權杖的兩台伺服器（複製的資料夾）不再不斷互相中斷
- `read_logs` 無法讀取含有損壞字元的記錄，搜尋時還會顯示無關的錯誤
- 部分 AI 應用程式顯示為「unknown client」

## 0.4.5

### 新增

- Paper 版和 Velocity 版會向 bStats 傳送匿名使用統計。可在 `plugins/bStats/config.yml`（Velocity 為 `config.txt`）中關閉

### 修正

- 主控台指令的某些寫法可以繞過請求核准或拒絕指令的檢查。排程的指令也會接受同樣的檢查，且在「僅檢視」模式下不會執行
- 設定檔中的部分密碼、權杖和 webhook 位址沒有對 AI 隱藏
- 世界備份遇到無法讀取的檔案時會告知；清理舊備份時只刪除由 CraftMCP 建立的備份
- 按區域還原中途失敗時，世界會回復到之前的狀態。儲存在獨立檔案中的大型區塊也會還原
- 一個異常的連線就可能讓中繼對所有人停止服務。如果你自行架設中繼，請更新

## 0.4.4

在此版本之前於 26.1 或更新版本上建立的備份只包含主世界。更新後請重新建立備份。

### 修正

- 在 Paper 26.1 及更新版本上，世界備份只包含主世界的地形。從 26.1 起，地獄、終界、`level.dat` 和玩家資料都位於世界資料夾內，而它們被遺漏了，因此還原後無法復原。現在會將整個世界資料夾作為一個整體備份與還原，按區域還原時可以指定所在的維度（例如 `world_nether`）

## 0.4.3

中繼不再執行 0.4.1 和 0.4.2 的 `update_craftmcp`。請手動替換一次這兩個版本的 jar；從 0.4.3 起可以使用更新按鈕。

### 修正

- 在 Paper 和 Velocity 上，`update_craftmcp`（控制台的更新按鈕）在移走舊 jar 後失敗，新 jar 沒有放入，導致伺服器上沒有 CraftMCP。用 `install_plugin` 更新插件時也可能同樣遺失 jar。現在替換 jar 要麼全部完成，要麼在失敗時把舊 jar 放回原處

## 0.4.2

現在可以直接在控制台選擇完全存取。

### 變更

- `max-mode` 預設改為 `full`。選擇完全存取時會跳出確認視窗，並要求用密碼金鑰或電子郵件驗證碼再次確認身分
- 開啟完全存取後，會寄送通知到你的帳號電子郵件，與其他通知設定無關
- 現有伺服器的 `config.yml` 中寫的是 `max-mode: auto`。如需在控制台選擇完全存取，請改為 `full` 並執行 `/craftmcp reload`
- 控制台不需重新整理就會立即顯示伺服器上線或離線、模式變更和待核准請求。「5 秒前」這類時間也會自動更新

## 0.4.1

現在可以從控制台或讓 AI 更新 CraftMCP。

### 新增

- 新工具 `update_craftmcp`：從 GitHub 發布更新 CraftMCP 本身（Paper、Velocity、Fabric、NeoForge）。會選擇適合伺服器的 jar（模組還會看 Minecraft 版本），與發布的 SHA-256 核對，並把舊 jar 移到 `old-jars`。與安裝外掛一樣需要核准，下次重新啟動時生效
- 有新版 CraftMCP 時，控制台的伺服器列表和伺服器頁面會顯示，並可用按鈕更新

## 0.4.0

現在可以在控制台上，為每台伺服器選擇交給 AI 多少。

### 新增

- 四種模式：僅檢視、先詢問、自動、完全存取。預設的「先詢問」讓 AI 自行修改設定檔，主控台指令和危險操作則等待你的核准。「自動」只在危險操作時等待，「完全存取」什麼都不詢問
- 在控制台的伺服器頁面上選擇模式。不需要重新啟動或編輯檔案，立即生效
- 控制台最多只能選到伺服器 `config.yml` 中的 `max-mode`（預設 `auto`）。完全存取需要在伺服器上調高它，因此即使有人盜用你的 CraftMCP 帳號，也無法讓 AI 為所欲為

### 變更

- `allowed-levels` 改為 `mode`。舊設定仍可使用：`[read]` 對應僅檢視，`[read, modify]` 對應先詢問，包含 `command` 的對應自動
- `force-key-authentication = true` 這類設定和表示檔案位置的鍵，不再作為秘密值隱藏。`author` 之類的詞也不再算作秘密
- 控制台更易用了。伺服器頁面分成了分頁（概覽、世界、記錄、功能、設定）。AI 正在做什麼移到了「操作記錄」，那裡、伺服器的「記錄」分頁和伺服器列表的數字不需重新整理即可更新。MCP 伺服器 URL 放在「AI 應用程式」，伺服器列表上只在連線 AI 應用程式之前顯示

## 0.3.2

可以先查看檔案修改的內容再核准。

### 新增

- 當 AI 要修改需要核准的設定檔時，控制台的「待核准」會顯示變化的行（差異），刪除的行為紅色，新增的行為綠色。密碼等機密值與給 AI 看時一樣保持隱藏
- 在遊戲內和主控台中，請求會顯示檔名和變化的行數，例如 `write_file server.properties (+2 -2 lines)`

## 0.3.1

安全修正。請盡快更新。

### 變更

- 修改決定權限和存取的檔案，現在即使允許了 `modify`，也需要 `dangerous` 等級，並且每次都需要管理員核准：`server.properties`、`permissions.yml`、`commands.yml`、`bukkit.yml`、`ops.json`、`whitelist.json`、`velocity.toml`，以及 LuckPerms、Essentials、GroupManager、Geyser、Floodgate 等外掛的資料夾。以前僅憑 `modify` 就能修改，例如讓所有人都能使用 `op`
- `op`、`deop`、`stop`、`execute`、`function`、`schedule`、`sudo`、`lp`、`lpv`、`lpb`、`shutdown`、`end`、`velocity reload` 等，即使舊 `config.yml` 的 `commands.dangerous` 中沒有，也一定需要核准
- 修改檔案的核准請求顯示路徑和大小，而不是整個檔案

### 修正

- 不再能透過指向伺服器資料夾之外的符號連結，寫入尚不存在的資料夾中的檔案

## 0.3.0

所有伺服器上的工具都一樣了。

### 新增

- 支援 NeoForge：與 Fabric 版一樣，是只裝在伺服器端的模組
- Fabric 和 NeoForge 現在支援 Minecraft 1.21.1、1.21.11、26.1.2、26.2 和 26.3，每個版本一個 jar（`CraftMCP-Fabric-0.3.0+1.21.1.jar` 等）。下載頁面會讓你選擇 Minecraft 版本
- 模組擁有與 Paper 相同的工具：`world_stats`、`world_settings`、`profile_server`（每個模組的耗時）、`player_info`、`player_inventory`、`block_history`、附詳細資訊的 `list_mods`、來自 Modrinth 的 `mod_updates` 和 `install_mod`、有期限的封鎖，以及在單一維度中還原區域（`dimension`）
- `block_history` 不需要 CoreProtect 也能使用：CraftMCP 會自己記錄方塊日誌（誰破壞、放置或使用了哪些方塊），預設每天一個檔案，保留 30 天（`config.yml` 中的 `block-log`）。裝有 CoreProtect 時，仍像以前一樣使用 CoreProtect
- Velocity：新增 `performance`（代理的記憶體、垃圾回收、CPU、執行緒）和 `profile_server`（代理的網路與事件執行緒上每個插件的耗時）
- `/download/fabric/<minecraft>` 和 `/download/neoforge/<minecraft>` 會連到該 Minecraft 版本的最新 jar

## 0.2.0

世界與遊戲。

### 新增

- `restore_world`：從備份還原世界，也可以只還原其中一個區域（以整個區域檔案為單位）。還原在伺服器運作時排定，在下次啟動、世界載入之前執行；原本的世界保留在 `backups/worlds/replaced`。需要核准。`cancel_world_restore` 可取消已排定的還原
- 每日世界備份：`config.yml` 中的 `world-backups.daily-at`（例如 `"04:00"`），以及 `world-backups.keep` 和 `world-backups.worlds`。`/craftmcp backup [world]` 立即備份
- 新的遊戲工具：`message_players`、`give_item`、`teleport_player`、`moderate_player`（警告、踢出、限時或永久封鎖、解除封鎖）和 `world_rule`（時間、天氣、難度、遊戲規則、世界邊界）。踢出、封鎖、難度、遊戲規則和邊界需要核准
- `/craftmcp status` 會顯示已排定的世界還原
- Velocity：`message_players`（所有人、某個後端伺服器或某位玩家）、`send_players`（一位玩家，或某伺服器上的所有人，需要核准）和 `kick_player`
- 支援 Fabric：適用於 Minecraft 26.3 的伺服器端模組（需要 Fabric API 和 Java 25）。支援狀態、效能、玩家、模組、存取清單、主控台與排程指令、遊戲內操作、世界備份與還原（整個世界）、S3 副本、檔案和日誌，等級、核准和稽核日誌也相同。`/craftmcp` 可在遊戲內和主控台使用
- 支援 Folia：Paper 插件也能在 Folia 上執行。對玩家的操作在該玩家所在的區域執行，`performance` 顯示每個區域的 TPS，`profile_server` 取樣區域執行緒。Folia 無法依要求儲存世界，因此那裡的世界備份包含最後一次自動儲存的內容
- 世界備份還可以複製到相容 S3 的儲存空間（AWS S3、Cloudflare R2、Backblaze B2、Wasabi、MinIO 等），並另外設定保留數量；只存在於儲存空間中的備份也能被 `restore_world` 列出和取回
- 儀表板：即時查看 AI 正在執行的工具呼叫（總覽和每台伺服器），以及每台伺服器頁面上的世界備份：立即備份、還原世界（可在頁面上或遊戲內核准）、取消已排定的還原

### 變更

- 排程指令會被儲存，重新啟動後依然存在。伺服器關閉期間已過時的一次性指令會被捨棄；重複指令則順延到下一次
- 即使修改設定中的禁止清單，AI 也永遠無法讀取 `plugins/CraftMCP/`
- `world_rule`、`moderate_player` 和 `send_players` 的基本等級改為 command，因此允許 command 但不允許 dangerous 的伺服器仍可使用其中無害的部分

### 修正

- 在 Velocity 上，`list_players` 無法依伺服器篩選，因為中繼使用 `server` 參數來選擇 Minecraft 伺服器。該篩選參數現在叫 `backend`

## 0.1.0

第一個版本。

### 新增

- 將伺服器連接到 CraftMCP 的 Paper、Purpur（1.20.6 – 26.x）和 Velocity（3.4+）插件，不需要開放連接埠
- 供 AI 使用的工具：伺服器狀態和日誌、排查延遲的堆疊分析器、玩家及其物品欄、世界設定、設定檔（每次修改前都會備份）、主控台指令，以及附倒數的排程指令
- 插件：在 Modrinth 上尋找更新並在核准後安裝
- 搭配 CoreProtect：誰改動了方塊。搭配 LuckPerms：群組和權限
- 以 zip 檔備份世界
- 四個等級（read、modify、command、dangerous），在 `plugins/CraftMCP/config.yml` 中設定。危險指令需要在遊戲內、主控台或儀表板上核准
