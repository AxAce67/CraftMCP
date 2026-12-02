# CraftMCP

**English** | [日本語](README.ja.md)

Let AI assistants set up and manage Minecraft servers in plain language, safely. CraftMCP is an
[MCP](https://modelcontextprotocol.io) server for any MCP client (Claude, ChatGPT, Gemini, Cursor, VS Code, ...)
and a plugin that does the work on the server.

> Early development (stage 1 of 5): Paper plugin and a relay you run yourself.

```
 AI client ── MCP ──> relay (TypeScript) ── WebSocket ──> CraftMCP plugin on Paper
```

The plugin connects out to the relay, so the server needs no open port. It tells the relay which tools it has;
the relay offers them to the AI.

## What the AI can do

| Tool | | Level |
|---|---|---|
| `server_status` | Version, TPS and tick time, memory, worlds, plugins | read |
| `read_logs` | Recent log lines; errors and warnings with stack traces; text search | read |
| `list_files`, `read_file` | Config files (secrets are hidden) | read |
| `write_file` | Write a config file; the old one is backed up, invalid YAML/JSON is refused | modify |
| `list_backups`, `restore_backup` | Undo changes | read / modify |
| `list_players` | Online players | read |
| `run_command` | Console commands with their output | command / dangerous |

## Safety

- **Levels**: read, modify, command, dangerous. Only read and modify are allowed by default.
- **Approval**: dangerous commands (op, stop, ban, fill, execute, permission plugins, ...) wait until someone with
  `craftmcp.approve` clicks [Approve] in game or answers in the console. No answer means no.
- **Scope**: only config files in `plugins/`, `config/`, `server.properties` and similar. Never outside the
  server folder, never through links, never jars or worlds, never CraftMCP's own settings.
- **Secrets**: passwords, tokens, keys and webhooks are shown as `<hidden:N>` and kept when the file is written.
- **Backups** before every change, a **rate limit**, and an **audit log** of every call
  (`plugins/CraftMCP/audit.log`).

## Try it

Requirements: Paper 1.20.6 – 26.x (or Purpur), Java 21+, Node.js 22+.

1. Build: `./gradlew build` and `cd relay && pnpm install && pnpm build`.
2. Start the relay: `node relay/dist/main.js`. The first start creates `craftmcp-relay.json` with two tokens and
   prints what to put where.
3. Put `plugin/paper/build/libs/CraftMCP-Paper-*.jar` into `plugins/`, start the server once, and set
   `relay.url` and `relay.token` in `plugins/CraftMCP/config.yml`. Then `/craftmcp reload` and `/craftmcp status`.
4. Add the relay to your AI client as an HTTP MCP server: `http://127.0.0.1:8787/mcp` with the header
   `Authorization: Bearer <clientToken>`. For example, in Claude Code:
   `claude mcp add --transport http craftmcp http://127.0.0.1:8787/mcp --header "Authorization: Bearer <clientToken>"`.
   Clients that only speak stdio can start the relay with `--stdio` instead.

Allow more with `allowed-levels` in the plugin config, e.g. `[read, modify, command, dangerous]`.

## Layout

| Folder | |
|---|---|
| `plugin/common` | Shared Java: tools, guard (levels, approval, rate limit, audit), path and secret handling, relay client |
| `plugin/paper` | The Paper plugin |
| `relay` | The MCP server and relay (TypeScript, official MCP SDK) |
| `docs` | [Protocol](docs/protocol.md) and [requirements](docs/requirements.ja.md) |
| `e2e`, `scripts` | End-to-end test with a real Paper server and an MCP client |

## Development

```bash
./gradlew build                        # Java plugins and unit tests
cd relay && pnpm test                  # relay tests
scripts/e2e.sh 1.21.11                 # relay + real Paper server + MCP client
```

## License

[MIT](LICENSE)
