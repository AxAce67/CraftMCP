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
  "server": {"name": "survival", "platform": "paper", "version": "Paper 1.21.11-...", "plugin": "0.1.0",
             "allowed": ["modify", "read"]},
  "tools": [
    {"name": "server_status", "description": "...", "inputSchema": {"type": "object", "properties": {}}, "level": "read"}
  ]
}
```

`server.allowed` (optional) lists the levels the server allows; the relay only shows it to the owner.
`name` must be unique among the agents of one account; a second agent with the same name replaces the first.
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

## Pairing (hosted relay)

A server without a token pairs once over `ws(s)://<relay>/pair`, which needs no token:

1. agent → relay: `{"type":"pair","protocol":1,"server":{...}}` (the same `server` object as in `hello`).
2. relay → agent: `{"type":"pair_code","code":"ABCD-2345","url":"https://…/pair?code=ABCD-2345","expiresIn":600}`.
   The plugin shows the code and the link; the owner opens it, signs in and confirms.
3. relay → agent: `{"type":"paired","token":"cmcp_…","name":"lobby","account":"owner@example.com"}`, then the
   relay closes the socket. The plugin stores the token and connects to `/agent` with it.

`name` is the server's name within the account (made unique there); on a hosted relay it replaces the name sent
in `hello`. The relay keeps only a hash of the token. Removing the server on the website closes its connection
and invalidates the token. `{"type":"error",...}` and a closed socket mean the pairing failed or expired.

## Several agents

With one agent connected, its tools are offered as they are. With more than one, every tool gets an extra
required `server` argument (an enum of the connected names) and the relay routes the call by it.
