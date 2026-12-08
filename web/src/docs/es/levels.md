# Niveles y aprobaciones

Tú decides qué puede hacer la IA en cada servidor. La IA no puede cambiarlo por sí misma.

## Los cuatro niveles {#levels}

| Nivel | Qué puede hacer la IA |
|---|---|
| `read` | Ver el estado, los registros, los jugadores, los plugins y los archivos de configuración |
| `modify` | Editar archivos de configuración (con copia previa), restaurar copias, hacer copias de mundos |
| `command` | Ejecutar y programar comandos de consola |
| `dangerous` | Comandos como `op`, `stop` y `ban`, instalar plugins y cambiar los archivos de configuración que deciden permisos y acceso. Siempre espera aprobación |

Se definen con `allowed-levels` en `plugins/CraftMCP/config.yml`:

```yaml title="plugins/CraftMCP/config.yml"
allowed-levels: [read, modify, command]
```

Después ejecuta `/craftmcp reload`. El valor por defecto es `[read, modify]`.

> Los comandos peligrosos también necesitan `command`: son comandos de consola.

## Qué comandos son peligrosos {#dangerous}

La lista es `commands.dangerous` en la configuración. Incluye de serie los comandos difíciles de deshacer o que cambian quién puede hacer qué: `op`, `deop`, `stop`, `restart`, `ban`, `kick`, `whitelist`, `fill`, `execute`, `gamerule`, plugins de permisos (`lp`, `luckperms`), WorldEdit, Multiverse, las reversiones de CoreProtect y más. Consulta [Configuración](/docs/config#commands) para la lista completa.

También cuentan las formas con espacio de nombres, como `minecraft:op`. Una entrada de dos palabras, como `co rollback`, solo coincide con ese comando cuando su primer argumento es ese, así que `co lookup` no se ve afectado.

## Archivos que necesitan aprobación {#sensitive-files}

Los archivos que deciden quién puede hacer qué y cómo se entra al servidor no se pueden cambiar solo con `modify`. Necesitan `dangerous` y esperan aprobación cada vez: `server.properties`, `permissions.yml`, `commands.yml`, `bukkit.yml`, `ops.json`, `whitelist.json`, `velocity.toml` y las carpetas de LuckPerms, Essentials, GroupManager, Geyser, Floodgate y plugins parecidos. Restaurar una copia de estos archivos es igual.

De los comandos peligrosos, `op`, `deop`, `stop`, `execute`, `function`, `sudo`, `lp`, `lpv` y algunos más siempre esperan aprobación, aunque la lista de la configuración no los incluya.

## Aprobar {#approve}

Cuando la IA quiere ejecutar algo peligroso, espera. Quien tenga el permiso `craftmcp.approve` (los operadores, por defecto) ve esto en el juego:

```
[CraftMCP] Claude wants to run /op Steve (#3, 90 s left)
[Approve] [Deny]
```

Puedes responder en tres sitios:

- **En el juego**: haz clic en [Approve] o [Deny].
- **En la consola**: `/craftmcp approve 3` o `/craftmcp deny 3`.
- **En el panel**: en Aprobaciones. Si es un cambio en un archivo de configuración, también muestra las líneas que cambian (un diff), con las contraseñas y otros secretos ocultos.

Si no hay respuesta en `approval.timeout-seconds` (90 por defecto), no se ejecuta. También puedes recibir avisos de aprobaciones pendientes por Discord o por correo: consulta [Notificaciones](/docs/notifications).

## Lo que la IA nunca puede hacer {#never}

- Abrir archivos fuera de las carpetas permitidas, ni seguir enlaces que salgan de ellas.
- Leer o escribir jars, mundos o la propia configuración de CraftMCP con las herramientas de archivos. Los mundos solo los lee `backup_world`, y los jars solo cambian mediante `install_plugin`, con aprobación.
- Ver secretos: las contraseñas, tokens, claves y webhooks de los archivos de configuración se muestran como `<hidden:N>` y se conservan tal cual al escribir el archivo.

Cada llamada se guarda en `plugins/CraftMCP/audit.log` y en la lista de actividad del [panel](/docs/dashboard).
