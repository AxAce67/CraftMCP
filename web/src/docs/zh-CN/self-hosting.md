# 自己运行中继

中继是连接 AI 和服务器的部分。你可以使用 craftmcp.aki.sh 上的托管版，也可以自己运行同样的开源代码。

> 自己运行的中继没有账号、网页控制台和通知：只有一个给服务器的令牌和一个给 AI 客户端的令牌。

## 启动 {#start}

需要 Node.js 22 及以上。

```bash
git clone https://github.com/AxAce67/CraftMCP
cd CraftMCP/relay
pnpm install && pnpm build
node dist/main.js
```

首次启动会创建包含两个令牌的 `craftmcp-relay.json`，并显示该把什么填到哪里。默认监听 `127.0.0.1:8787`。

| 环境变量 | |
|---|---|
| `CRAFTMCP_HOST`、`CRAFTMCP_PORT` | 监听的地址 |
| `CRAFTMCP_AGENT_TOKEN` | 服务器连接时使用的令牌 |
| `CRAFTMCP_CLIENT_TOKEN` | AI 客户端使用的令牌 |
| `CRAFTMCP_TIMEOUT_MS` | 等待工具返回的时间（默认 120 秒） |

## 连接服务器 {#server}

在 `plugins/CraftMCP/config.yml` 中：

```yaml title="plugins/CraftMCP/config.yml"
relay:
  url: "ws://127.0.0.1:8787/agent"
  token: "<agentToken>"
```

然后运行 `/craftmcp reload` 和 `/craftmcp status`。中继位于 HTTPS 之后时请使用 `wss://`。

## 连接 AI {#client}

带上客户端令牌，将中继添加为 HTTP MCP 服务器。例如在 Claude Code 中：

```bash
claude mcp add --transport http craftmcp http://127.0.0.1:8787/mcp \
  --header "Authorization: Bearer <clientToken>"
```

只支持 stdio 的客户端可以改用 `--stdio` 启动中继。

## 放到互联网上 {#public}

要从其他地方访问中继，请将它放在带 HTTPS 的反向代理（Caddy、nginx、Cloudflare Tunnel 等）之后，并妥善保管两个令牌。无论连接哪个中继，权限和批准都由每台服务器上的插件执行。
