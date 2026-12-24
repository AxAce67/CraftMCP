# Herramientas

Las herramientas que puede usar la IA y el nivel que necesita cada una. La IA las elige sola; nunca tienes que nombrarlas. Consulta [Niveles y aprobaciones](/docs/levels).

## Estado y lag {#status}

| Herramienta | Qué hace | Nivel |
|---|---|---|
| `server_status` | Versión, TPS y tiempo por tick, memoria, mundos, plugins | read |
| `performance` | Tiempos de los últimos 100 ticks, recolección de basura, CPU, hilos | read |
| `profile_server` | Muestrea el hilo del servidor un rato y enseña a dónde va el tiempo: por plugin, por tipo de trabajo y los métodos más costosos | read |
| `world_stats` | Entidades y entidades de bloque por tipo en cada mundo, los chunks más cargados, ajustes relacionados con el lag | read |
| `world_settings` | Reglas de juego, dificultad, hora, clima, spawn y borde de cada mundo | read |

## Registros {#logs}

| Herramienta | Qué hace | Nivel |
|---|---|---|
| `read_logs` | Líneas recientes del registro; errores y avisos con su traza; búsqueda de texto | read |
| `search_logs` | Busca en los registros de los últimos días, incluidos los archivados `.log.gz` | read |

## Archivos y copias {#files}

| Herramienta | Qué hace | Nivel |
|---|---|---|
| `list_files`, `read_file` | Archivos de configuración de las carpetas permitidas; los secretos se ocultan | read |
| `write_file` | Escribe un archivo de configuración. Antes guarda una copia del anterior; rechaza YAML o JSON no válidos | modify |
| `list_backups`, `restore_backup` | Las copias hechas antes de cada cambio, y deshacer un cambio | read / modify |

