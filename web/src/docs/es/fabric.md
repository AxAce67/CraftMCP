# Servidores Fabric

CraftMCP también existe como mod de servidor para Fabric. Se conecta igual que el plugin de Paper y mantiene la misma seguridad: niveles, aprobaciones, el registro de acciones y copias antes de cada cambio.

## Instalación {#install}

1. Necesitas un servidor Fabric para Minecraft 26.3, [Fabric API](https://modrinth.com/mod/fabric-api) y Java 25.
2. Pon `CraftMCP-Fabric-<versión>.jar` y Fabric API en `mods/` y reinicia el servidor.
3. Ejecuta `/craftmcp pair` en la consola o en el juego y abre el enlace que muestra.

La configuración está en `config/craftmcp/config.yml`. Los ajustes son los mismos que en Paper ([Configuración](/docs/config)); los archivos que la IA puede usar son, por defecto, `config/` y `server.properties`.

## Comandos y aprobaciones {#commands}

`/craftmcp` (o `/cmcp`) es para operadores de nivel 4: `status`, `pair`, `backup`, `reload`. Los operadores de nivel 3 o más pueden responder a las aprobaciones en el juego con los botones, o con `/craftmcp approve <id>` y `/craftmcp deny <id>`. La consola siempre puede responder.

## Lo que puede hacer la IA {#tools}

- `server_status`, `performance`, `list_players`, `list_mods`, `access_lists`
- `run_command` y `schedule_command`, con los mismos comandos peligrosos que en Paper
- `message_players`, `give_item`, `teleport_player`, `moderate_player`, `world_rule`
- Copias de los mundos: `backup_world`, `list_world_backups`, `restore_world`, `cancel_world_restore`, y copias en almacenamiento compatible con S3
- Registros, archivos de configuración y sus copias, y `permissions` si está LuckPerms

## Diferencias con Paper {#differences}

- Un mundo de Fabric es una sola carpeta con todas las dimensiones, así que la copia contiene el mundo entero y solo se puede restaurar el mundo entero (no una zona).
- Los baneos son permanentes; en Fabric `moderate_player` no tiene límite de tiempo.
- No hay herramientas de plugins (`list_plugins`, `install_plugin`), y aún no hay `world_stats`, `profile_server`, `player_info`, `player_inventory` ni `block_history`.
- Las acciones en el juego usan los comandos vanilla, así que responden como esos comandos.
