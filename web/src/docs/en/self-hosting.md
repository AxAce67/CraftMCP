# Running the relay yourself

The relay is the part between the AI and your servers. You can use the hosted one at craftmcp.aki.sh, or run your own: it is the same open source code.

> Running your own relay means no accounts, no dashboard and no notifications: one token for the servers and one for the AI client.

## Start it {#start}

You need Node.js 22 or later.

```bash
git clone https://github.com/AxAce67/CraftMCP
cd CraftMCP/relay
pnpm install && pnpm build
node dist/main.js
```

The first start creates `craftmcp-relay.json` with two tokens, and prints what to put where. By default the relay listens on `127.0.0.1:8787`.

| Environment variable | |
|---|---|
| `CRAFTMCP_HOST`, `CRAFTMCP_PORT` | Where to listen |
| `CRAFTMCP_AGENT_TOKEN` | The token servers connect with |
| `CRAFTMCP_CLIENT_TOKEN` | The token the AI client uses |
| `CRAFTMCP_TIMEOUT_MS` | How long to wait for a tool (default 120 s) |

## Connect a server {#server}

In `plugins/CraftMCP/config.yml`:

```yaml title="plugins/CraftMCP/config.yml"
relay:
  url: "ws://127.0.0.1:8787/agent"
  token: "<agentToken>"
```

Then `/craftmcp reload` and `/craftmcp status`. Use `wss://` when the relay is behind HTTPS.

## Connect the AI {#client}

Add the relay as an HTTP MCP server with the client token. For example, in Claude Code:

```bash
claude mcp add --transport http craftmcp http://127.0.0.1:8787/mcp \
  --header "Authorization: Bearer <clientToken>"
```

Clients that only speak stdio can start the relay with `--stdio` instead.

## On the internet {#public}

To reach the relay from elsewhere, put it behind a reverse proxy with HTTPS (Caddy, nginx, Cloudflare Tunnel, ...) and keep both tokens secret. The levels and approvals are enforced by the plugin on each server, whichever relay it connects to.
