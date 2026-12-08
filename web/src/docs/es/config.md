# Configuración

Todas las opciones están en `plugins/CraftMCP/config.yml` (en Velocity, `plugins/craftmcp/config.yml`). Tras un cambio, ejecuta `/craftmcp reload`.

## Conexión {#connection}

```yaml
relay:
  url: "wss://craftmcp.aki.sh/agent"
  token: ""
server-name: ""
```

| Opción | |
|---|---|
| `relay.url` | A dónde se conecta el servidor. Cámbiala solo si [ejecutas tu propio relay](/docs/self-hosting) |
| `relay.token` | Lo rellena `/craftmcp pair`. Mantenlo en secreto: permite conectar un servidor como si fuera tuyo |
| `server-name` | El nombre que ve la IA. Vacío: el nombre de la carpeta del servidor |

## Modo {#levels}

```yaml
mode: ask
max-mode: full
calls-per-minute: 60
```

| Opción | |
|---|---|
| `mode` | `read`, `ask`, `auto` o `full`. Se usa hasta que elijas un modo en el panel, y siempre con un [relay propio](/docs/self-hosting). Consulta [Niveles y aprobaciones](/docs/levels#modes) |
| `max-mode` | El modo más alto que puede elegir el panel |
| `calls-per-minute` | Como mucho estas acciones de la IA por minuto |

Si falta `mode`, se sigue leyendo el antiguo `allowed-levels`.

## Archivos {#files}

```yaml
files:
  allowed:
    - plugins/
    - config/
    - server.properties
    - bukkit.yml
    - spigot.yml
    - commands.yml
    - permissions.yml
    - help.yml
  denied:
    - plugins/CraftMCP/
    - plugins/.paper-remapped/
  max-size-kb: 512
```

| Opción | |
|---|---|
| `files.allowed` | Rutas que la IA puede leer y escribir. Las carpetas terminan en `/`. Solo archivos de configuración (`.yml`, `.properties`, `.json`, `.toml`, ...) |
| `files.denied` | Nunca, aunque estén dentro de una carpeta permitida |
| `files.max-size-kb` | Los archivos más grandes no se abren |

> Pongas lo que pongas aquí, la IA nunca puede salir de la carpeta del servidor, seguir enlaces ni abrir jars o mundos.

## Comandos {#commands}

```yaml
commands:
  dangerous: [op, deop, stop, restart, reload, ...]
  output-ticks: 10
```

| Opción | |
|---|---|
| `commands.dangerous` | Comandos que necesitan aprobación. También cubre los espacios de nombres (`minecraft:op`). `"co rollback"` significa el comando `co` con `rollback` como primer argumento |
| `commands.output-ticks` | Cuánto tiempo se recoge la salida de un comando, en ticks (1 tick = 50 ms) |

La lista por defecto en Paper: `op`, `deop`, `stop`, `restart`, `reload`, `rl`, `ban`, `ban-ip`, `pardon`, `pardon-ip`, `kick`, `whitelist`, `save-off`, `kill`, `clear`, `fill`, `clone`, `setblock`, `execute`, `lp`, `luckperms`, `pex`, `permissions`, `plugman`, `worldedit`, `we`, `mv`, `multiverse-core`, `difficulty`, `gamerule`, `transfer`, y los comandos de reversión, restauración, purga y deshacer de CoreProtect (`co`, `core`, `coreprotect`).

En Velocity: `shutdown`, `end`, `stop`, `velocity`, `send`, `kick`, `ban`, `tempban`, `ipban`, `unban`, `lpv`, `luckpermsvelocity`, `lp`, `luckperms`, `plugman`, `alert`, `server`.

## Aprobaciones y copias {#approval}

```yaml
approval:
  timeout-seconds: 90
backups:
  keep: 100
language: auto
```

| Opción | |
|---|---|
| `approval.timeout-seconds` | Cuánto se espera una respuesta. Sin respuesta, no se ejecuta |
| `backups.keep` | Cuántas copias de archivos se guardan en `plugins/CraftMCP/backups` |
| `language` | Idioma de los mensajes: `auto` (el idioma del juego de cada jugador), `en` o `ja` |

## Registro de bloques {#block-log}

CraftMCP registra quién rompe, coloca y usa bloques (cofres, puertas, botones, palancas, ...) para `block_history`. En Paper solo lo hace cuando CoreProtect no está instalado; con CoreProtect se usan sus registros.

```yaml
block-log:
  enabled: true
  keep-days: 30
```

| Ajuste | |
|---|---|
| `block-log.enabled` | `false`: no registrar nada |
| `block-log.keep-days` | Días que se guardan los registros (como máximo 365). Están en `block-log/` dentro de la carpeta de CraftMCP, un archivo por día |

## Copias de los mundos {#worlds}

```yaml
world-backups:
  keep: 5
  daily-at: "04:00"
  worlds: []
```

| Ajuste | |
|---|---|
| `world-backups.keep` | Cuántas copias de cada mundo se guardan en `backups/worlds` |
| `world-backups.daily-at` | Hace una copia cada día a esta hora del reloj del servidor, p. ej. `"04:00"`. Vacío: solo cuando se pide |
| `world-backups.worlds` | Qué mundos incluye la copia diaria. Vacío: todos |

### Almacenamiento externo {#storage}

Cada copia de un mundo también puede copiarse a un almacenamiento compatible con S3 (AWS S3, Cloudflare R2, Backblaze B2, Wasabi, MinIO, ...), para que perder el disco no signifique perder las copias.

```yaml
world-backups:
  storage:
    endpoint: "https://<account>.r2.cloudflarestorage.com"
    region: "auto"
    bucket: "minecraft-backups"
    access-key: "..."
    secret-key: "..."
```

| Ajuste | |
|---|---|
| `storage.endpoint` | La dirección del almacenamiento. Vacío: desactivado |
| `storage.region` | La región del bucket; `auto` para R2 |
| `storage.bucket` | El bucket |
| `storage.access-key`, `storage.secret-key` | Una clave de acceso que pueda leer, escribir, listar y borrar en el bucket. En lugar de `secret-key` también sirve la variable de entorno `CRAFTMCP_STORAGE_SECRET_KEY` |
| `storage.prefix` | Se pone delante de cada nombre de archivo. Por defecto: el nombre del servidor y `/` |
| `storage.path-style` | `true`: `https://endpoint/bucket/file`. `false`: `https://bucket.endpoint/file` |
| `storage.keep` | Copias por mundo que se guardan en el almacenamiento. Por defecto: igual que `keep` |

Una copia que solo está en el almacenamiento aparece igualmente en `list_world_backups` y en el panel, y `restore_world` la descarga antes. La IA nunca puede leer `plugins/CraftMCP/`, así que las claves quedan fuera de su alcance.
