# 自行執行中繼

中繼是連接 AI 和伺服器的部分。你可以使用 craftmcp.aki.sh 上的託管版，也可以自行執行同樣的開源程式碼。

> 自行執行的中繼沒有帳號、控制台和通知：只有一個給伺服器的權杖和一個給 AI 用戶端的權杖。

## 啟動 {#start}

需要 Node.js 22 以上。

```bash
git clone https://github.com/AxAce67/CraftMCP
cd CraftMCP/relay
pnpm install && pnpm build
node dist/main.js
```

第一次啟動會建立包含兩個權杖的 `craftmcp-relay.json`，並顯示該把什麼填到哪裡。預設監聽 `127.0.0.1:8787`。

| 環境變數 | |
|---|---|
| `CRAFTMCP_HOST`、`CRAFTMCP_PORT` | 監聽的位址 |
| `CRAFTMCP_AGENT_TOKEN` | 伺服器連線時使用的權杖 |
| `CRAFTMCP_CLIENT_TOKEN` | AI 用戶端使用的權杖 |
| `CRAFTMCP_TIMEOUT_MS` | 等待工具回應的時間（預設 120 秒） |

## 連接伺服器 {#server}

在 `plugins/CraftMCP/config.yml` 中：

```yaml title="plugins/CraftMCP/config.yml"
relay:
  url: "ws://127.0.0.1:8787/agent"
  token: "<agentToken>"
```

然後執行 `/craftmcp reload` 和 `/craftmcp status`。中繼位於 HTTPS 之後時請使用 `wss://`。

## 連接 AI {#client}

帶上用戶端權杖，將中繼加入為 HTTP MCP 伺服器。例如在 Claude Code 中：

```bash
claude mcp add --transport http craftmcp http://127.0.0.1:8787/mcp \
  --header "Authorization: Bearer <clientToken>"
```

只支援 stdio 的用戶端可以改用 `--stdio` 啟動中繼。

## 放到網際網路上 {#public}

要從其他地方連到中繼，請將它放在有 HTTPS 的反向代理（Caddy、nginx、Cloudflare Tunnel 等）後面，並妥善保管兩個權杖。無論連到哪個中繼，權限和核准都由每台伺服器上的外掛執行。
