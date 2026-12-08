# 故障排除

## 服务器无法连接 {#connect}

运行 `/craftmcp status`。如果显示未连接，还会显示最近的错误。

- **没有令牌**：运行 `/craftmcp pair` 并在浏览器中完成。
- **令牌被拒绝**：服务器已在网页控制台中删除，或令牌已更改。请重新连接。
- **无法访问中继**：服务器需要能向外连接 `craftmcp.aki.sh` 的 443 端口。请检查主机的防火墙。多数托管商默认允许。

修改 `config.yml` 后请运行 `/craftmcp reload`。

## 配对失败 {#pair}

- 代码 10 分钟内有效。再次运行 `/craftmcp pair` 可获取新代码。
- 一台服务器同时只能进行一个配对。请等待前一个完成或过期。
- 配置中必须设置 `relay.url`。默认是托管版中继。

## AI 看不到我的服务器 {#not-seen}

- 在[网页控制台](/docs/dashboard)中确认服务器在线。
- AI 应用可能被限制为部分[项目](/docs/dashboard#projects)。请在 **AI 应用** 中查看。
- 有些客户端只在启动时加载工具列表。请重启客户端或开始新的对话。

## AI 说不被允许 {#not-allowed}

服务器的模式不允许这样做。在控制台的服务器页面上选择另一种模式。高于 `max-mode` 的模式，需要先在 `plugins/CraftMCP/config.yml` 中调高 `max-mode` 并运行 `/craftmcp reload`。参见[权限与批准](/docs/levels#modes)。

如果 AI 说文件在允许的路径之外，请将其加入 `files.allowed`（参见[配置](/docs/config#files)）。jar、世界和 CraftMCP 自己的文件夹永远无法打开。

## 看不到批准请求 {#approvals}

- 只有拥有 `craftmcp.approve` 的玩家才能看到。OP 默认拥有；在 Velocity 上请用权限插件授予。
- 如果没有拥有权限的人在线，可以在服务器控制台或网页控制台中回答，或设置[通知](/docs/notifications)。
- 批准请求会在 `approval.timeout-seconds`（90 秒）后过期，操作不会执行。

## 修改后出了问题 {#undo}

每次修改文件前都会先备份。可以让 AI “撤销对 server.properties 的最后一次修改”，或查看 `plugins/CraftMCP/backups/`。被 `install_plugin` 替换的插件在 `plugins/CraftMCP/old-jars/` 中。

## 仍然无法解决 {#help}

请附上 `/craftmcp status` 的输出和服务器日志中的相关行，[在 GitHub 上报告问题](https://github.com/AxAce67/CraftMCP/issues)。不要包含你的 `relay.token`。
