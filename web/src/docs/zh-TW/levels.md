# 權限與核准

AI 能在每台伺服器上做什麼，由你決定。AI 自己無法變更。

## 四個等級 {#levels}

| 等級 | AI 可以做的事 |
|---|---|
| `read` | 查看狀態、日誌、玩家、外掛和設定檔 |
| `modify` | 編輯設定檔（先備份）、從備份還原、備份世界 |
| `command` | 執行和排程主控台指令 |
| `dangerous` | `op`、`stop`、`ban` 等指令以及安裝外掛。一律等待核准 |

在 `plugins/CraftMCP/config.yml` 的 `allowed-levels` 中設定：

```yaml title="plugins/CraftMCP/config.yml"
allowed-levels: [read, modify, command]
```

然後執行 `/craftmcp reload`。預設值是 `[read, modify]`。

> `dangerous` 只有和 `command` 一起時才會生效，因為危險指令也是主控台指令。

## 哪些指令是危險的 {#dangerous}

清單在設定的 `commands.dangerous` 中。預設包含難以復原、或會改變權限的指令：`op`、`deop`、`stop`、`restart`、`ban`、`kick`、`whitelist`、`fill`、`execute`、`gamerule`、權限外掛（`lp`、`luckperms`）、WorldEdit、Multiverse、CoreProtect 的回溯等。完整清單請參閱[設定](/docs/config#commands)。

`minecraft:op` 這類帶命名空間的形式也算。像 `co rollback` 這樣由兩個字組成的項目，只有在該指令的第一個參數相同時才符合，所以 `co lookup` 不受影響。

## 如何核准 {#approve}

當 AI 想執行危險操作時，它會等待。擁有 `craftmcp.approve` 權限的人（預設是 OP）會在遊戲內看到：

```
[CraftMCP] Claude wants to run /op Steve (#3, 90 s left)
[Approve] [Deny]
```

可以在三個地方回答：

- **遊戲內**：點擊 [Approve] 或 [Deny]。
- **主控台**：`/craftmcp approve 3` 或 `/craftmcp deny 3`。
- **控制台**：在「待核准」中。

如果在 `approval.timeout-seconds`（預設 90 秒）內沒有回答，就不會執行。你也可以透過 Discord 或電子郵件接收待核准的通知，請參閱[通知](/docs/notifications)。

## AI 永遠不能做的事 {#never}

- 開啟允許的資料夾以外的檔案，或透過連結跳到外面。
- 用檔案工具讀寫 jar、世界或 CraftMCP 自己的設定。只有 `backup_world` 會讀取世界，jar 只會透過經過核准的 `install_plugin` 改變。
- 看到機密：設定檔中的密碼、權杖、金鑰和 Webhook 會顯示為 `<hidden:N>`，寫入時也會保持原樣。

每次呼叫都會記錄在 `plugins/CraftMCP/audit.log` 以及[控制台](/docs/dashboard)的操作紀錄中。
