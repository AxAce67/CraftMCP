## 0.5.2

### Correcciones

- Se incluyó la licencia de bStats en los archivos jar de Paper y Velocity

## 0.5.1

### Corregido

- Al restaurar dos mundos con nombres de carpeta parecidos, una copia del mundo original podía sobrescribir la otra
- Si se interrumpía una restauración, el servidor podía repetir una ya terminada o arrancar sin uno de los mundos
- Al reutilizar un número de aprobación, la nueva solicitud podía caducar al vencer el plazo de la anterior

## 0.5.0

### Añadido

- Fabric funciona en todas las versiones de Minecraft de la 1.21.1 a la 26.4.1, y NeoForge de la 1.21.1 a la 26.3. Son nuevas de la 1.21.2 a la 1.21.10, la 26.1 y la 26.1.1, y en Fabric la 26.4 y la 26.4.1

## 0.4.9

### Corregido

- Una copia de seguridad del mundo podía incluir un archivo que el servidor aún estaba escribiendo, y ese archivo no se podía leer después de restaurarla

## 0.4.8

### Añadido

- `plugin_updates` e `install_plugin` también buscan e instalan plugins desde CraftShelf (shelf.aki.sh). En Fabric y NeoForge lo hacen `mod_updates` e `install_mod`

### Cambiado

- Lo que está en CraftShelf y en Modrinth se toma de CraftShelf

### Corregido

- `/craftmcp reload` con un error en `config.yml` cortaba la conexión
- En Paper, `/craftmcp pair` con un error en `config.yml` sobrescribía el archivo
- En Fabric y NeoForge, un error en `config.yml` podía impedir que arrancara el servidor

## 0.4.7

### Cambiado

- Nuevo aspecto del chat: una marca muestra si algo funcionó, `/craftmcp status` y la ayuda se leen mejor, y se puede hacer clic en los comandos
- La ayuda en Velocity ya no muestra `backup`, que solo existe en los servidores

## 0.4.6

### Cambiado

- Cambiar `spigot.yml` y `config/paper-global.yml` ahora necesita aprobación
- Las solicitudes muestran todo lo que pidió la IA y siempre el archivo o plugin real. Se rechaza un baneo de duración poco clara
- Los servidores nuevos también preguntan antes de `worldborder set`, `fillbiome`, `place`, `damage` y algunos más. En los existentes, añádelos a `commands.dangerous` en `config.yml`
- Un `max-mode` desconocido ahora equivale a `mode`, no a `full`

### Corregido

- La IA podía aprobar sus propias solicitudes leyendo el número en el registro del servidor. Actualiza si usas el modo Automático
- `return run`, los alias de `commands.yml` y otros nombres de un comando esquivaban la comprobación que pide tu aprobación. Los mensajes que ejecutan un comando al pulsarlos y los bloques de comandos también la piden
- Si la conexión se cortaba sin aviso, el plugin no lo notaba. Ahora se reconecta en unos dos minutos. Dos servidores con el mismo token (una carpeta copiada) ya no se expulsan sin parar
- `read_logs` no podía leer un registro con caracteres dañados, y la búsqueda mostraba errores sin relación
- Algunas aplicaciones de IA aparecían como "unknown client"

## 0.4.5

### Añadido

- Las versiones de Paper y Velocity envían estadísticas de uso anónimas a bStats. Se desactiva en `plugins/bStats/config.yml` (en Velocity, `config.txt`)

### Corregido

- Algunas formas de escribir un comando de consola esquivaban la comprobación que pide tu aprobación o rechaza el comando. Los comandos programados se comprueban igual y no se ejecutan en el modo Solo mirar
- Algunas contraseñas, tokens y direcciones de webhook de los archivos de configuración no se ocultaban a la IA
- La copia de seguridad de un mundo ahora avisa si no pudo leer algún archivo, y al borrar copias antiguas solo se eliminan las creadas por CraftMCP
- Si la restauración de una zona falla a medias, el mundo vuelve a como estaba. También se restauran los chunks grandes guardados en archivos propios
- Una conexión defectuosa podía detener el relay para todos. Si usas tu propio relay, actualízalo

