# Redes con Velocity

En una red, el proxy y cada servidor de detrás se conectan por separado. La IA los ve como servidores distintos.

## Instalación {#install}

1. Pon `CraftMCP-Velocity-<versión>.jar` en la carpeta `plugins/` del proxy y reinícialo.
2. Pon `CraftMCP-Paper-<versión>.jar` en cada servidor de detrás (Paper, Purpur, Folia) que quieras que use la IA.
3. Ejecuta `/craftmcp pair` en el proxy y en cada servidor de detrás.

La configuración del proxy es `plugins/craftmcp/config.yml` (en minúsculas, a diferencia de Paper).

## Qué puede hacer la IA en el proxy {#tools}

- `proxy_status`: versión, memoria y jugadores del proxy, y para cada servidor de detrás si responde, su versión, jugadores y latencia.
- `list_players`: jugadores con su servidor, ping y versión.
- `performance`, `profile_server`, `player_info`, `list_plugins`, `plugin_updates`, `install_plugin`, `permissions` (con LuckPerms en el proxy).
- Registros, archivos de configuración (`velocity.toml` y `plugins/`) y copias, igual que en Paper.
- `run_command` y `schedule_command` para comandos del proxy como `glist` y `send`.

Consulta [Herramientas](/docs/tools#velocity) para la lista completa.

## Aprobaciones en el proxy {#approvals}

Velocity no tiene operadores, así que da `craftmcp.approve` con un plugin de permisos como LuckPerms:

```
/lpv user Steve permission set craftmcp.approve true
```

La consola del proxy siempre puede responder. Entre los comandos peligrosos del proxy están `shutdown`, `send`, `kick`, `ban`, `server` y `alert`.

## Consejos {#tips}

- Usa `server-name` en cada configuración para que la IA distinga los servidores (por ejemplo `lobby`, `survival`).
- Agrúpalos en un [proyecto](/docs/dashboard#projects) y limita qué apps de IA pueden usarlo.
