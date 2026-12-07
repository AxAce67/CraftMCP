# Panel

El [panel]({{origin}}/dashboard) muestra tus servidores, lo que hizo la IA y qué apps de IA están conectadas.

## Servidores {#servers}

Cada servidor conectado, si está en línea, su versión y las herramientas que ofrece. Abre un servidor para cambiarle el nombre o quitarlo. Al quitarlo se desconecta; para volver a conectarlo, ejecuta `/craftmcp pair`.

## En directo {#live}

La vista general y la página de cada servidor muestran lo que la IA está haciendo ahora: cada llamada a una herramienta mientras se ejecuta, con el tiempo que lleva, y las últimas que terminaron. Solo se muestran el nombre de la herramienta, el servidor y la app.

## Copias de los mundos {#worlds}

En la página de un servidor puedes hacer ahora una copia de sus mundos y devolver un mundo a una copia. Devolverlo necesita aprobación (puedes responder ahí mismo o en el juego) y se hace la próxima vez que arranque el servidor; hasta entonces no cambia nada. Consulta [Herramientas](/docs/tools#worlds).

## Proyectos {#projects}

Los proyectos agrupan servidores, por ejemplo producción y pruebas. Cada app de IA puede limitarse a algunos proyectos, así un asistente de pruebas no puede tocar producción.

- Crea proyectos y cámbiales el nombre en **Gestionar proyectos**.
- Mueve un servidor a otro proyecto desde su página.
- Elige los proyectos de una app al permitirla, o más tarde en **Apps de IA**.

## Aprobaciones {#approvals}

Acciones peligrosas que esperan respuesta. Apruébalas o recházalas aquí, igual que en el juego. Consulta [Niveles y aprobaciones](/docs/levels#approve).

## Actividad {#activity}

Lo que hicieron tus apps de IA en los últimos 90 días: hora, servidor, herramienta, app, resultado y duración. CraftMCP no guarda los argumentos ni los resultados; el registro completo de cada llamada está en `plugins/CraftMCP/audit.log` del servidor.

## Apps de IA {#apps}

Los clientes de IA con los que iniciaste sesión. Puedes cambiar qué proyectos puede usar cada app, o desconectarla. Una app desconectada tiene que volver a iniciar sesión.

## Configuración {#settings}

- **General**: tu nombre, tu correo y el idioma.
- **Notificaciones**: Discord y correo; consulta [Notificaciones](/docs/notifications).
- **Seguridad**: métodos de inicio de sesión (passkeys, Discord, GitHub, Google) y dispositivos con sesión iniciada.
- **Cuenta**: eliminar la cuenta.