## 0.4.4

Las copias hechas en 26.1 o posteriores antes de esta versión solo contienen el Overworld. Haz una nueva copia tras actualizar.

### Corregido

- En Paper 26.1 y posteriores, las copias de seguridad del mundo solo guardaban el terreno del Overworld. Desde 26.1, el Nether, el End, `level.dat` y los datos de los jugadores están dentro de la carpeta del mundo y quedaban fuera, así que una restauración no los recuperaba. Ahora toda la carpeta del mundo se guarda y se restaura de una vez, y la restauración de una zona indica su dimensión (p. ej. `world_nether`)

## 0.4.3

El relay ya no ejecuta `update_craftmcp` de 0.4.1 y 0.4.2. Sustituye esos jars a mano una vez; desde 0.4.3 el botón de actualizar funciona.

### Corregido

- En Paper y Velocity, `update_craftmcp` (el botón de actualizar del panel) movía el jar antiguo y luego fallaba antes de poner el nuevo, dejando el servidor sin CraftMCP. `install_plugin` podía perder el jar de un plugin del mismo modo al actualizarlo. Ahora el cambio de jar es todo o nada: si algo falla, el jar antiguo vuelve a su sitio

## 0.4.2

El Acceso total se puede elegir directamente en el panel.

### Cambiado

- `max-mode` ahora es `full` por defecto. Al elegir Acceso total se pide una confirmación y volver a demostrar que eres tú, con una llave de acceso o un código por correo
- Al activar el Acceso total se envía un correo a la dirección de tu cuenta, sin importar las demás opciones de notificación
- Los servidores existentes tienen `max-mode: auto` en su `config.yml`. Para elegir Acceso total en el panel, cámbialo a `full` y ejecuta `/craftmcp reload`
- El panel muestra al momento, sin recargar, los servidores que se conectan o desconectan, los cambios de modo y las aprobaciones. Tiempos como «hace 5 segundos» se siguen actualizando

## 0.4.1

Actualiza CraftMCP desde el panel o pidiéndoselo a la IA.

### Añadido

- Nueva herramienta `update_craftmcp`: CraftMCP se actualiza a sí mismo desde sus versiones en GitHub, en Paper, Velocity, Fabric y NeoForge. Elige el jar del servidor (y, en los mods, su versión de Minecraft), lo comprueba con los SHA-256 de la versión y mueve el jar antiguo a `old-jars`. Necesita aprobación como instalar un plugin y se aplica en el siguiente reinicio
- El panel avisa cuando sale un CraftMCP más nuevo, en la lista de servidores y en la página del servidor, con un botón para actualizar

## 0.4.0

Elige en el panel, para cada servidor, con cuánta libertad actúa la IA.

### Añadido

- Cuatro modos: Solo mirar, Preguntar antes, Automático y Acceso total. Preguntar antes, el predeterminado, deja que la IA edite archivos de configuración por su cuenta y espera tu aprobación antes de comandos de consola y acciones peligrosas. Automático solo espera en las acciones peligrosas. Acceso total no pregunta nada
- Elige el modo en la página del servidor en el panel. Se aplica al instante, sin reiniciar ni editar archivos
- El panel puede elegir hasta `max-mode` en el `config.yml` del servidor, `auto` por defecto. El Acceso total requiere subirlo en el propio servidor, así que quien se haga con tu cuenta de CraftMCP no puede dar vía libre a la IA

### Cambiado

