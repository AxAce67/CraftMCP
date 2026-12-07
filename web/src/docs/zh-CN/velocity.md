# Velocity 网络

在网络中，代理和每台后端服务器需要分别连接。AI 会把它们看作不同的服务器。

## 安装 {#install}

1. 将 `CraftMCP-Velocity-<版本>.jar` 放入代理的 `plugins/` 文件夹并重启代理。
2. 在每台希望 AI 使用的后端服务器（Paper、Purpur、Folia）中放入 `CraftMCP-Paper-<版本>.jar`。
3. 在代理和每台后端服务器上分别运行 `/craftmcp pair`。

代理的配置是 `plugins/craftmcp/config.yml`（与 Paper 不同，为小写）。

## AI 在代理上能做什么 {#tools}

- `proxy_status`：代理的版本、内存和玩家，以及每台后端服务器是否响应、版本、玩家和延迟。
- `list_players`：玩家及其所在服务器、Ping 和版本。
- `performance`、`profile_server`、`player_info`、`list_plugins`、`plugin_updates`、`install_plugin`、`permissions`（代理上有 LuckPerms 时）。
- 日志、配置文件（`velocity.toml` 和 `plugins/`）和备份，与 Paper 相同。
- 用 `run_command` 和 `schedule_command` 运行 `glist`、`send` 等代理命令。

完整列表见[工具](/docs/tools#velocity)。

## 代理上的批准 {#approvals}

Velocity 没有 OP，请用 LuckPerms 等权限插件授予 `craftmcp.approve`：

```
/lpv user Steve permission set craftmcp.approve true
```

代理控制台始终可以回答。代理上的危险命令包括 `shutdown`、`send`、`kick`、`ban`、`server`、`alert` 等。

## 提示 {#tips}

- 在每个配置中设置 `server-name`，方便 AI 区分服务器（例如 `lobby`、`survival`）。
- 把它们放进同一个[项目](/docs/dashboard#projects)，并限制可以使用的 AI 应用。
