# Servidores Fabric y NeoForge

CraftMCP también existe como mod de servidor para Fabric y para NeoForge. Se conecta igual que el plugin de Paper, ofrece las mismas herramientas y mantiene la misma seguridad: niveles, aprobaciones, el registro de acciones y copias antes de cada cambio.

## Instalación {#install}

1. Necesitas un servidor Fabric con [Fabric API](https://modrinth.com/mod/fabric-api), o un servidor NeoForge, para Minecraft 1.21.1 – 26.4.1 (NeoForge: hasta la 26.3). Minecraft 1.21.x necesita Java 21 o posterior; 26.x necesita Java 25.
2. En la [página de descarga](/download), elige tu loader y tu versión de Minecraft: `CraftMCP-Fabric-<versión>+<minecraft>.jar` o `CraftMCP-NeoForge-<versión>+<minecraft>.jar`. Ponlo en `mods/` (con Fabric API en Fabric) y reinicia el servidor.
3. Ejecuta `/craftmcp pair` en la consola o en el juego y abre el enlace que muestra.

La configuración está en `config/craftmcp/config.yml`. Los ajustes son los mismos que en Paper ([Configuración](/docs/config)); los archivos que la IA puede usar son `config/` y `server.properties` por defecto.

## Comandos y aprobaciones {#commands}

`/craftmcp` (o `/cmcp`) es para operadores de nivel 4: `status`, `pair`, `backup`, `reload`. Los operadores de nivel 3 o más pueden responder a las aprobaciones en el juego con los botones, o con `/craftmcp approve <id>` y `/craftmcp deny <id>`. La consola siempre puede responder.

## Lo que puede hacer la IA {#tools}

Las mismas [herramientas](/docs/tools) que en Paper, con mods en lugar de plugins:

- `list_mods`: todos los mods, o un mod con su descripción, autores, dependencias, jar y archivos de configuración.
- `mod_updates` e `install_mod`: versiones nuevas en CraftShelf y Modrinth para este loader y esta versión de Minecraft, y su instalación (el jar antiguo se mueve a `config/craftmcp/old-jars`).
- `profile_server` muestra el tiempo que toma cada mod.
- `block_history` lee el [registro de bloques](/docs/config#block-log) propio de CraftMCP, ya que CoreProtect no existe para mods.

## Diferencias con Paper {#differences}

- Un mundo es una carpeta con todas sus dimensiones, así que una copia guarda el mundo entero. Aun así se puede restaurar un área en una dimensión (`dimension`, p. ej. `the_nether`).
- Las reglas del juego tienen los nombres de la versión de Minecraft: `keepInventory` antes de 1.21.11, `keep_inventory` desde 1.21.11.
- Las acciones en el juego usan los comandos vanilla, así que responden como esos comandos.
