import { createServer, type IncomingMessage, type Server as HttpServer, type ServerResponse } from 'node:http';
import { randomUUID, timingSafeEqual } from 'node:crypto';
import { WebSocketServer } from 'ws';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import { isInitializeRequest } from '@modelcontextprotocol/sdk/types.js';
import type { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { AgentRegistry } from './agents.js';
import type { RelayConfig } from './config.js';
import { createMcpServer } from './mcp.js';

export function tokenMatches(header: string | undefined, token: string): boolean {
  if (!header?.startsWith('Bearer ')) return false;
  const given = Buffer.from(header.slice(7));
  const expected = Buffer.from(token);
  return given.length === expected.length && timingSafeEqual(given, expected);
}

interface Session {
  transport: StreamableHTTPServerTransport;
  server: Server;
}

export interface Relay {
  http: HttpServer;
  registry: AgentRegistry;
  /** Resolves with the port actually listened on. */
  listen(): Promise<number>;
  close(): Promise<void>;
  /** For stdio mode: an MCP server that is not tied to an HTTP session. */
  mcpServer(): Server;
}

/**
 * The relay: agents connect to /agent over WebSocket, AI clients use MCP at /mcp (Streamable HTTP).
 * With `mcpOverHttp` off (stdio mode), only /agent and /health are served.
 */
export function createRelay(config: RelayConfig, log: (msg: string) => void, mcpOverHttp = true): Relay {
  const registry = new AgentRegistry();
  const sessions = new Map<string, Session>();
  const servers = new Set<Server>();
  const local = ['127.0.0.1', 'localhost', '::1'].includes(config.host);
  // Filled in once the port is known (it may be 0, meaning any free port).
  const allowedHosts: string[] = [];

  const newServer = () => {
    const server = createMcpServer(registry, { timeoutMs: config.timeoutMs, log });
    servers.add(server);
    server.onclose = () => servers.delete(server);
    return server;
  };

  registry.on('change', () => {
    for (const s of servers) {
      s.sendToolListChanged().catch(() => {});
    }
  });

  const http = createServer(async (req: IncomingMessage, res: ServerResponse) => {
    const url = new URL(req.url ?? '/', 'http://relay');
    if (url.pathname === '/health') {
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end(JSON.stringify({ ok: true, servers: registry.list().map((a) => a.info.name) }));
      return;
    }
    if (url.pathname !== '/mcp' || !mcpOverHttp) {
      res.writeHead(404).end();
      return;
    }
    if (!tokenMatches(req.headers.authorization, config.clientToken)) {
      res.writeHead(401, { 'www-authenticate': 'Bearer' }).end('unauthorized');
      return;
    }
    try {
      const sessionId = req.headers['mcp-session-id'];
      let session = typeof sessionId === 'string' ? sessions.get(sessionId) : undefined;
      if (!session) {
        if (req.method !== 'POST') {
          res.writeHead(400).end('no session');
          return;
        }
        const body = await readJson(req);
        if (!isInitializeRequest(body)) {
          res.writeHead(400).end('no session');
          return;
        }
        const transport = new StreamableHTTPServerTransport({
          sessionIdGenerator: () => randomUUID(),
          onsessioninitialized: (id) => {
            sessions.set(id, { transport, server });
          },
          enableDnsRebindingProtection: local,
          allowedHosts: local ? allowedHosts : undefined,
        });
        transport.onclose = () => {
          if (transport.sessionId) sessions.delete(transport.sessionId);
        };
        const server = newServer();
        await server.connect(transport);
        await transport.handleRequest(req, res, body);
        return;
      }
      await session.transport.handleRequest(req, res);
    } catch (e) {
      log(`MCP request failed: ${(e as Error).message}`);
      if (!res.headersSent) res.writeHead(500).end();
    }
  });

  const wss = new WebSocketServer({ noServer: true, maxPayload: 4 * 1024 * 1024 });
  http.on('upgrade', (req, socket, head) => {
    const url = new URL(req.url ?? '/', 'http://relay');
    if (url.pathname !== '/agent' || !tokenMatches(req.headers.authorization, config.agentToken)) {
      socket.write('HTTP/1.1 401 Unauthorized\r\n\r\n');
      socket.destroy();
      return;
    }
    wss.handleUpgrade(req, socket, head, (ws) => registry.accept(ws, log));
  });

  return {
    http,
    registry,
    mcpServer: newServer,
    listen: () =>
      new Promise((resolve, reject) => {
        http.once('error', reject);
        http.listen(config.port, config.host, () => {
          const address = http.address();
          const port = typeof address === 'object' && address ? address.port : config.port;
          allowedHosts.push(`127.0.0.1:${port}`, `localhost:${port}`, `[::1]:${port}`);
          resolve(port);
        });
      }),
    close: async () => {
      for (const agent of registry.list()) agent.close('relay shutting down');
      for (const s of sessions.values()) await s.transport.close().catch(() => {});
      wss.close();
      await new Promise<void>((resolve) => http.close(() => resolve()));
    },
  };
}

async function readJson(req: IncomingMessage): Promise<unknown> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of req) {
    size += (chunk as Buffer).length;
    if (size > 4 * 1024 * 1024) throw new Error('request too large');
    chunks.push(chunk as Buffer);
  }
  return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}
