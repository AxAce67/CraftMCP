## 0.5.2

### 修复

- 在 Paper 和 Velocity 的 jar 文件中附带了 bStats 许可证

## 0.5.1

### 修复

- 恢复文件夹名称相近的两个世界时，保留的原世界副本可能会互相覆盖
- 恢复中断后重启服务器时，可能会重复执行已完成的恢复操作，或导致某个世界缺失
- 重复使用审批编号时，旧请求到期可能会取消新请求

## 0.5.0

### 新增

- Fabric 支持 Minecraft 1.21.1 到 26.4.1 的所有版本，NeoForge 支持 1.21.1 到 26.3 的所有版本。新增的是 1.21.2 到 1.21.10、26.1 和 26.1.1，以及 Fabric 的 26.4 和 26.4.1

## 0.4.9

### 修复

- 世界备份可能包含服务器仍在写入的文件，恢复后该文件无法读取

## 0.4.8

### 新增

- `plugin_updates` 和 `install_plugin` 也能从 CraftShelf（shelf.aki.sh）查找和安装插件。Fabric 和 NeoForge 上为 `mod_updates` 和 `install_mod`

### 变更

- CraftShelf 和 Modrinth 上都有的内容会从 CraftShelf 获取

### 修复

- `config.yml` 有错误时执行 `/craftmcp reload` 会断开连接
- 在 Paper 上，`config.yml` 有错误时执行 `/craftmcp pair` 会覆盖该文件
- 在 Fabric 和 NeoForge 上，`config.yml` 有错误时服务器可能无法启动

## 0.4.7

### 变更

- 聊天界面有了新样式：用符号显示操作是否成功，`/craftmcp status` 和帮助更易读，命令可以点击
- Velocity 上的帮助不再列出只有服务器才有的 `backup`

## 0.4.6

### 变更

- 修改 `spigot.yml` 和 `config/paper-global.yml` 现在需要批准
- 批准请求会显示 AI 请求的全部内容，文件和插件名称始终是真实的。时长不明确的封禁会被拒绝
- 新服务器在执行 `worldborder set`、`fillbiome`、`place`、`damage` 等命令前也会请求批准。现有服务器请将它们加入 `config.yml` 的 `commands.dangerous`
- `max-mode` 的值无法识别时，现在与 `mode` 相同，而不是 `full`

### 修复

- AI 可以从服务器日志中读取编号，自己批准自己的请求。如果你使用“自动”模式，请更新
- 使用 `return run`、`commands.yml` 中的别名或命令的其他名称，可以绕过请求批准的检查。点击后会执行命令的聊天消息和命令方块现在也会请求批准
- 连接无声中断时，插件没有察觉。现在会在约两分钟内重新连接。使用相同令牌的两台服务器（复制的文件夹）不再不断互相断开
- `read_logs` 无法读取含有损坏字符的日志，搜索时还会显示无关的错误
- 部分 AI 应用显示为“unknown client”

## 0.4.5

### 新增

- Paper 版和 Velocity 版会向 bStats 发送匿名使用统计。可在 `plugins/bStats/config.yml`（Velocity 为 `config.txt`）中关闭

### 修复

- 控制台命令的某些写法可以绕过请求批准或拒绝命令的检查。计划执行的命令也会接受同样的检查，并且在“仅查看”模式下不会执行
- 配置文件中的部分密码、令牌和 webhook 地址没有对 AI 隐藏
- 世界备份遇到无法读取的文件时会告知；清理旧备份时只删除由 CraftMCP 创建的备份
- 按区域恢复中途失败时，世界会还原到之前的状态。保存在单独文件中的大型区块也会恢复
- 一个异常的连接就可能让中继对所有人停止服务。如果你自己运行中继，请更新

## 0.4.4

在此版本之前于 26.1 或更高版本上创建的备份只包含主世界。更新后请重新创建备份。

### 修复

- 在 Paper 26.1 及更高版本上，世界备份只包含主世界的地形。从 26.1 起，下界、末地、`level.dat` 和玩家数据都位于世界文件夹内，而它们被漏掉了，因此恢复后无法还原。现在会将整个世界文件夹作为一个整体备份和恢复，按区域恢复时可以指定所在的维度（例如 `world_nether`）

## 0.4.3

中继不再执行 0.4.1 和 0.4.2 的 `update_craftmcp`。请手动替换一次这两个版本的 jar；从 0.4.3 起可以使用更新按钮。

### 修复