- `allowed-levels` se sustituye por `mode`. Las configuraciones antiguas siguen funcionando: `[read]` pasa a Solo mirar, `[read, modify]` a Preguntar antes, y una lista con `command` a Automático
- Opciones como `force-key-authentication = true` o una clave que nombra un archivo ya no se ocultan a la IA como secretos. Palabras como `author` tampoco cuentan ya como secretos
- El panel es más fácil de recorrer. La página de un servidor se divide en pestañas (Resumen, Mundos, Actividad, Herramientas, Ajustes). Lo que la IA está haciendo ahora pasa a Actividad, y el historial de allí, la pestaña Actividad del servidor y las cifras de la lista de servidores se actualizan sin recargar. La URL del servidor MCP está en Apps de IA, y en la lista de servidores solo hasta que conectes una app de IA

## 0.3.2

Mira lo que cambia un archivo antes de aprobarlo.

### Añadido

- Cuando la IA quiere cambiar un archivo de configuración que necesita aprobación, la página Aprobaciones del panel muestra las líneas que cambian (un diff): las quitadas en rojo y las añadidas en verde. Las contraseñas y otros valores secretos siguen ocultos, igual que para la IA
- En el juego y en la consola, la solicitud indica el archivo y cuántas líneas cambian, por ejemplo `write_file server.properties (+2 -2 lines)`

## 0.3.1

Correcciones de seguridad. Actualiza cuando puedas.

### Cambiado

- Escribir los archivos que deciden permisos y acceso ahora necesita el nivel `dangerous` y la aprobación de un admin cada vez, aunque `modify` esté permitido: `server.properties`, `permissions.yml`, `commands.yml`, `bukkit.yml`, `ops.json`, `whitelist.json`, `velocity.toml` y las carpetas de LuckPerms, Essentials, GroupManager, Geyser, Floodgate y plugins parecidos. Antes la IA podía cambiarlos solo con `modify`, por ejemplo para que cualquiera pudiera usar `op`
- `op`, `deop`, `stop`, `execute`, `function`, `schedule`, `sudo`, `lp`, `lpv`, `lpb`, `shutdown`, `end`, `velocity reload` y algunos más siempre necesitan aprobación, aunque `commands.dangerous` de un `config.yml` antiguo no los incluya
- Las solicitudes de aprobación de cambios en archivos muestran la ruta y el tamaño en lugar del archivo entero

### Corregido

- Ya no se puede escribir un archivo en carpetas que aún no existen a través de un enlace simbólico que lleve fuera de la carpeta del servidor

## 0.3.0

Las mismas herramientas en todas partes.

### Añadido

- Soporte para NeoForge: un mod solo para el servidor, como el de Fabric
- Fabric y NeoForge funcionan ahora en Minecraft 1.21.1, 1.21.11, 26.1.2, 26.2 y 26.3, con un jar por versión (`CraftMCP-Fabric-0.3.0+1.21.1.jar`, ...). La página de descargas pregunta la versión de Minecraft
- Los mods tienen las mismas herramientas que Paper: `world_stats`, `world_settings`, `profile_server` (tiempo por mod), `player_info`, `player_inventory`, `block_history`, `list_mods` con detalles, `mod_updates` e `install_mod` desde Modrinth, baneos que terminan tras unos minutos y restauración de áreas en una dimensión (`dimension`)
- `block_history` funciona sin CoreProtect: CraftMCP guarda su propio registro de bloques (quién rompió, colocó o usó qué bloques), un archivo por día durante 30 días por defecto (`block-log` en `config.yml`). Con CoreProtect instalado, se usa CoreProtect como antes
- Velocity: `performance` (memoria, recolección de basura, CPU e hilos del proxy) y `profile_server` (tiempo por plugin en los hilos de red y de eventos del proxy)
- `/download/fabric/<minecraft>` y `/download/neoforge/<minecraft>` enlazan al jar más reciente para una versión de Minecraft

## 0.2.0

Mundos y juego.

### Añadido

