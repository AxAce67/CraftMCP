# Fabric and NeoForge servers

CraftMCP also comes as a server-side mod for Fabric and for NeoForge. It connects the same way as the Paper plugin, offers the same tools and keeps the same safety: levels, approvals, the audit log and backups before every change.

## Install {#install}

1. You need a Fabric server with [Fabric API](https://modrinth.com/mod/fabric-api), or a NeoForge server, for Minecraft 1.21.1 – 26.4.1 (NeoForge: up to 26.3). Minecraft 1.21.x needs Java 21 or later, 26.x needs Java 25.
2. On the [download page](/download), pick your loader and Minecraft version: `CraftMCP-Fabric-<version>+<minecraft>.jar` or `CraftMCP-NeoForge-<version>+<minecraft>.jar`. Put it into `mods/` (with Fabric API on Fabric) and restart the server.
3. Run `/craftmcp pair` in the console or in game, and open the link it shows.

The config is `config/craftmcp/config.yml`. The settings are the same as on Paper ([Config](/docs/config)); the files the AI may use are `config/` and `server.properties` by default.

## Commands and approvals {#commands}

`/craftmcp` (or `/cmcp`) is for operators of level 4: `status`, `pair`, `backup`, `reload`. Operators of level 3 or more can answer approvals in game with the buttons, or with `/craftmcp approve <id>` and `/craftmcp deny <id>`. The console can always answer.

## What the AI can do {#tools}

The same [tools](/docs/tools) as on Paper, with mods in place of plugins:

- `list_mods`: every mod, or one mod with its description, authors, dependencies, jar and config files.
- `mod_updates` and `install_mod`: newer versions on CraftShelf and Modrinth for this loader and Minecraft version, and installing them (the old jar is moved to `config/craftmcp/old-jars`).
- `profile_server` shows the time each mod takes.
- `block_history` reads CraftMCP's own [block log](/docs/config#block-log), since CoreProtect does not exist for mods.

## Differences from Paper {#differences}

- A world is one folder with every dimension in it, so a backup holds the whole world. An area can still be put back in one dimension (`dimension`, e.g. `the_nether`).
- Game rules have the names of the Minecraft version: `keepInventory` before 1.21.11, `keep_inventory` from 1.21.11 on.
- The in-game actions run the vanilla commands, so they answer as those commands do.