- 在 Paper 和 Velocity 上，`update_craftmcp`（控制台的更新按钮）在移走旧 jar 后失败，新 jar 没有放入，导致服务器上没有 CraftMCP。用 `install_plugin` 更新插件时也可能同样丢失 jar。现在替换 jar 要么全部完成，要么在失败时把旧 jar 放回原处

## 0.4.2

现在可以直接在控制台选择完全访问。

### 变更

- `max-mode` 默认改为 `full`。选择完全访问时会弹出确认窗口，并要求用通行密钥或邮件验证码再次确认身份
- 开启完全访问后，会向你的账号邮箱发送通知，与其他通知设置无关
- 现有服务器的 `config.yml` 中写的是 `max-mode: auto`。如需在控制台选择完全访问，请改为 `full` 并执行 `/craftmcp reload`
- 控制台无需刷新即可立即显示服务器上线或离线、模式变更和待批准请求。“5 秒前”这样的时间也会自动更新

## 0.4.1

现在可以从控制台或让 AI 更新 CraftMCP。

### 新增

- 新工具 `update_craftmcp`：从 GitHub 发布更新 CraftMCP 本身（Paper、Velocity、Fabric、NeoForge）。会选择适合服务器的 jar（模组还会看 Minecraft 版本），与发布的 SHA-256 核对，并把旧 jar 移到 `old-jars`。与安装插件一样需要批准，下次重启时生效
- 有新版 CraftMCP 时，控制台的服务器列表和服务器页面会显示，并可用按钮更新

## 0.4.0

现在可以在控制台上，为每台服务器选择交给 AI 多少。

### 新增

- 四种模式：仅查看、先询问、自动、完全访问。默认的“先询问”让 AI 自行修改配置文件，控制台命令和危险操作则等待你的批准。“自动”只在危险操作时等待，“完全访问”什么都不询问
- 在控制台的服务器页面上选择模式。无需重启或编辑文件，立即生效
- 控制台最多只能选到服务器 `config.yml` 中的 `max-mode`（默认 `auto`）。完全访问需要在服务器上调高它，因此即使有人盗用你的 CraftMCP 账号，也无法让 AI 为所欲为

### 变更

- `allowed-levels` 改为 `mode`。旧配置仍可使用：`[read]` 对应仅查看，`[read, modify]` 对应先询问，包含 `command` 的对应自动
- `force-key-authentication = true` 这类设置和表示文件位置的键，不再作为秘密值隐藏。`author` 之类的词也不再算作秘密
- 控制台更易用了。服务器页面分成了标签（概览、世界、记录、功能、设置）。AI 正在做什么移到了“操作记录”，那里、服务器的“记录”标签和服务器列表的数字无需刷新即可更新。MCP 服务器 URL 放在“AI 应用”，服务器列表上只在连接 AI 应用之前显示

## 0.3.2

可以先查看文件修改的内容再批准。

### 新增

- 当 AI 要修改需要批准的配置文件时，网页控制台的“待批准”会显示变化的行（差异），删除的行为红色，新增的行为绿色。密码等机密值与给 AI 看时一样保持隐藏
- 在游戏内和控制台中，请求会显示文件名和变化的行数，例如 `write_file server.properties (+2 -2 lines)`

## 0.3.1

安全修复。请尽快更新。

### 变更

- 修改决定权限和访问的文件，现在即使允许了 `modify`，也需要 `dangerous` 级别，并且每次都需要管理员批准：`server.properties`、`permissions.yml`、`commands.yml`、`bukkit.yml`、`ops.json`、`whitelist.json`、`velocity.toml`，以及 LuckPerms、Essentials、GroupManager、Geyser、Floodgate 等插件的文件夹。以前仅凭 `modify` 就能修改，例如让所有人都能使用 `op`
- `op`、`deop`、`stop`、`execute`、`function`、`schedule`、`sudo`、`lp`、`lpv`、`lpb`、`shutdown`、`end`、`velocity reload` 等，即使旧 `config.yml` 的 `commands.dangerous` 中没有，也一定需要批准
- 修改文件的批准请求显示路径和大小，而不是整个文件

### 修复

- 不再能通过指向服务器文件夹之外的符号链接，写入尚不存在的文件夹中的文件

## 0.3.0

所有服务器上的工具都一样了。

### 新增

