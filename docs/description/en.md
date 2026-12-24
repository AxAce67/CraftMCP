Ask the AI you already use to look after your Minecraft server. It works with Claude, ChatGPT, Gemini, Cursor and other apps that support [MCP](https://modelcontextprotocol.io).

The AI looks around on your server and does the work, as far as you allow. By default, console commands and dangerous actions wait until you approve them.

## What you can ask

### For example

- "The server has been lagging since this morning. Find out why."
- "Update my old plugins."
- "Raise the view distance to 12."
- "Who broke the spawn last night?"
- "Put the area around 0, 0 back to yesterday."
- "Restart at 4 am and warn everyone 10 minutes before."
- "Why can't Alex use /home?"

### How it works

- The old config file is kept before each change, so you can undo it
- Worlds are backed up while the server runs
- New plugin versions come from CraftShelf and Modrinth
- Velocity proxies can be connected too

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

![Approving a command in game](https://shelf.aki.sh/media/68e679a611333104ddd9c75169f102c3defd31736130db69eaded39483bd8fa2)

Dangerous actions are, for example, op, stop, ban, fill, installing plugins and restoring worlds. Without an answer within 90 seconds, nothing happens.

You can approve in the game's chat, in the console or on the dashboard.

### See everything that waits

![Waiting approvals on the dashboard](https://shelf.aki.sh/media/b4feeff8833a946a4c3644dac5868729314bd5b429f845ff6c03e4d0394c1f0f)

The dashboard lists what is waiting for approval. For config files, you see what would change before you decide.

### Look back later

![What the AI did](https://shelf.aki.sh/media/4743902e932cdd370d79649899238f5e58f625956ec6181e3fd13237a5e311ce)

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
| Fabric (needs Fabric API) | 1.21.1, 1.21.11, 26.1.2, 26.2, 26.3 | 21 or newer (26.x: 25) | `CraftMCP-Fabric-…+<minecraft>` |
| NeoForge | 1.21.1, 1.21.11, 26.1.2, 26.2, 26.3 | 21 or newer (26.x: 25) | `CraftMCP-NeoForge-…+<minecraft>` |

The Paper and Velocity versions send anonymous usage statistics (server version, number of players and the like) to [bStats](https://bstats.org). To turn it off, set `enabled: false` in `plugins/bStats/config.yml` (on Velocity, `enabled=false` in `config.txt`).

The full guide is at [craftmcp.aki.sh/docs](https://craftmcp.aki.sh/docs). If something is wrong, please report it on [GitHub](https://github.com/AxAce67/CraftMCP/issues).
