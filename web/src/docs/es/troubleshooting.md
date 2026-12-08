# Solución de problemas

## El servidor no se conecta {#connect}

Ejecuta `/craftmcp status`. Si dice que está desconectado, también muestra el último error.

- **No hay token**: ejecuta `/craftmcp pair` y termínalo en el navegador.
- **El token fue rechazado**: el servidor se quitó en el panel o el token cambió. Vuelve a conectarlo.
- **No se llega al relay**: el servidor tiene que poder conectarse hacia fuera con `craftmcp.aki.sh` por el puerto 443. Revisa el cortafuegos del host. La mayoría de los proveedores lo permiten por defecto.

Tras cambiar `config.yml`, ejecuta `/craftmcp reload`.

## La conexión con el código falla {#pair}

- El código es válido durante 10 minutos. Ejecuta `/craftmcp pair` otra vez para obtener uno nuevo.
- Solo puede haber una conexión en curso por servidor. Espera a que la primera termine o caduque.
- `relay.url` tiene que estar definida en la configuración. Por defecto es el relay alojado.

## La IA no ve mi servidor {#not-seen}

- Comprueba en el [panel](/docs/dashboard) que el servidor está en línea.
- Puede que la app de IA esté limitada a algunos [proyectos](/docs/dashboard#projects). Revísalo en **Apps de IA**.
- Algunos clientes solo cargan la lista de herramientas al arrancar. Reinicia el cliente o empieza una conversación nueva.

## La IA dice que no tiene permiso {#not-allowed}

El modo del servidor no lo permite. Elige otro modo en la página del servidor en el panel. Un modo por encima de `max-mode` se puede elegir después de subir `max-mode` en `plugins/CraftMCP/config.yml` y ejecutar `/craftmcp reload`. Consulta [Niveles y aprobaciones](/docs/levels#modes).

Si la IA dice que un archivo está fuera de las rutas permitidas, añádelo a `files.allowed` (consulta [Configuración](/docs/config#files)). Los jars, los mundos y la carpeta de CraftMCP nunca se pueden abrir.

## No aparecen las aprobaciones {#approvals}

- Solo las ven los jugadores con `craftmcp.approve`. Los operadores lo tienen por defecto; en Velocity, dalo con un plugin de permisos.
- Si no hay nadie con el permiso en línea, responde en la consola o en el panel, o configura las [notificaciones](/docs/notifications).
- Una aprobación caduca tras `approval.timeout-seconds` (90 s) y la acción no se ejecuta.

## Un cambio estropeó algo {#undo}

Antes de cada cambio en un archivo se hace una copia. Pide a la IA que «deshaga el último cambio en server.properties», o mira en `plugins/CraftMCP/backups/`. Un plugin sustituido por `install_plugin` está en `plugins/CraftMCP/old-jars/`.

## Sigo sin solucionarlo {#help}

[Informa del problema en GitHub](https://github.com/AxAce67/CraftMCP/issues) con la salida de `/craftmcp status` y las líneas relevantes del registro del servidor. No incluyas tu `relay.token`.