- 支持 NeoForge：与 Fabric 版一样，是只装在服务器端的模组
- Fabric 和 NeoForge 现在支持 Minecraft 1.21.1、1.21.11、26.1.2、26.2 和 26.3，每个版本一个 jar（`CraftMCP-Fabric-0.3.0+1.21.1.jar` 等）。下载页面会让你选择 Minecraft 版本
- 模组拥有与 Paper 相同的工具：`world_stats`、`world_settings`、`profile_server`（每个模组的耗时）、`player_info`、`player_inventory`、`block_history`、带详情的 `list_mods`、来自 Modrinth 的 `mod_updates` 和 `install_mod`、有期限的封禁，以及在单个维度中恢复区域（`dimension`）
- `block_history` 无需 CoreProtect 也能使用：CraftMCP 会自己记录方块日志（谁破坏、放置或使用了哪些方块），默认每天一个文件，保留 30 天（`config.yml` 中的 `block-log`）。装有 CoreProtect 时，仍像以前一样使用 CoreProtect
- Velocity：新增 `performance`（代理的内存、垃圾回收、CPU、线程）和 `profile_server`（代理的网络和事件线程上每个插件的耗时）
- `/download/fabric/<minecraft>` 和 `/download/neoforge/<minecraft>` 指向该 Minecraft 版本的最新 jar

## 0.2.0

世界与游戏。

### 新增

- `restore_world`：从备份恢复世界，也可以只恢复其中一个区域（以整个区域文件为单位）。恢复在服务器运行时安排，在下次启动、世界加载之前执行；原来的世界保留在 `backups/worlds/replaced`。需要批准。`cancel_world_restore` 可取消已安排的恢复
- 每日世界备份：`config.yml` 中的 `world-backups.daily-at`（例如 `"04:00"`），以及 `world-backups.keep` 和 `world-backups.worlds`。`/craftmcp backup [world]` 立即备份
- 新的游戏工具：`message_players`、`give_item`、`teleport_player`、`moderate_player`（警告、踢出、限时或永久封禁、解封）和 `world_rule`（时间、天气、难度、游戏规则、世界边界）。踢出、封禁、难度、游戏规则和边界需要批准
- `/craftmcp status` 会显示已安排的世界恢复
- Velocity：`message_players`（所有人、某个后端服务器或某个玩家）、`send_players`（一个玩家，或某服务器上的所有人，需要批准）和 `kick_player`
- 支持 Fabric：适用于 Minecraft 26.3 的服务器端模组（需要 Fabric API 和 Java 25）。支持状态、性能、玩家、模组、访问列表、控制台和计划命令、游戏内操作、世界备份与恢复（整个世界）、S3 副本、文件和日志，等级、批准和审计日志也相同。`/craftmcp` 可在游戏内和控制台使用
- 支持 Folia：Paper 插件也能在 Folia 上运行。对玩家的操作在该玩家所在的区域执行，`performance` 显示每个区域的 TPS，`profile_server` 采样区域线程。Folia 无法按需保存世界，因此那里的世界备份包含最后一次自动保存的内容
- 世界备份还可以复制到兼容 S3 的存储（AWS S3、Cloudflare R2、Backblaze B2、Wasabi、MinIO 等），并单独设置保留数量；只存在于存储中的备份也能被 `restore_world` 列出和取回
- 仪表板：实时查看 AI 正在执行的工具调用（总览和每台服务器），以及每台服务器页面上的世界备份：立即备份、恢复世界（可在页面上或游戏内批准）、取消已安排的恢复

### 变更

- 计划命令会被保存，重启后依然存在。服务器关闭期间已过时的一次性命令会被丢弃；重复命令则顺延到下一次
- 即使修改配置中的禁止列表，AI 也永远无法读取 `plugins/CraftMCP/`
- `world_rule`、`moderate_player` 和 `send_players` 的基础等级改为 command，因此允许 command 但不允许 dangerous 的服务器仍可使用其中无害的部分

### 修复

- 在 Velocity 上，`list_players` 无法按服务器筛选，因为中继使用 `server` 参数来选择 Minecraft 服务器。该筛选参数现在叫 `backend`

## 0.1.0

首个版本。

### 新增

- 将服务器连接到 CraftMCP 的 Paper、Purpur（1.20.6 – 26.x）和 Velocity（3.4+）插件，无需开放端口
- 供 AI 使用的工具：服务器状态和日志、排查卡顿的堆栈分析器、玩家及其物品栏、世界设置、配置文件（每次修改前都会备份）、控制台命令，以及带倒计时的计划命令
- 插件：在 Modrinth 上查找更新并在批准后安装
- 配合 CoreProtect：谁改动了方块。配合 LuckPerms：组和权限
- 以 zip 文件形式备份世界
- 四个等级（read、modify、command、dangerous），在 `plugins/CraftMCP/config.yml` 中设置。危险命令需要在游戏内、控制台或仪表板上批准