Qué archivos se permiten se define en [Configuración](/docs/config#files).

## Mundos {#worlds}

| Herramienta | Qué hace | Nivel |
|---|---|---|
| `backup_world`, `list_world_backups` | Comprime un mundo en zip con el servidor en marcha. Se guardan las 5 más recientes de cada mundo, y también puede hacerse cada día ([Configuración](/docs/config#worlds)) | modify / read |
| `restore_world` | Devuelve un mundo al estado de una copia, o solo una zona de él | dangerous |
| `cancel_world_restore` | Cancela una restauración que aún no se ha hecho | modify |
| `world_rule` | Cambia la hora o el clima; o la dificultad, una regla del juego o el borde del mundo | command / dangerous |

Un mundo en uso no se puede cambiar, así que `restore_world` programa la restauración y esta se hace en el siguiente arranque del servidor, antes de cargar los mundos. Después la IA suele programar un reinicio con aviso. Con una zona, se restauran archivos de región completos (512 × 512 bloques) y el resto del mundo queda como está. El mundo tal como estaba se guarda en `backups/worlds/replaced`, así que una restauración se puede deshacer a mano.

## Jugadores {#players}

| Herramienta | Qué hace | Nivel |
|---|---|---|
| `list_players` | Jugadores en línea | read |
| `player_info` | Un jugador, en línea o no: última conexión, tiempo de juego, operador, lista blanca, baneo, posición, vida | read |
| `access_lists` | La lista blanca, los operadores y los baneos | read |
| `player_inventory` | Lo que lleva un jugador en línea y su cofre de ender | read |
| `message_players` | Envía un mensaje de chat a todos o a un jugador | command |
| `give_item` | Da un objeto a un jugador conectado | command |
| `teleport_player` | Lleva a un jugador conectado junto a otro jugador o a unas coordenadas | command |
| `moderate_player` | Avisa, expulsa, banea (por un tiempo o para siempre) o desbanea a un jugador | command (aviso) / dangerous |

## Plugins {#plugins}

| Herramienta | Qué hace | Nivel |
|---|---|---|
| `list_plugins` | Plugins instalados; de uno, sus detalles, comandos y permisos | read |
| `plugin_updates` | Versiones nuevas de los plugins instalados en [CraftShelf](https://shelf.aki.sh) y Modrinth. Solo se envían los hashes de los jars, a Modrinth | read |
| `install_plugin` | Instala o actualiza un plugin desde CraftShelf o Modrinth. La descarga se comprueba con su hash, el jar antiguo se mueve a `plugins/CraftMCP/old-jars` y el cambio se aplica en el siguiente reinicio | dangerous |
| `update_craftmcp` | Actualiza el propio CraftMCP desde sus versiones en GitHub, en Paper, Velocity, Fabric y NeoForge. El jar se comprueba con los SHA-256 de la versión, el jar antiguo pasa a `old-jars` y se aplica en el siguiente reinicio. Con `check`, solo dice si hay una versión más nueva | dangerous (read con `check`) |

## Comandos {#commands}

| Herramienta | Qué hace | Nivel |
|---|---|---|
| `run_command` | Un comando de consola, con su salida | command / dangerous |
| `schedule_command` | Ejecuta un comando más tarde o cada pocos minutos, avisando antes a los jugadores (por ejemplo, un reinicio en 10 minutos) | command / dangerous |
| `list_scheduled`, `cancel_scheduled` | Los comandos programados, y cancelar uno | read / command |

Un comando es peligroso cuando está en la [lista de peligrosos](/docs/config#commands). Los comandos programados se guardan y vuelven tras un reinicio; uno de una sola vez cuya hora pasó con el servidor apagado se descarta. Se pueden programar 20 como máximo, y las repeticiones van separadas al menos 5 minutos.

## Con otros plugins {#integrations}

Solo aparecen cuando el plugin está instalado.

| Herramienta | Necesita | Qué hace | Nivel |
|---|---|---|---|
| `block_history` | CoreProtect | Quién rompió, colocó o usó qué bloques, dónde y cuándo | read |
| `permissions` | LuckPerms | Grupos y tracks, los permisos y miembros de un grupo, los grupos de un jugador y si un jugador tiene un permiso | read |

Sin CoreProtect, `block_history` lee el [registro de bloques](/docs/config#block-log) propio de CraftMCP, así que funciona en cualquier servidor, también en Fabric y NeoForge.

La IA también puede usar cualquier plugin a través de sus comandos (`run_command`) y sus archivos de configuración (`read_file`, `write_file`).

## En Fabric y NeoForge {#mods}

Las mismas herramientas que en Paper, con mods en lugar de plugins: `list_mods`, `mod_updates` e `install_mod` (desde CraftShelf o Modrinth). Consulta [Servidores Fabric y NeoForge](/docs/fabric).

## En Velocity {#velocity}

El proxy tiene las mismas herramientas de registros, archivos y copias, y además:

| Herramienta | Qué hace | Nivel |
|---|---|---|
| `proxy_status` | Versión, memoria y jugadores del proxy; para cada servidor de detrás si responde, su versión, jugadores y latencia | read |
| `list_players` | Jugadores del proxy con su servidor, ping y versión | read |
| `player_info` | Un jugador: servidor, conexión y si tiene un permiso | read |
| `list_plugins` | Los plugins del proxy y sus dependencias | read |
| `plugin_updates`, `install_plugin` | Actualizaciones de los plugins del proxy en CraftShelf y Modrinth, e instalarlas | read / dangerous |
| `permissions` | Con LuckPerms en el proxy | read |
| `run_command`, `schedule_command` | Comandos del proxy como `glist` y `send` | command / dangerous |
| `message_players` | Mensajes de chat a todos, a los jugadores de un servidor, o a un jugador | command |
| `send_players` | Lleva a un jugador, o a todos los de un servidor, a otro servidor | command / dangerous |
| `kick_player` | Desconecta a un jugador del proxy | dangerous |
| `performance` | Memoria, recolección de basura, carga de CPU, hilos y tiempo activo del proxy | read |
| `profile_server` | Muestrea los hilos de red y de eventos del proxy y muestra el tiempo que toma cada plugin | read |
