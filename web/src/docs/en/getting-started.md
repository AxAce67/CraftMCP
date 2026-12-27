# Getting started

CraftMCP connects your Paper, Purpur, Folia, Velocity, Fabric or NeoForge server to AI assistants such as Claude and ChatGPT. Setup takes about five minutes.

> You need Paper, Purpur or Folia 1.20.6 – 26.x, or Velocity 3.4 or later, and Java 21 or later (Velocity 4.x needs Java 25).

## 1. Install the plugin {#install}

Download the jar from the [download page](/download), put it into the server's `plugins/` folder and restart the server.

- Paper, Purpur and Folia: `CraftMCP-Paper-<version>.jar`
- Velocity: `CraftMCP-Velocity-<version>.jar` (see [Velocity networks](/docs/velocity))
- Fabric and NeoForge: `CraftMCP-Fabric-<version>+<minecraft>.jar` or `CraftMCP-NeoForge-<version>+<minecraft>.jar` for your Minecraft version (1.21.1 – 26.4.1; NeoForge: up to 26.3), into `mods/` (see [Fabric and NeoForge servers](/docs/fabric))

On the first start, CraftMCP creates `plugins/CraftMCP/config.yml`. You do not need to change anything yet.

## 2. Pair the server {#pair}

Run this in the console, or in game as an operator:

```
/craftmcp pair
```

It shows a code and a link. Open the link, sign in (with an emailed code, a passkey, Discord, GitHub or Google) and confirm. The server is now connected to your account. The code is valid for 10 minutes.

Check the connection with `/craftmcp status`.

> The server connects out to CraftMCP, so you do not need to open a port.

## 3. Add CraftMCP to your AI {#connect}

Add this URL to your AI client as a remote MCP server. The first time, the client opens a browser so you can sign in and choose which servers it may use.

:::clients

Other clients: add the URL above as a remote (HTTP) MCP server.

## 4. Ask for something {#ask}

Talk to the AI in plain language. It picks the tools it needs.

- "The server has been lagging since this morning. Find out why."
- "Which plugins have updates? Update them and restart tonight at 4."
- "Who broke the blocks near the spawn yesterday?" (with CoreProtect)
- "Set the view distance to 8 and show me the change."
- "Back up the world, then tell me how big it is."

Servers start in the Ask first mode: the AI can look around and edit config files, with a backup made first, and commands and dangerous actions wait for your approval. Change the mode on the dashboard; see [Levels and approvals](/docs/levels).