- `restore_world`: devuelve un mundo a una copia de seguridad, o solo un área (archivos de región completos). La restauración se programa con el servidor en marcha y se hace en el siguiente arranque, antes de cargar los mundos; el mundo anterior se guarda en `backups/worlds/replaced`. Requiere aprobación. `cancel_world_restore` cancela una restauración programada
- Copias de seguridad diarias de mundos: `world-backups.daily-at` en `config.yml` (por ejemplo `"04:00"`), con `world-backups.keep` y `world-backups.worlds`. `/craftmcp backup [world]` hace una copia ahora
- Nuevas herramientas para el juego: `message_players`, `give_item`, `teleport_player`, `moderate_player` (advertir, expulsar, banear por un tiempo o para siempre, desbanear) y `world_rule` (hora, clima, dificultad, reglas del juego y borde del mundo). Expulsiones, baneos, dificultad, reglas del juego y el borde requieren aprobación
- `/craftmcp status` muestra una restauración de mundo programada
- Velocity: `message_players` (todos, un servidor backend o un jugador), `send_players` (un jugador, o todos los de un servidor; requiere aprobación) y `kick_player`
- Soporte para Fabric: un mod de servidor para Minecraft 26.3 (con Fabric API, Java 25). Estado, rendimiento, jugadores, mods, listas de acceso, consola y comandos programados, acciones en el juego, copias y restauraciones de mundos (mundos completos), copias en S3, archivos y registros, con los mismos niveles, aprobaciones y registro de auditoría. `/craftmcp` en el juego y en la consola
- Soporte para Folia: el plugin de Paper también funciona en Folia. Lo que afecta a un jugador se ejecuta en su región, `performance` muestra el TPS de cada región y `profile_server` muestrea los hilos de región. Folia no puede guardar un mundo a petición, así que una copia de seguridad allí contiene lo último que se guardó automáticamente
- Las copias de seguridad de mundos también se pueden copiar a almacenamiento compatible con S3 (AWS S3, Cloudflare R2, Backblaze B2, Wasabi, MinIO, ...), con su propio número de copias; `restore_world` lista y descarga las copias que solo están en el almacenamiento
- Panel: una vista en vivo de las llamadas de la IA mientras se ejecutan (resumen y cada servidor), y copias de seguridad de mundos en la página de cada servidor: copiar ahora, restaurar un mundo (con aprobación allí mismo o en el juego) y cancelar una restauración programada

### Cambiado

- Los comandos programados se guardan y vuelven tras un reinicio. Un comando de una sola vez cuya hora pasó con el servidor apagado se descarta; uno repetido pasa a su siguiente hora
- La IA nunca puede leer `plugins/CraftMCP/`, aunque se cambie la lista de denegados de la configuración
- El nivel base de `world_rule`, `moderate_player` y `send_players` es ahora command, así que un servidor que permite comandos pero no acciones peligrosas puede usar sus partes inofensivas

### Corregido

- En Velocity, `list_players` no podía filtrar por servidor, porque el relay usa el argumento `server` para elegir el servidor de Minecraft. El filtro se llama ahora `backend`

## 0.1.0

La primera versión.

### Añadido

- Plugins para Paper, Purpur (1.20.6 – 26.x) y Velocity (3.4+) que conectan tu servidor a CraftMCP, sin abrir puertos
- Herramientas para la IA: estado y registros del servidor, un perfilador de pilas para el lag, jugadores y sus inventarios, ajustes del mundo, archivos de configuración (con una copia antes de cada cambio), comandos de consola y comandos programados con cuenta atrás
- Plugins: buscar actualizaciones en Modrinth e instalarlas, con aprobación
- Con CoreProtect: quién cambió un bloque. Con LuckPerms: grupos y permisos
- Copias de seguridad de mundos en archivos zip
- Cuatro niveles (read, modify, command, dangerous), definidos en `plugins/CraftMCP/config.yml`. Los comandos peligrosos esperan aprobación en el juego, en la consola o en el panel
