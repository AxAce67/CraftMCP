# Ejecutar tu propio relay

El relay es la pieza entre la IA y tus servidores. Puedes usar el alojado en craftmcp.aki.sh o ejecutar el tuyo: es el mismo código abierto.

> Con tu propio relay no hay cuentas, ni panel, ni notificaciones: un token para los servidores y otro para el cliente de IA.

## Arráncalo {#start}

Necesitas Node.js 22 o posterior.

```bash
git clone https://github.com/AxAce67/CraftMCP
cd CraftMCP/relay
pnpm install && pnpm build
node dist/main.js
```

El primer arranque crea `craftmcp-relay.json` con dos tokens y muestra qué poner en cada sitio. Por defecto el relay escucha en `127.0.0.1:8787`.

| Variable de entorno | |
|---|---|
| `CRAFTMCP_HOST`, `CRAFTMCP_PORT` | Dónde escuchar |
| `CRAFTMCP_AGENT_TOKEN` | El token con el que se conectan los servidores |
| `CRAFTMCP_CLIENT_TOKEN` | El token que usa el cliente de IA |
| `CRAFTMCP_TIMEOUT_MS` | Cuánto esperar a una herramienta (120 s por defecto) |

## Conecta un servidor {#server}

En `plugins/CraftMCP/config.yml`:

```yaml title="plugins/CraftMCP/config.yml"
relay:
  url: "ws://127.0.0.1:8787/agent"
  token: "<agentToken>"
```

Después `/craftmcp reload` y `/craftmcp status`. Usa `wss://` cuando el relay esté detrás de HTTPS.

## Conecta la IA {#client}

Añade el relay como servidor MCP HTTP con el token del cliente. Por ejemplo, en Claude Code:

```bash
claude mcp add --transport http craftmcp http://127.0.0.1:8787/mcp \
  --header "Authorization: Bearer <clientToken>"
```

Los clientes que solo hablan stdio pueden arrancar el relay con `--stdio`.

## En internet {#public}

Para llegar al relay desde otros sitios, ponlo detrás de un proxy inverso con HTTPS (Caddy, nginx, Cloudflare Tunnel, ...) y guarda en secreto ambos tokens. Los niveles y las aprobaciones los aplica el plugin de cada servidor, se conecte al relay que se conecte.
