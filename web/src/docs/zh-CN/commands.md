# 命令与权限

## 命令 {#commands}

`/craftmcp`（或 `/cmcp`）可以在控制台和游戏内使用。

| 命令 | 作用 | 权限 |
|---|---|---|
| `/craftmcp status` | 是否已连接、服务器名称、中继以及 AI 的模式 | `craftmcp.admin` |
| `/craftmcp pair` | 显示将服务器连接到账号的代码和链接 | `craftmcp.admin` |
| `/craftmcp approve <编号>` | 批准等待中的操作 | `craftmcp.approve` |
| `/craftmcp deny <编号>` | 拒绝等待中的操作 | `craftmcp.approve` |
| `/craftmcp backup [世界]` | 立即备份世界（也可以只备份一个） | `craftmcp.admin` |
| `/craftmcp reload` | 重新读取 `config.yml` 并重新连接 | `craftmcp.admin` |

单独的 `/craftmcp` 等同于 `/craftmcp status`。

## 权限 {#permissions}

| 权限 | | 默认 |
|---|---|---|
| `craftmcp.admin` | 查看状态、配对和重新加载。包含 `craftmcp.approve` | OP |
| `craftmcp.approve` | 会被询问危险操作，并可以回答 | OP |

Velocity 没有 OP，请用 LuckPerms 等权限插件授予。控制台始终可以使用所有命令。

## 文件 {#files}

| 路径 | |
|---|---|
| `plugins/CraftMCP/config.yml` | [配置](/docs/config) |
| `plugins/CraftMCP/audit.log` | 所有 AI 调用：时间、应用、工具、参数、结果 |
| `plugins/CraftMCP/backups/` | 每次修改前的配置文件 |
| `plugins/CraftMCP/old-jars/` | 被 `install_plugin` 替换的插件 jar |
| `backups/worlds/` | `backup_world` 生成的世界备份 |
