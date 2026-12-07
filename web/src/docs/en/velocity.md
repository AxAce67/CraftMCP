# Velocity networks

On a network, the proxy and each backend server are connected separately. The AI then sees them as separate servers.

## Install {#install}

1. Put `CraftMCP-Velocity-<version>.jar` into the proxy's `plugins/` folder and restart the proxy.
2. Put `CraftMCP-Paper-<version>.jar` into each backend server (Paper, Purpur, Folia) you want the AI to use.
3. Run `/craftmcp pair` on the proxy, and on each backend server.

The proxy's config is `plugins/craftmcp/config.yml` (lower case, unlike Paper).

## What the AI can do on the proxy {#tools}

- `proxy_status`: the proxy's version, memory and players, and for each backend server whether it answers, its version, players and latency.
- `list_players`: players with their server, ping and version.
- `performance`, `profile_server`, `player_info`, `list_plugins`, `plugin_updates`, `install_plugin`, `permissions` (with LuckPerms on the proxy).
- Logs, config files (`velocity.toml` and `plugins/`) and backups, as on Paper.
- `run_command` and `schedule_command` for proxy commands such as `glist` and `send`.

See [Tools](/docs/tools#velocity) for the whole list.

## Approvals on the proxy {#approvals}

Velocity has no operators, so give `craftmcp.approve` with a permission plugin such as LuckPerms:

```
/lpv user Steve permission set craftmcp.approve true
```

The proxy console can always answer. The dangerous commands on the proxy include `shutdown`, `send`, `kick`, `ban`, `server` and `alert`.

## Tips {#tips}

- Use `server-name` in each config so the AI can tell the servers apart (for example `lobby`, `survival`).
- Group them in a [project](/docs/dashboard#projects), and limit which AI apps may use it.
