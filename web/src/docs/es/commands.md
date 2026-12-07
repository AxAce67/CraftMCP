# Comandos y permisos

## Comandos {#commands}

`/craftmcp` (o `/cmcp`) funciona en la consola y en el juego.

| Comando | Qué hace | Permiso |
|---|---|---|
| `/craftmcp status` | Si el servidor está conectado, su nombre, el relay y los niveles permitidos | `craftmcp.admin` |
| `/craftmcp pair` | Muestra un código y un enlace para conectar el servidor a tu cuenta | `craftmcp.admin` |
| `/craftmcp approve <número>` | Aprueba una acción pendiente | `craftmcp.approve` |
| `/craftmcp deny <número>` | Rechaza una acción pendiente | `craftmcp.approve` |
| `/craftmcp backup [mundo]` | Hace ahora una copia de los mundos (o de uno) | `craftmcp.admin` |
| `/craftmcp reload` | Vuelve a leer `config.yml` y se reconecta | `craftmcp.admin` |

`/craftmcp` a secas equivale a `/craftmcp status`.

## Permisos {#permissions}

| Permiso | | Por defecto |
|---|---|---|
| `craftmcp.admin` | Estado, conexión y recarga. Incluye `craftmcp.approve` | operadores |
| `craftmcp.approve` | Recibe las preguntas sobre acciones peligrosas y puede responderlas | operadores |

En Velocity no hay operadores: da estos permisos con un plugin de permisos como LuckPerms. La consola siempre puede usar todos los comandos.

## Archivos {#files}

| Ruta | |
|---|---|
| `plugins/CraftMCP/config.yml` | La [configuración](/docs/config) |
| `plugins/CraftMCP/audit.log` | Cada llamada de la IA: hora, app, herramienta, argumentos, resultado |
| `plugins/CraftMCP/backups/` | Los archivos de configuración tal como estaban antes de cada cambio |
| `plugins/CraftMCP/old-jars/` | Los jars de plugins sustituidos por `install_plugin` |
| `backups/worlds/` | Las copias de mundos hechas por `backup_world` |
