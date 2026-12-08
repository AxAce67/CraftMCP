# 權限與核准

AI 能在每台伺服器上做什麼，由你決定。AI 自己無法變更。

## 四種模式 {#modes}

在[控制台](/docs/dashboard)的伺服器頁面上，為每台伺服器選擇模式。會立即生效。

| 模式 | 檢視 | 修改設定檔 | 主控台指令 | 危險操作 |
|---|---|---|---|---|
| 僅檢視（`read`） | ✓ | — | — | — |
| 先詢問（`ask`） | ✓ | ✓ | 核准 | 核准 |
| 自動（`auto`） | ✓ | ✓ | ✓ | 核准 |
| 完全存取（`full`） | ✓ | ✓ | ✓ | ✓ |

伺服器一開始是「先詢問」。

### 可選的最高模式 {#max-mode}

控制台最多只能選到 `plugins/CraftMCP/config.yml` 中的 `max-mode`，預設是 `full`，四種模式都可以選。選擇完全存取時會跳出確認視窗，並要求用密碼金鑰或電子郵件驗證碼再次確認身分；開啟後會寄送通知到你的帳號電子郵件。確認身分後的 5 分鐘內只需確認即可連續變更，連續的變更會合併成一封通知。只靠被盜的工作階段無法開啟，也不會在你不知情的情況下被變更。如果不想在控制台選擇完全存取，請把 `max-mode` 設為 `auto`。

```yaml title="plugins/CraftMCP/config.yml"
mode: ask        # 在控制台選擇之前使用的模式
max-mode: auto   # 不允許在控制台選擇完全存取
```

然後執行 `/craftmcp reload`。0.4.0 之前的設定仍可使用：`allowed-levels: [read]` 對應「僅檢視」，`[read, modify]` 對應「先詢問」，包含 `command` 的對應「自動」。

## 操作的等級 {#levels}

| 等級 | AI 可以做的事 |
|---|---|
| `read` | 檢視狀態、記錄、玩家、外掛和設定檔 |
| `modify` | 修改設定檔（會先備份）、從備份還原、備份世界 |
| `command` | 執行和預約主控台指令 |
| `dangerous` | `op`、`stop`、`ban` 等指令，安裝外掛，回復世界，以及修改決定權限和存取的設定檔 |

## 哪些指令是危險的 {#dangerous}

清單在設定的 `commands.dangerous` 中。預設包含難以復原、或會改變權限的指令：`op`、`deop`、`stop`、`restart`、`ban`、`kick`、`whitelist`、`fill`、`execute`、`gamerule`、權限外掛（`lp`、`luckperms`）、WorldEdit、Multiverse、CoreProtect 的回溯等。完整清單請參閱[設定](/docs/config#commands)。

`minecraft:op` 這類帶命名空間的形式也算。像 `co rollback` 這樣由兩個字組成的項目，只有在該指令的第一個參數相同時才符合，所以 `co lookup` 不受影響。

## 需要核准的檔案 {#sensitive-files}

決定誰能做什麼、以及如何進入伺服器的檔案，即使是設定檔也按危險操作處理：除完全存取外，每次都等待核准。包括 `server.properties`、`permissions.yml`、`commands.yml`、`bukkit.yml`、`ops.json`、`whitelist.json`、`velocity.toml`，以及 LuckPerms、Essentials、GroupManager、Geyser、Floodgate 等外掛的資料夾。從備份還原這些檔案也一樣。

危險指令中的 `op`、`deop`、`stop`、`execute`、`function`、`sudo`、`lp`、`lpv` 等，即使不在設定的清單中，也一定會等待核准。

## 如何核准 {#approve}

當 AI 要做目前模式下需要核准的操作時，它會先等待。擁有 `craftmcp.approve` 權限的人（預設是 OP）會在遊戲中看到：

```
[CraftMCP] Claude wants to run /op Steve (#3, 90 s left)
[Approve] [Deny]
```

可以在三個地方回答：

- **遊戲內**：點擊 [Approve] 或 [Deny]。
- **主控台**：`/craftmcp approve 3` 或 `/craftmcp deny 3`。
- **控制台**：在「待核准」中。修改設定檔時，還會顯示變化的行（差異），密碼等仍保持隱藏。

如果在 `approval.timeout-seconds`（預設 90 秒）內沒有回答，就不會執行。你也可以透過 Discord 或電子郵件接收待核准的通知，請參閱[通知](/docs/notifications)。

## AI 永遠不能做的事 {#never}

- 開啟允許的資料夾以外的檔案，或透過連結跳到外面。
- 用檔案工具讀寫 jar、世界或 CraftMCP 自己的設定。只有 `backup_world` 會讀取世界，jar 只會透過經過核准的 `install_plugin` 改變。
- 看到機密：設定檔中的密碼、權杖、金鑰和 Webhook 會顯示為 `<hidden:N>`，寫入時也會保持原樣。

每次呼叫都會記錄在 `plugins/CraftMCP/audit.log` 以及[控制台](/docs/dashboard)的操作紀錄中。
