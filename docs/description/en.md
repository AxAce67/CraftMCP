Ask “Why can’t Alex use `/home`?” and let your AI app check the server’s settings and permissions. CraftMCP connects your Minecraft server to apps that support [MCP](https://modelcontextprotocol.io). Choose “Look only” to investigate without making changes.

## What you can ask

### Check a problem before changing settings

- “Which plugin handles `/home`, and what permission does it check?”
- “Compare Alex’s permissions with those of a player who can use the command.”
- “Show me the relevant log entries and suggest a change.”

### Decide what needs approval

![Declining a request to change the time to night](../images/deny.gif)

Here the admin declines `time set night`, so the village stays in daylight. In the default “Ask first” mode, the app can edit configuration files without a prompt. Console commands and dangerous actions, such as installing a plugin or restoring a world, require approval. A request expires after 90 seconds.

### What happens when you ask for daylight?

![LocalDemo requests a command and the sky brightens after approval](../images/allow.gif)

For a request like “Make it daytime”, look for `time set day` in the prompt. Check the sender and command before approving, then watch the sun come up. A local MCP test client called `LocalDemo` sent the command in this recording.

### How it works

- The old config file is kept before each change, so you can undo it
- Worlds are backed up while the server runs
- New plugin versions come from CraftShelf and Modrinth
- Velocity proxies can be connected too

### Check the connection

Run `/craftmcp status` to see the connection and current mode. For a first read-only test, choose “Look only” and ask the app to list the plugins on your server.

## Getting started

1. Put the jar in `plugins/` and start the server. On Fabric and NeoForge, put the jar for your Minecraft version in `mods/` (on Fabric, add Fabric API too).
2. Run `/craftmcp pair` and open the link it shows. Sign in with Discord or a code sent by email.
3. In your AI app, add `https://craftmcp.aki.sh/mcp` as a remote MCP server. The app opens the sign-in page.

In Claude Code, run `claude mcp add --transport http craftmcp https://craftmcp.aki.sh/mcp`. Your server connects outwards, so you do not have to open a port.

## How much the AI may do

Choose one of four modes for each server on the [dashboard](https://craftmcp.aki.sh/dashboard).

| Mode | What the AI does |
|---|---|
| Look only | Looks around and changes nothing |
| Ask first (default) | Changes config files. Console commands and dangerous actions wait for approval |
| Auto | Runs commands too. Only dangerous actions wait for approval |
| Full access | Does everything without asking |

### Approve dangerous actions

![Approving a command in game](../images/approve.webp)

Dangerous actions are, for example, op, stop, ban, fill, installing plugins and restoring worlds. Without an answer within 90 seconds, nothing happens.

You can approve in the game's chat, in the console or on the dashboard.

### See everything that waits

![Waiting approvals on the dashboard](https://shelf.aki.sh/media/62cb07af98ead40c68cfe37e3ea1037b316cda45bf996438033e96606f6aebc2)

The dashboard lists what is waiting for approval. For config files, you see what would change before you decide.

### Look back later

![What the AI did](https://shelf.aki.sh/media/736a0c929add63f05c7f0d133deb7289234e112e7323e828cb54945249b7bca1)

Everything the AI does is recorded on your server. Passwords and tokens in config files are hidden from the AI.

## What is stored

craftmcp.aki.sh is the relay between your AI app and your server. It is a free preview.

| Stored | Not stored |
|---|---|
| Your email address | File contents |
| Your servers' names and versions | Command output |
| Which tool was used when (deleted after 90 days) | Your conversations with the AI |

You can also run the relay yourself.

## Commands

| Command | |
|---|---|
| `/craftmcp pair` | Connect the server to your account |
| `/craftmcp status` | Whether it is connected, and the current mode |
| `/craftmcp approve <id>`, `deny <id>` | Approve or refuse. The buttons in chat do the same |
| `/craftmcp backup [world]` | Back up worlds now |
| `/craftmcp reload` | Read the settings again |

By default operators can use these. On Velocity, people with `craftmcp.approve` from LuckPerms or a similar plugin can approve.

## Troubleshooting

### The server does not connect

`/craftmcp status` shows whether it is connected and the latest error. If it has never been connected, run `/craftmcp pair`, open the link in a browser and follow it to the end. The code expires after 10 minutes; run the command again for a new one.

If your firewall blocks outgoing connections, allow port 443 of `craftmcp.aki.sh`.

### I copied a server folder and one of the two disconnects

The copy uses the same key, so both cannot be connected at once. Run `/craftmcp pair` again on one of them.

### The AI does not see the server

Check on the [dashboard](https://craftmcp.aki.sh/dashboard) that the server is online. If it is, start a new conversation in the AI app or restart the app.

### The AI says it is not allowed

Change the server's mode on the dashboard. To choose a mode that is not available, raise `max-mode` in `config.yml` and run `/craftmcp reload`.

### No message asks for approval

Only people with the `craftmcp.approve` permission see it. Operators have it from the start. If nobody answers within 90 seconds, the action is not run.

More answers are on [Troubleshooting](https://craftmcp.aki.sh/docs/troubleshooting).

## Requirements

| Server | Versions | Java | Jar |
|---|---|---|---|
| Paper, Purpur, Folia | 1.20.6 to 26.3 | 21 or newer | `CraftMCP-Paper` |
| Velocity | 3.4 or newer (4.x too) | 21 or newer (4.x: 25) | `CraftMCP-Velocity` |
| Fabric (needs Fabric API) | 1.21.1 – 26.4.1 | 21 or newer (26.x: 25) | `CraftMCP-Fabric-…+<minecraft>` |
| NeoForge | 1.21.1 – 26.3 | 21 or newer (26.x: 25) | `CraftMCP-NeoForge-…+<minecraft>` |

The Paper and Velocity versions send anonymous usage statistics (server version, number of players and the like) to [bStats](https://bstats.org). To turn it off, set `enabled: false` in `plugins/bStats/config.yml` (on Velocity, `enabled=false` in `config.txt`).

The full guide is at [craftmcp.aki.sh/docs](https://craftmcp.aki.sh/docs). If something is wrong, please report it on [GitHub](https://github.com/AxAce67/CraftMCP/issues).
