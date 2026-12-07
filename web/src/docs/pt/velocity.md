# Redes com Velocity

Em uma rede, o proxy e cada servidor por trás dele são conectados separadamente. A IA os vê como servidores diferentes.

## Instalação {#install}

1. Coloque `CraftMCP-Velocity-<versão>.jar` na pasta `plugins/` do proxy e reinicie-o.
2. Coloque `CraftMCP-Paper-<versão>.jar` em cada servidor por trás (Paper, Purpur, Folia) que você quer que a IA use.
3. Execute `/craftmcp pair` no proxy e em cada servidor por trás.

A configuração do proxy é `plugins/craftmcp/config.yml` (em minúsculas, diferente do Paper).

## O que a IA pode fazer no proxy {#tools}

- `proxy_status`: versão, memória e jogadores do proxy, e para cada servidor por trás se responde, sua versão, jogadores e latência.
- `list_players`: jogadores com seu servidor, ping e versão.
- `performance`, `profile_server`, `player_info`, `list_plugins`, `plugin_updates`, `install_plugin`, `permissions` (com LuckPerms no proxy).
- Logs, arquivos de configuração (`velocity.toml` e `plugins/`) e backups, como no Paper.
- `run_command` e `schedule_command` para comandos do proxy como `glist` e `send`.

Veja [Ferramentas](/docs/tools#velocity) para a lista completa.

## Aprovações no proxy {#approvals}

O Velocity não tem operadores, então dê `craftmcp.approve` com um plugin de permissões como o LuckPerms:

```
/lpv user Steve permission set craftmcp.approve true
```

O console do proxy sempre pode responder. Os comandos perigosos do proxy incluem `shutdown`, `send`, `kick`, `ban`, `server` e `alert`.

## Dicas {#tips}

- Use `server-name` em cada configuração para a IA distinguir os servidores (por exemplo `lobby`, `survival`).
- Agrupe-os em um [projeto](/docs/dashboard#projects) e limite quais apps de IA podem usá-lo.
