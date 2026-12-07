# Fabric 服务器

CraftMCP 也提供 Fabric 服务端 Mod。连接方式与 Paper 插件相同，安全机制也一样：级别、批准、操作记录以及每次更改前的备份。

## 安装 {#install}

1. 需要 Minecraft 26.3 的 Fabric 服务器、[Fabric API](https://modrinth.com/mod/fabric-api) 和 Java 25。
2. 将 `CraftMCP-Fabric-<版本>.jar` 和 Fabric API 放入 `mods/`，然后重启服务器。
3. 在控制台或游戏内运行 `/craftmcp pair`，打开显示的链接。

配置文件是 `config/craftmcp/config.yml`。设置与 Paper 相同（[配置](/docs/config)）；AI 默认可以使用的文件是 `config/` 和 `server.properties`。

## 命令与批准 {#commands}

`/craftmcp`（或 `/cmcp`）供 4 级管理员使用：`status`、`pair`、`backup`、`reload`。3 级及以上的管理员可以在游戏内用按钮，或用 `/craftmcp approve <id>`、`/craftmcp deny <id>` 回答批准请求。控制台随时都可以回答。

## AI 能做什么 {#tools}

- `server_status`、`performance`、`list_players`、`list_mods`、`access_lists`
- `run_command` 和 `schedule_command`，危险命令与 Paper 相同
- `message_players`、`give_item`、`teleport_player`、`moderate_player`、`world_rule`
- 世界备份：`backup_world`、`list_world_backups`、`restore_world`、`cancel_world_restore`，以及复制到兼容 S3 的存储
- 日志、配置文件及其备份，安装 LuckPerms 时还有 `permissions`

## 与 Paper 的不同 {#differences}

- Fabric 的世界是一个包含所有维度的文件夹，所以备份的是整个世界，也只能恢复整个世界（不能只恢复某个区域）。
- 封禁是永久的；在 Fabric 上 `moderate_player` 不能设置期限。
- 没有插件相关的工具（`list_plugins`、`install_plugin`），也暂时没有 `world_stats`、`profile_server`、`player_info`、`player_inventory` 和 `block_history`。
- 游戏内操作通过原版命令执行，所以结果就是这些命令的回复。
