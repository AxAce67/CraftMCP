# リレーを自分で動かす

リレーは、AI とサーバーの間をつなぐ部分です。craftmcp.aki.sh のホスティング版を使うほか、同じオープンソースのコードを自分で動かすこともできます。

> 自分で動かすリレーには、アカウント・ダッシュボード・通知がありません。サーバー用と AI クライアント用のトークンが 1 つずつあるだけです。

## 起動する {#start}

Node.js 22 以降が必要です。

```bash
git clone https://github.com/AxAce67/CraftMCP
cd CraftMCP/relay
pnpm install && pnpm build
node dist/main.js
```

初回の起動で、2 つのトークンが入った `craftmcp-relay.json` ができ、何をどこに書くかが表示されます。最初は `127.0.0.1:8787` で待ち受けます。

| 環境変数 | |
|---|---|
| `CRAFTMCP_HOST`、`CRAFTMCP_PORT` | 待ち受ける場所 |
| `CRAFTMCP_AGENT_TOKEN` | サーバーがつなぐときのトークン |
| `CRAFTMCP_CLIENT_TOKEN` | AI クライアントが使うトークン |
| `CRAFTMCP_TIMEOUT_MS` | ツールの返事を待つ時間（最初は 120 秒） |

## サーバーをつなぐ {#server}

`plugins/CraftMCP/config.yml` に書きます。

```yaml title="plugins/CraftMCP/config.yml"
relay:
  url: "ws://127.0.0.1:8787/agent"
  token: "<agentToken>"
```

`/craftmcp reload` と `/craftmcp status` を実行します。リレーを HTTPS の後ろに置くときは `wss://` を使います。

## AI をつなぐ {#client}

クライアントのトークンを付けて、HTTP の MCP サーバーとして追加します。たとえば Claude Code では次のとおりです。

```bash
claude mcp add --transport http craftmcp http://127.0.0.1:8787/mcp \
  --header "Authorization: Bearer <clientToken>"
```

stdio しか使えないクライアントでは、代わりに `--stdio` を付けてリレーを起動します。

## インターネットに出す {#public}

ほかの場所からリレーに届くようにするには、HTTPS のリバースプロキシ（Caddy、nginx、Cloudflare Tunnel など）の後ろに置き、2 つのトークンを秘密にしてください。権限と承認は、どのリレーにつないでも各サーバーのプラグインが守ります。
