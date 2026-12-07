# Héberger son propre relais

Le relais est la partie entre l’IA et vos serveurs. Vous pouvez utiliser celui hébergé sur craftmcp.aki.sh, ou faire tourner le vôtre : c’est le même code open source.

> Avec votre propre relais, il n’y a ni comptes, ni tableau de bord, ni notifications : un jeton pour les serveurs et un pour le client IA.

## Le démarrer {#start}

Il faut Node.js 22 ou plus récent.

```bash
git clone https://github.com/AxAce67/CraftMCP
cd CraftMCP/relay
pnpm install && pnpm build
node dist/main.js
```

Le premier démarrage crée `craftmcp-relay.json` avec deux jetons et indique quoi mettre où. Par défaut, le relais écoute sur `127.0.0.1:8787`.

| Variable d’environnement | |
|---|---|
| `CRAFTMCP_HOST`, `CRAFTMCP_PORT` | Où écouter |
| `CRAFTMCP_AGENT_TOKEN` | Le jeton avec lequel les serveurs se connectent |
| `CRAFTMCP_CLIENT_TOKEN` | Le jeton qu’utilise le client IA |
| `CRAFTMCP_TIMEOUT_MS` | Durée d’attente d’un outil (120 s par défaut) |

## Connecter un serveur {#server}

Dans `plugins/CraftMCP/config.yml` :

```yaml title="plugins/CraftMCP/config.yml"
relay:
  url: "ws://127.0.0.1:8787/agent"
  token: "<agentToken>"
```

Puis `/craftmcp reload` et `/craftmcp status`. Utilisez `wss://` quand le relais est derrière HTTPS.

## Connecter l’IA {#client}

Ajoutez le relais comme serveur MCP HTTP avec le jeton client. Par exemple, dans Claude Code :

```bash
claude mcp add --transport http craftmcp http://127.0.0.1:8787/mcp \
  --header "Authorization: Bearer <clientToken>"
```

Les clients qui ne parlent que stdio peuvent démarrer le relais avec `--stdio`.

## Sur Internet {#public}

Pour joindre le relais depuis ailleurs, placez-le derrière un proxy inverse avec HTTPS (Caddy, nginx, Cloudflare Tunnel, ...) et gardez les deux jetons secrets. Les niveaux et les approbations sont appliqués par le plugin de chaque serveur, quel que soit le relais auquel il se connecte.
