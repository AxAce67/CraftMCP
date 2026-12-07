# Rodar seu próprio relay

O relay é a parte entre a IA e seus servidores. Você pode usar o hospedado em craftmcp.aki.sh ou rodar o seu: é o mesmo código aberto.

> Com seu próprio relay não há contas, painel nem notificações: um token para os servidores e outro para o cliente de IA.

## Inicie {#start}

Você precisa do Node.js 22 ou posterior.

```bash
git clone https://github.com/AxAce67/CraftMCP
cd CraftMCP/relay
pnpm install && pnpm build
node dist/main.js
```

A primeira inicialização cria `craftmcp-relay.json` com dois tokens e mostra o que colocar onde. Por padrão, o relay escuta em `127.0.0.1:8787`.

| Variável de ambiente | |
|---|---|
| `CRAFTMCP_HOST`, `CRAFTMCP_PORT` | Onde escutar |
| `CRAFTMCP_AGENT_TOKEN` | O token com que os servidores se conectam |
| `CRAFTMCP_CLIENT_TOKEN` | O token que o cliente de IA usa |
| `CRAFTMCP_TIMEOUT_MS` | Quanto esperar por uma ferramenta (padrão 120 s) |

## Conecte um servidor {#server}

Em `plugins/CraftMCP/config.yml`:

```yaml title="plugins/CraftMCP/config.yml"
relay:
  url: "ws://127.0.0.1:8787/agent"
  token: "<agentToken>"
```

Depois `/craftmcp reload` e `/craftmcp status`. Use `wss://` quando o relay estiver atrás de HTTPS.

## Conecte a IA {#client}

Adicione o relay como servidor MCP HTTP com o token do cliente. Por exemplo, no Claude Code:

```bash
claude mcp add --transport http craftmcp http://127.0.0.1:8787/mcp \
  --header "Authorization: Bearer <clientToken>"
```

Clientes que só falam stdio podem iniciar o relay com `--stdio`.

## Na internet {#public}

Para acessar o relay de outros lugares, coloque-o atrás de um proxy reverso com HTTPS (Caddy, nginx, Cloudflare Tunnel, ...) e mantenha os dois tokens em segredo. Os níveis e as aprovações são aplicados pelo plugin de cada servidor, seja qual for o relay a que ele se conecte.
