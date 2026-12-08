# 疑難排解

## 伺服器無法連線 {#connect}

執行 `/craftmcp status`。如果顯示未連線，也會顯示最近的錯誤。

- **沒有權杖**：執行 `/craftmcp pair` 並在瀏覽器中完成。
- **權杖被拒絕**：伺服器已在控制台中刪除，或權杖已變更。請重新連接。
- **無法連到中繼**：伺服器需要能向外連到 `craftmcp.aki.sh` 的 443 連接埠。請檢查主機的防火牆。多數主機商預設允許。

修改 `config.yml` 後請執行 `/craftmcp reload`。

## 配對失敗 {#pair}

- 代碼 10 分鐘內有效。再次執行 `/craftmcp pair` 可取得新代碼。
- 一台伺服器同時只能進行一個配對。請等前一個完成或過期。
- 設定中必須有 `relay.url`。預設是託管版中繼。

## AI 看不到我的伺服器 {#not-seen}

- 在[控制台](/docs/dashboard)確認伺服器在線。
- AI 應用程式可能被限制為部分[專案](/docs/dashboard#projects)。請在 **AI 應用程式** 中查看。
- 有些用戶端只在啟動時載入工具清單。請重新啟動用戶端或開始新的對話。

## AI 說不被允許 {#not-allowed}

伺服器的模式不允許這樣做。在控制台的伺服器頁面上選擇另一種模式。高於 `max-mode` 的模式，需要先在 `plugins/CraftMCP/config.yml` 中調高 `max-mode` 並執行 `/craftmcp reload`。參見[權限與核准](/docs/levels#modes)。

如果 AI 說檔案在允許的路徑之外，請將它加入 `files.allowed`（請參閱[設定](/docs/config#files)）。jar、世界和 CraftMCP 自己的資料夾永遠無法開啟。

## 看不到核准請求 {#approvals}

- 只有擁有 `craftmcp.approve` 的玩家才看得到。OP 預設擁有；在 Velocity 上請用權限外掛授予。
- 如果沒有擁有權限的人在線，可以在主控台或控制台回答，或設定[通知](/docs/notifications)。
- 核准請求會在 `approval.timeout-seconds`（90 秒）後過期，操作不會執行。

## 修改後出了問題 {#undo}

每次修改檔案前都會先備份。可以請 AI「復原對 server.properties 的最後一次修改」，或查看 `plugins/CraftMCP/backups/`。被 `install_plugin` 取代的外掛在 `plugins/CraftMCP/old-jars/` 中。

## 仍然無法解決 {#help}

請附上 `/craftmcp status` 的輸出和伺服器日誌中的相關行，[在 GitHub 上回報問題](https://github.com/AxAce67/CraftMCP/issues)。不要包含你的 `relay.token`。
