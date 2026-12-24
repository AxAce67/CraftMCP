# Fabric 与 NeoForge 服务器

CraftMCP 也提供 Fabric 和 NeoForge 的服务端模组。连接方式、可用工具和安全机制（级别、审批、审计日志、每次更改前的备份）都与 Paper 插件相同。

## 安装 {#install}

1. 需要 Minecraft 1.21.1、1.21.11、26.1.2、26.2 或 26.3 的 Fabric 服务器（带 [Fabric API](https://modrinth.com/mod/fabric-api)）或 NeoForge 服务器。Minecraft 1.21.x 需要 Java 21 或更高版本，26.x 需要 Java 25。
2. 在[下载页面](/download)选择加载器和 Minecraft 版本：`CraftMCP-Fabric-<版本>+<minecraft>.jar` 或 `CraftMCP-NeoForge-<版本>+<minecraft>.jar`。放入 `mods/`（Fabric 还需要 Fabric API），然后重启服务器。
3. 在控制台或游戏中运行 `/craftmcp pair`，并打开显示的链接。

配置文件是 `config/craftmcp/config.yml`。设置项与 Paper 相同（[配置](/docs/config)）；AI 默认可以使用的文件是 `config/` 和 `server.properties`。

## 命令与批准 {#commands}

`/craftmcp`（或 `/cmcp`）供 4 级管理员使用：`status`、`pair`、`backup`、`reload`。3 级及以上的管理员可以在游戏内用按钮，或用 `/craftmcp approve <id>`、`/craftmcp deny <id>` 回答批准请求。控制台随时都可以回答。

## AI 能做什么 {#tools}

与 Paper 相同的[工具](/docs/tools)，只是用模组代替插件：

- `list_mods`：所有模组，或某个模组的描述、作者、依赖、jar 和配置文件。
- `mod_updates` 和 `install_mod`：在 CraftShelf 和 Modrinth 上查找适用于此加载器和 Minecraft 版本的新版本并安装（旧 jar 移到 `config/craftmcp/old-jars`）。
- `profile_server` 显示每个模组占用的时间。
- 模组没有 CoreProtect，因此 `block_history` 读取 CraftMCP 自己的[方块日志](/docs/config#block-log)。

## 与 Paper 的区别 {#differences}

- 一个世界是包含所有维度的一个文件夹，所以备份包含整个世界。不过仍可以只恢复某个维度中的区域（`dimension`，例如 `the_nether`）。
- 游戏规则的名称随 Minecraft 版本而定：1.21.11 之前是 `keepInventory`，从 1.21.11 起是 `keep_inventory`。
- 游戏内操作通过原版命令执行，因此回复与这些命令相同。
