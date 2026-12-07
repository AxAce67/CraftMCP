# 更新

## 更新插件 {#update}

1. 从[下载页面](/download)获取最新的 jar。更新日志也在同一页面。
2. 停止服务器。
3. 删除 `plugins/` 中旧的 `CraftMCP-Paper-*.jar`，放入新的。
4. 启动服务器，用 `/craftmcp status` 确认。

配置、连接状态和备份都会保留，无需重新连接。

> 还有一个始终指向最新 jar 的固定链接，适合脚本使用：`{{origin}}/download/paper`（或 `/download/velocity`）。

## 新的设置项 {#settings}

CraftMCP 不会改写你的 `config.yml`。新版本增加设置项时，在你自己添加之前会使用默认值。新增的设置项会写在更新日志中。

## 获知更新 {#check}

[下载页面](/download)的更新日志和 [GitHub 上的版本](https://github.com/AxAce67/CraftMCP/releases)列出了所有版本。想收到新版本通知，可以在 GitHub 仓库上 Watch（Watch → Custom → Releases）。
