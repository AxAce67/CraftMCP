# Panel

El [panel]({{origin}}/dashboard) muestra tus servidores, lo que hizo la IA y qué apps de IA están conectadas.

## Servidores {#servers}

Los servidores que has conectado, con si están en línea, su modo de IA y la versión del plugin. Abre un servidor para ver sus pestañas: **Resumen** (su estado y [modo de IA](/docs/levels#modes)), **Mundos**, **Actividad**, **Herramientas** (si cada una se ejecuta, necesita aprobación o está desactivada) y **Ajustes** (cambiar el nombre, mover a otro proyecto, quitar). Quitar un servidor lo desconecta; ejecuta `/craftmcp pair` para conectarlo de nuevo.

## En directo {#live}

**Actividad**, y la pestaña **Actividad** de cada servidor, muestran arriba lo que la IA está haciendo ahora: las herramientas en curso con el tiempo transcurrido y las últimas que terminaron. El historial de debajo crece sin recargar. Mientras la IA trabaja, la página del servidor también lo indica junto a su nombre.

## Copias de los mundos {#worlds}

En la página de un servidor puedes hacer ahora una copia de sus mundos y devolver un mundo a una copia. Devolverlo necesita aprobación (puedes responder ahí mismo o en el juego) y se hace la próxima vez que arranque el servidor; hasta entonces no cambia nada. Consulta [Herramientas](/docs/tools#worlds).

## Proyectos {#projects}

Los proyectos agrupan servidores, por ejemplo producción y pruebas. Cada app de IA puede limitarse a algunos proyectos, así un asistente de pruebas no puede tocar producción.

- Crea proyectos y cámbiales el nombre en **Gestionar proyectos**.
- Mueve un servidor a otro proyecto desde su página.
- Elige los proyectos de una app al permitirla, o más tarde en **Apps de IA**.

## Aprobaciones {#approvals}

Acciones que esperan respuesta. Apruébalas o recházalas aquí, como en el juego. Consulta [Niveles y aprobaciones](/docs/levels#approve).

## Actividad {#activity}

Lo que hicieron tus apps de IA en los últimos 90 días: hora, servidor, herramienta, app, resultado y duración. CraftMCP no guarda los argumentos ni los resultados; el registro completo de cada llamada está en `plugins/CraftMCP/audit.log` del servidor.

## Apps de IA {#apps}

La URL del servidor MCP que se añade a un cliente de IA, y los clientes de IA que han iniciado sesión. Cambia qué proyectos puede usar cada app, o desconéctala. Una app desconectada tiene que iniciar sesión de nuevo.

## Configuración {#settings}

- **General**: tu nombre, tu correo y el idioma.
- **Notificaciones**: Discord y correo; consulta [Notificaciones](/docs/notifications).
- **Seguridad**: métodos de inicio de sesión (passkeys, Discord, GitHub, Google) y dispositivos con sesión iniciada.
- **Cuenta**: eliminar la cuenta.
