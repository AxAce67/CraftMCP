# 快速開始

CraftMCP 會將你的 Paper、Purpur、Folia、Velocity、Fabric 或 NeoForge 伺服器連接到 Claude、ChatGPT 等 AI 助理。準備工作大約 5 分鐘就能完成。

> 需要 Paper、Purpur 或 Folia 1.20.6 – 26.x，或 Velocity 3.4 以上，以及 Java 21 以上（Velocity 4.x 需要 Java 25）。

## 1. 安裝外掛 {#install}

從[下載頁面](/download)取得 jar，放進伺服器的 `plugins/` 資料夾，然後重新啟動伺服器。

- Paper、Purpur 和 Folia：`CraftMCP-Paper-<版本>.jar`
- Velocity：`CraftMCP-Velocity-<版本>.jar`（請參閱 [Velocity 網路](/docs/velocity)）
- Fabric 與 NeoForge：與你的 Minecraft 版本（1.21.1 – 26.4.1，NeoForge 最高 26.3）對應的 `CraftMCP-Fabric-<版本>+<minecraft>.jar` 或 `CraftMCP-NeoForge-<版本>+<minecraft>.jar`，放入 `mods/`（請參閱 [Fabric 與 NeoForge 伺服器](/docs/fabric)）

第一次啟動時，CraftMCP 會建立 `plugins/CraftMCP/config.yml`。現在不需要修改任何內容。

## 2. 連接伺服器 {#pair}

在主控台中，或以 OP 身分在遊戲內執行：

```
/craftmcp pair
```

畫面會顯示一組代碼和一個連結。開啟連結並登入（電子郵件驗證碼、通行金鑰、Discord、GitHub 或 Google），然後確認。伺服器就會連接到你的帳號。代碼 10 分鐘內有效。

用 `/craftmcp status` 檢查連線。

> 伺服器會主動向外連到 CraftMCP，因此不需要開放連接埠。

## 3. 加入 AI {#connect}

將這個 URL 以遠端 MCP 伺服器的形式加入 AI 用戶端。第一次使用時，用戶端會開啟瀏覽器，讓你登入並選擇它可以使用的伺服器。

:::clients

其他用戶端：請將上面的 URL 加入為遠端（HTTP）MCP 伺服器。

## 4. 試著提出要求 {#ask}

用平常的語言和 AI 對話，它會自己選擇需要的工具。

- 「伺服器從今天早上開始很卡，查一下原因。」
- 「哪些外掛有更新？幫我更新，今晚 4 點重新啟動。」
- 「昨天是誰破壞了重生點附近的方塊？」（需要 CoreProtect）
- 「把視距設為 8，並給我看變更內容。」
- 「備份世界，然後告訴我它有多大。」

伺服器一開始是「先詢問」模式：AI 可以查看狀況和編輯設定檔（會先備份），指令和危險操作會等待你的核准。可以在控制台變更模式，請參閱[權限與核准](/docs/levels)。
