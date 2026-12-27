# Primeros pasos

CraftMCP conecta tu servidor Paper, Purpur, Folia, Velocity, Fabric o NeoForge con asistentes de IA como Claude y ChatGPT. La configuración lleva unos cinco minutos.

> Necesitas Paper, Purpur o Folia 1.20.6 – 26.x, o Velocity 3.4 o posterior, y Java 21 o posterior (Velocity 4.x necesita Java 25).

## 1. Instala el plugin {#install}

Descarga el jar desde la [página de descargas](/download), ponlo en la carpeta `plugins/` del servidor y reinícialo.

- Paper, Purpur y Folia: `CraftMCP-Paper-<versión>.jar`
- Velocity: `CraftMCP-Velocity-<versión>.jar` (consulta [Redes con Velocity](/docs/velocity))
- Fabric y NeoForge: `CraftMCP-Fabric-<versión>+<minecraft>.jar` o `CraftMCP-NeoForge-<versión>+<minecraft>.jar` para tu versión de Minecraft (1.21.1 – 26.4.1; NeoForge: hasta la 26.3), en `mods/` (consulta [Servidores Fabric y NeoForge](/docs/fabric))

Al arrancar por primera vez, CraftMCP crea `plugins/CraftMCP/config.yml`. Por ahora no hace falta cambiar nada.

## 2. Conecta el servidor {#pair}

Ejecuta esto en la consola, o en el juego como operador:

```
/craftmcp pair
```

Aparecen un código y un enlace. Abre el enlace, inicia sesión (con un código por correo, una passkey, Discord, GitHub o Google) y confirma. El servidor queda conectado a tu cuenta. El código es válido durante 10 minutos.

Comprueba la conexión con `/craftmcp status`.

> El servidor se conecta hacia fuera con CraftMCP, así que no necesitas abrir ningún puerto.

## 3. Añade CraftMCP a tu IA {#connect}

Añade esta URL a tu cliente de IA como servidor MCP remoto. La primera vez, el cliente abre el navegador para que inicies sesión y elijas qué servidores puede usar.

:::clients

Otros clientes: añade la URL de arriba como servidor MCP remoto (HTTP).

## 4. Pide algo {#ask}

Habla con la IA con tus propias palabras. Ella elige las herramientas que necesita.

- «El servidor va lento desde esta mañana. Averigua por qué.»
- «¿Qué plugins tienen actualizaciones? Actualízalos y reinicia esta noche a las 4.»
- «¿Quién rompió los bloques cerca del spawn ayer?» (con CoreProtect)
- «Pon la distancia de visión en 8 y enséñame el cambio.»
- «Haz una copia del mundo y dime cuánto ocupa.»

Los servidores empiezan en el modo Preguntar antes: la IA puede mirar y editar archivos de configuración, con una copia previa, y los comandos y las acciones peligrosas esperan tu aprobación. Cambia el modo en el panel; consulta [Niveles y aprobaciones](/docs/levels).
