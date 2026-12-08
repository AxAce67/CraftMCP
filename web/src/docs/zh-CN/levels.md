# 权限与批准

AI 能在每台服务器上做什么，由你决定。AI 自己无法更改。

## 四个级别 {#levels}

| 级别 | AI 可以做的事 |
|---|---|
| `read` | 查看状态、日志、玩家、插件和配置文件 |
| `modify` | 编辑配置文件（先备份）、从备份恢复、备份世界 |
| `command` | 运行和预约控制台命令 |
| `dangerous` | `op`、`stop`、`ban` 等命令、安装插件，以及修改决定权限和访问的配置文件。始终等待批准 |

在 `plugins/CraftMCP/config.yml` 的 `allowed-levels` 中设置：

```yaml title="plugins/CraftMCP/config.yml"
allowed-levels: [read, modify, command]
```

然后运行 `/craftmcp reload`。默认值是 `[read, modify]`。

> 危险命令还需要 `command`，因为它们也是控制台命令。

## 哪些命令是危险的 {#dangerous}

列表在配置的 `commands.dangerous` 中。默认包含难以撤销、或会改变权限的命令：`op`、`deop`、`stop`、`restart`、`ban`、`kick`、`whitelist`、`fill`、`execute`、`gamerule`、权限插件（`lp`、`luckperms`）、WorldEdit、Multiverse、CoreProtect 的回滚等。完整列表见[配置](/docs/config#commands)。

`minecraft:op` 这样带命名空间的形式也算。像 `co rollback` 这样由两个词组成的条目，只在该命令的第一个参数相同时才匹配，所以 `co lookup` 不受影响。

## 需要批准的文件 {#sensitive-files}

决定谁能做什么、服务器如何被访问的文件，仅有 `modify` 无法修改。需要允许 `dangerous`，并且每次都等待批准：`server.properties`、`permissions.yml`、`commands.yml`、`bukkit.yml`、`ops.json`、`whitelist.json`、`velocity.toml`，以及 LuckPerms、Essentials、GroupManager、Geyser、Floodgate 等插件的文件夹。从备份恢复这些文件也一样。

危险命令中的 `op`、`deop`、`stop`、`execute`、`function`、`sudo`、`lp`、`lpv` 等，即使不在配置的列表中，也一定会等待批准。

## 如何批准 {#approve}

当 AI 想执行危险操作时，它会等待。拥有 `craftmcp.approve` 权限的人（默认是 OP）会在游戏内看到：

```
[CraftMCP] Claude wants to run /op Steve (#3, 90 s left)
[Approve] [Deny]
```

可以在三个地方回答：

- **游戏内**：点击 [Approve] 或 [Deny]。
- **服务器控制台**：`/craftmcp approve 3` 或 `/craftmcp deny 3`。
- **网页控制台**：在“待批准”中。修改配置文件时，还会显示变化的行（差异），密码等仍保持隐藏。

如果在 `approval.timeout-seconds`（默认 90 秒）内没有回答，就不会执行。你也可以通过 Discord 或邮件接收待批准的通知，参见[通知](/docs/notifications)。

## AI 永远不能做的事 {#never}

- 打开允许的文件夹之外的文件，或通过链接跳到外面。
- 用文件工具读写 jar、世界或 CraftMCP 自己的设置。只有 `backup_world` 会读取世界，jar 只会通过经过批准的 `install_plugin` 改变。
- 看到机密：配置文件中的密码、令牌、密钥和 Webhook 会显示为 `<hidden:N>`，写入时也保持原样。

每次调用都会记录到 `plugins/CraftMCP/audit.log` 以及[网页控制台](/docs/dashboard)的操作记录中。
