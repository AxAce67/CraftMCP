# Niveles y aprobaciones

Tú decides qué puede hacer la IA en cada servidor. La IA no puede cambiarlo por sí misma.

## Cuatro modos {#modes}

Elige un modo para cada servidor en su página del [panel](/docs/dashboard). Se aplica al instante.

| Modo | Mirar | Editar archivos de configuración | Comandos de consola | Acciones peligrosas |
|---|---|---|---|---|
| Solo mirar (`read`) | ✓ | — | — | — |
| Preguntar antes (`ask`) | ✓ | ✓ | Aprobación | Aprobación |
| Automático (`auto`) | ✓ | ✓ | ✓ | Aprobación |
| Acceso total (`full`) | ✓ | ✓ | ✓ | ✓ |

Los servidores empiezan en Preguntar antes.

### El modo más alto {#max-mode}

El panel puede elegir hasta `max-mode` en `plugins/CraftMCP/config.yml`, que al principio es `full`, así que se pueden elegir los cuatro modos. Al elegir Acceso total se pide una confirmación y volver a demostrar que eres tú, con una llave de acceso o un código por correo, y al activarlo se envía un correo a la dirección de tu cuenta. Durante cinco minutos tras demostrar que eres tú basta con confirmar, y los cambios seguidos van en un solo correo. Una sesión robada no basta para activarlo, y no puede cambiar sin que te enteres. Para que el panel no pueda elegir Acceso total, pon `max-mode` en `auto`.

```yaml title="plugins/CraftMCP/config.yml"
mode: ask        # se usa hasta que elijas en el panel
max-mode: auto   # impide elegir Acceso total en el panel
```

Después ejecuta `/craftmcp reload`. Las configuraciones anteriores a 0.4.0 siguen funcionando: `allowed-levels: [read]` pasa a Solo mirar, `[read, modify]` a Preguntar antes, y una lista con `command` a Automático.

## Qué es cada acción {#levels}

| Nivel | Lo que puede hacer la IA |
|---|---|
| `read` | Ver el estado, los registros, los jugadores, los plugins y los archivos de configuración |
| `modify` | Editar archivos de configuración (antes se hace una copia), restaurar copias, hacer copias de mundos |
| `command` | Ejecutar y programar comandos de consola |
| `dangerous` | Comandos como `op`, `stop` y `ban`, instalar plugins, restaurar mundos y cambiar los archivos de configuración que deciden permisos y acceso |

## Qué comandos son peligrosos {#dangerous}

La lista es `commands.dangerous` en la configuración. Incluye de serie los comandos difíciles de deshacer o que cambian quién puede hacer qué: `op`, `deop`, `stop`, `restart`, `ban`, `kick`, `whitelist`, `fill`, `execute`, `gamerule`, plugins de permisos (`lp`, `luckperms`), WorldEdit, Multiverse, las reversiones de CoreProtect y más. Consulta [Configuración](/docs/config#commands) para la lista completa.

También cuentan las formas con espacio de nombres, como `minecraft:op`. Una entrada de dos palabras, como `co rollback`, solo coincide con ese comando cuando su primer argumento es ese, así que `co lookup` no se ve afectado.

## Archivos que necesitan aprobación {#sensitive-files}

Los archivos que deciden quién puede hacer qué y cómo se entra al servidor cuentan como peligrosos aunque sean de configuración: esperan aprobación en todos los modos salvo Acceso total. Son `server.properties`, `permissions.yml`, `commands.yml`, `bukkit.yml`, `ops.json`, `whitelist.json`, `velocity.toml` y las carpetas de LuckPerms, Essentials, GroupManager, Geyser, Floodgate y plugins similares. Restaurar una copia de estos archivos es igual.

De los comandos peligrosos, `op`, `deop`, `stop`, `execute`, `function`, `sudo`, `lp`, `lpv` y algunos más siempre esperan aprobación, aunque la lista de la configuración no los incluya.

## Aprobar {#approve}

Cuando la IA quiere hacer algo que el modo dice que necesita aprobación, espera. Quien tenga el permiso `craftmcp.approve` (los operadores, de entrada) ve esto en el juego:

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
