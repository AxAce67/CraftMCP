# Notificaciones

CraftMCP puede avisarte cuando hay una aprobación pendiente y cuando un servidor se desconecta, para que no tengas que vigilar el juego.

## Qué se puede notificar {#events}

| Evento | Cuándo |
|---|---|
| Aprobación pendiente | La IA quiere hacer algo peligroso y espera una respuesta |
| Servidor desconectado | Un servidor lleva 3 minutos desconectado |

## Configuración {#setup}

Abre el panel y ve a **Configuración → Notificaciones**. Cada evento puede enviarse a Discord, por correo o por ambos.

### Discord {#discord}

1. En Discord, abre los ajustes del canal, luego **Integraciones → Webhooks → Nuevo webhook**, y copia la URL del webhook.
2. Pégala en el campo de Discord de la página de notificaciones y guarda.
3. Pulsa **Enviar una prueba** para comprobarlo.

Solo se aceptan direcciones de webhooks de Discord.

### Correo {#email}

Los correos llegan a la dirección de tu cuenta. Activa los eventos que quieras y pulsa **Enviar una prueba**.

## Responder {#answer}

La notificación enlaza a la página de Aprobaciones del panel, donde puedes aprobar o rechazar. También puedes responder en el juego o en la consola como siempre. Cuenta la primera respuesta que llegue.

> Las notificaciones tienen un límite por minuto, así que un servidor con mucha actividad no inunda tu canal.
