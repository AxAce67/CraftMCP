# 工具

AI 可以使用的工具，以及每个工具需要的级别。工具由 AI 自己选择，你不需要指定名称。参见[权限与批准](/docs/levels)。

## 状态与卡顿 {#status}

| 工具 | 作用 | 级别 |
|---|---|---|
| `server_status` | 版本、TPS 和 tick 时间、内存、世界、插件 | read |
| `performance` | 最近 100 个 tick 的时间、垃圾回收、CPU、线程 | read |
| `profile_server` | 对服务器线程采样一段时间，按插件、工作类型和最耗时的方法显示时间花在哪里 | read |
| `world_stats` | 每个世界按类型统计的实体和方块实体、最繁忙的区块、与卡顿相关的设置 | read |
| `world_settings` | 每个世界的游戏规则、难度、时间、天气、出生点和世界边界 | read |

## 日志 {#logs}

| 工具 | 作用 | 级别 |
|---|---|---|
| `read_logs` | 最近的日志行；带堆栈跟踪的错误和警告；文本搜索 | read |
| `search_logs` | 搜索最近几天的日志，包括归档的 `.log.gz` 文件 | read |

## 文件与备份 {#files}

| 工具 | 作用 | 级别 |
|---|---|---|
| `list_files`、`read_file` | 允许的文件夹中的配置文件；机密会被隐藏 | read |
| `write_file` | 写入配置文件。先备份旧文件；无效的 YAML 或 JSON 会被拒绝 | modify |
| `list_backups`、`restore_backup` | 每次修改前的备份，以及撤销修改 | read / modify |

允许哪些文件在[配置](/docs/config#files)中设置。

## 世界 {#worlds}

| 工具 | 作用 | 级别 |
|---|---|---|
| `backup_world`、`list_world_backups` | 在服务器运行时将世界打包为 zip。每个世界保留最新的 5 个，也可以每天定时备份（[配置](/docs/config#worlds)） | modify / read |
| `restore_world` | 从备份恢复世界，也可以只恢复其中一块区域 | dangerous |
| `cancel_world_restore` | 取消尚未执行的恢复 | modify |
| `world_rule` | 更改时间或天气；也可以更改难度、游戏规则或世界边界 | command / dangerous |

正在使用的世界无法替换，因此 `restore_world` 会先安排恢复，在服务器下次启动、加载世界之前执行。之后 AI 通常会安排一次带公告的重启。指定区域时，只恢复覆盖该区域的区域文件（每个 512 × 512 方块），世界的其他部分保持不变。恢复前的世界保存在 `backups/worlds/replaced`，可以手动撤销恢复。

## 玩家 {#players}

| 工具 | 作用 | 级别 |
|---|---|---|
| `list_players` | 在线玩家 | read |
| `player_info` | 单个玩家（在线或离线）：最后在线、游戏时长、OP、白名单、封禁、位置、生命值 | read |
| `access_lists` | 白名单、OP 和封禁列表 | read |
| `player_inventory` | 在线玩家的背包和末影箱 | read |
| `message_players` | 向所有人或某位玩家发送聊天消息 | command |
| `give_item` | 给在线玩家物品 | command |
| `teleport_player` | 将在线玩家传送到另一位玩家身边或指定坐标 | command |
| `moderate_player` | 警告、踢出、封禁（限时或永久）或解封玩家 | command（警告）/ dangerous |

## 插件 {#plugins}

| 工具 | 作用 | 级别 |
|---|---|---|
| `list_plugins` | 已安装的插件；单个插件的详情、命令和权限 | read |
| `plugin_updates` | 已安装插件在 [CraftShelf](https://shelf.aki.sh) 和 Modrinth 上的新版本。只向 Modrinth 发送 jar 的哈希值 | read |
| `install_plugin` | 从 CraftShelf 或 Modrinth 安装或更新插件。下载会用哈希校验，旧 jar 移到 `plugins/CraftMCP/old-jars`，下次重启后生效 | dangerous |
| `update_craftmcp` | 从 GitHub 发布更新 CraftMCP 本身（Paper、Velocity、Fabric、NeoForge）。jar 会与发布的 SHA-256 核对，旧 jar 移到 `old-jars`，下次重启时生效。加上 `check` 时只回答是否有新版本 | dangerous（`check` 时为 read） |

## 命令 {#commands}

| 工具 | 作用 | 级别 |
|---|---|---|
| `run_command` | 控制台命令及其输出 | command / dangerous |
| `schedule_command` | 稍后或每隔几分钟运行命令，并提前提醒玩家（例如 10 分钟后重启） | command / dangerous |
| `list_scheduled`、`cancel_scheduled` | 已预约的命令及取消 | read / command |

在[危险命令列表](/docs/config#commands)中的命令属于 dangerous。预约会保存到文件，重启后仍然保留；服务器关闭期间已过时间的一次性预约会被取消。最多可预约 20 个，重复间隔至少 5 分钟。

## 与其他插件配合 {#integrations}

只有安装了相应插件时才会出现。

| 工具 | 需要 | 作用 | 级别 |
|---|---|---|---|
| `block_history` | CoreProtect | 谁在何时何地破坏、放置或使用了哪些方块 | read |
| `permissions` | LuckPerms | 组和晋升路线、组的权限和成员、玩家所在的组、玩家是否拥有某权限 | read |

没有 CoreProtect 时，`block_history` 读取 CraftMCP 自己的[方块日志](/docs/config#block-log)，因此在所有服务器上都可用，包括 Fabric 和 NeoForge。

AI 也可以通过命令（`run_command`）和配置文件（`read_file`、`write_file`）操作任何插件。

## Fabric 与 NeoForge {#mods}

与 Paper 相同的工具，只是用模组代替插件：`list_mods`、`mod_updates` 和 `install_mod`（来自 CraftShelf 或 Modrinth）。参见 [Fabric 与 NeoForge 服务器](/docs/fabric)。

## Velocity {#velocity}

代理拥有相同的日志、文件和备份工具，另外还有：

| 工具 | 作用 | 级别 |
|---|---|---|
| `proxy_status` | 代理的版本、内存、玩家；每台后端服务器是否响应、版本、玩家和延迟 | read |
| `list_players` | 代理上的玩家及其所在服务器、Ping 和版本 | read |
| `player_info` | 单个玩家：所在服务器、连接情况、是否拥有某权限 | read |
| `list_plugins` | 代理的插件及其依赖 | read |
| `plugin_updates`、`install_plugin` | 代理插件在 CraftShelf 和 Modrinth 上的更新及安装 | read / dangerous |
| `permissions` | 代理上有 LuckPerms 时 | read |
| `run_command`、`schedule_command` | `glist`、`send` 等代理命令 | command / dangerous |
| `message_players` | 向所有人、某个后端服务器上的玩家或某位玩家发送聊天消息 | command |
| `send_players` | 将某位玩家或某个后端服务器上的所有人移到另一台服务器 | command / dangerous |
| `kick_player` | 将玩家从代理断开 | dangerous |
| `performance` | 代理的内存、垃圾回收、CPU 负载、线程和运行时间 | read |
| `profile_server` | 采样代理的网络和事件线程，显示每个插件占用的时间 | read |
