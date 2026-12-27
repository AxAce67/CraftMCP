# 快速开始

CraftMCP 将你的 Paper、Purpur、Folia、Velocity、Fabric 或 NeoForge 服务器连接到 Claude、ChatGPT 等 AI 助手。准备工作大约 5 分钟即可完成。

> 需要 Paper、Purpur 或 Folia 1.20.6 – 26.x，或 Velocity 3.4 及以上，以及 Java 21 及以上（Velocity 4.x 需要 Java 25）。

## 1. 安装插件 {#install}

从[下载页面](/download)获取 jar，放入服务器的 `plugins/` 文件夹，然后重启服务器。

- Paper、Purpur 和 Folia：`CraftMCP-Paper-<版本>.jar`
- Velocity：`CraftMCP-Velocity-<版本>.jar`（参见 [Velocity 网络](/docs/velocity)）
- Fabric 与 NeoForge：与你的 Minecraft 版本（1.21.1 – 26.4.1，NeoForge 最高 26.3）对应的 `CraftMCP-Fabric-<版本>+<minecraft>.jar` 或 `CraftMCP-NeoForge-<版本>+<minecraft>.jar`，放入 `mods/`（参见 [Fabric 与 NeoForge 服务器](/docs/fabric)）

首次启动时，CraftMCP 会创建 `plugins/CraftMCP/config.yml`。现在无需修改任何内容。

## 2. 连接服务器 {#pair}

在控制台中，或以 OP 身份在游戏内运行：

```
/craftmcp pair
```

会显示一个代码和一个链接。打开链接并登录（邮件验证码、通行密钥、Discord、GitHub 或 Google），然后确认。服务器就连接到你的账号了。代码 10 分钟内有效。

用 `/craftmcp status` 检查连接。

> 服务器主动向外连接 CraftMCP，因此无需开放端口。

## 3. 添加到 AI {#connect}

将此 URL 作为远程 MCP 服务器添加到 AI 客户端。首次使用时，客户端会打开浏览器，你可以登录并选择它可以使用的服务器。

:::clients

其他客户端：请将上面的 URL 添加为远程（HTTP）MCP 服务器。

## 4. 试着提个请求 {#ask}

用平常的语言和 AI 对话，它会自己选择需要的工具。

- “服务器从今天早上开始很卡，查一下原因。”
- “哪些插件有更新？更新它们，今晚 4 点重启。”
- “昨天是谁破坏了出生点附近的方块？”（需要 CoreProtect）
- “把视距设为 8，并给我看改动。”
- “备份世界，然后告诉我它有多大。”

服务器一开始是“先询问”模式：AI 可以查看情况和编辑配置文件（会先备份），命令和危险操作会等待你的批准。可以在控制台更改模式，请参见[权限与批准](/docs/levels)。
