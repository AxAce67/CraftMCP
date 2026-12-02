# Agent protocol

How a server plugin (the *agent*) talks to the relay. The relay is the only MCP server; agents only run tools.

## Connection

- The agent opens a WebSocket to `ws(s)://<relay>/agent` with the header `Authorization: Bearer <agent token>`.
- Messages are JSON text frames with a `type` field.
- The agent reconnects with backoff (1 s, doubling, at most 60 s) when the connection drops.
- Either side may send `{"type":"ping"}`; the other answers `{"type":"pong"}`.

## Messages

### agent → relay: `hello`

Sent once after connecting. Tools are described fully here, so the relay needs no knowledge of them.

```json
{
  "type": "hello",
  "protocol": 1,
  "server": {"name": "survival", "platform": "paper", "version": "Paper 1.21.11-...", "plugin": "0.1.0"},
  "tools": [
    {"name": "server_status", "description": "...", "inputSchema": {"type": "object", "properties": {}}, "level": "read"}
  ]
}
```

`name` must be unique among the agents of one relay; a second agent with the same name replaces the first.
`level` is one of `read`, `modify`, `command`, `dangerous` and is informational for the relay; the agent enforces it.

### relay → agent: `hello_ok` / `error`

`{"type":"hello_ok"}` after a valid `hello`. `{"type":"error","message":"..."}` followed by closing the socket otherwise.

### relay → agent: `call`

```json
{"type": "call", "id": "c1f3…", "tool": "read_file", "arguments": {"path": "server.properties"},
 "client": "Claude Desktop"}
```

### agent → relay: `result`

```json
{"type": "result", "id": "c1f3…", "isError": false, "text": "…"}
```

`text` is what the AI sees. Every `call` gets exactly one `result`, also when the tool fails, is not allowed or
was not approved (`isError: true` with an explanation). The relay gives up after its timeout (default 120 s,
long enough for an in-game approval) and reports a timeout to the AI.

## Several agents

With one agent connected, its tools are offered as they are. With more than one, every tool gets an extra
required `server` argument (an enum of the connected names) and the relay routes the call by it.
