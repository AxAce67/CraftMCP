import { setTimeout as sleep } from 'node:timers/promises';
import { createServer, type IncomingMessage, type Server as HttpServer } from 'node:http';
import express, { type Express } from 'express';
import { WebSocketServer, type WebSocket } from 'ws';
import { createMcpHandler } from '@modelcontextprotocol/server';
import { serveStdio } from '@modelcontextprotocol/server/stdio';
import { localhostHostValidation, toNodeHandler } from '@modelcontextprotocol/node';
import { AgentRegistry } from './agents.js';
import type { Authenticator } from './auth.js';
import { createMcpServer, type McpOptions } from './mcp.js';

export interface RelayOptions {
  host: string;
  port: number;
  timeoutMs: number;
  auth: Authenticator;
  log: (msg: string) => void;
  /** Serve MCP over HTTP at /mcp (off in stdio mode). */
  mcpOverHttp?: boolean;
  /** Extra routes (login pages, OAuth, pairing) added before the MCP route. */
  routes?: (app: Express, registry: AgentRegistry) => void;
  /** Called after every tool call (activity log). */
  record?: McpOptions['record'];
  started?: McpOptions['started'];
  /** Public address of the website (hosted relay). */
  publicUrl?: string;
  /** WebSocket paths that need no token, e.g. /pair, with their handlers. */
  sockets?: Record<string, (ws: WebSocket, req: IncomingMessage) => void>;
}

export interface Relay {
  http: HttpServer;
  registry: AgentRegistry;
  listen(): Promise<number>;
  /** @param drainMs how long running tool calls may take to finish; idle servers are let go at once */
  close(drainMs?: number): Promise<void>;
  /** MCP over stdin/stdout for one account, for clients that start the relay themselves. */
  serveStdio(owner: string): void;
}

/** The relay: agents connect to /agent over WebSocket, AI clients use MCP at /mcp (2026-07-28 and 2025-era). */
export function createRelay(options: RelayOptions): Relay {
  const { auth, log } = options;
  const registry = new AgentRegistry();
  const local = ['127.0.0.1', 'localhost', '::1'].includes(options.host);
  const mcpOptions: McpOptions = { timeoutMs: options.timeoutMs, log, record: options.record, started: options.started, publicUrl: options.publicUrl };

  const handler = createMcpHandler((ctx) =>
    createMcpServer(registry, String(ctx.authInfo?.extra?.owner ?? ''), mcpOptions, ctx.authInfo?.clientId ?? '',
      ctx.authInfo?.extra?.scope as Record<string, string> | undefined, ctx.authInfo?.extra?.clientName as string | undefined,
      ctx.requestInfo?.headers.get('user-agent')), {
    onerror: (e) => log(`MCP: ${e.message}`),
  });
  const mcp = toNodeHandler({
    fetch: auth.mcp((request, caller) =>
      handler.fetch(request, {
        authInfo: { token: caller.token, clientId: caller.clientId, scopes: [], extra: { owner: caller.owner, scope: caller.scope, clientName: caller.clientName } },
      }),
    ),
  });
  registry.on('change', () => handler.notify.toolsChanged());

  const app = express();
  app.disable('x-powered-by');
  const hostCheck = local ? localhostHostValidation() : null;
  app.get('/health', (_req, res) => {
    res.json({ ok: true });
  });
  options.routes?.(app, registry);
  if (options.mcpOverHttp !== false) {
    app.all('/mcp', async (req, res) => {
      if (hostCheck && !hostCheck(req, res)) return;
      try {
        await mcp(req as never, res as never);
      } catch (e) {
        log(`MCP request failed: ${(e as Error).message}`);
        if (!res.headersSent) res.status(500).end();
      }
    });
  }

  const http = createServer(app);
  const wss = new WebSocketServer({ noServer: true, maxPayload: 4 * 1024 * 1024 });
  // Every socket needs an error listener: without one, a single broken connection ends the process.
  wss.on('connection', (ws: WebSocket) => ws.on('error', () => ws.terminate()));
  http.on('upgrade', async (req, socket, head) => {
    socket.on('error', () => socket.destroy());
    let path: string;
    try {
      path = new URL(req.url ?? '/', 'http://relay').pathname;
    } catch {
      socket.end('HTTP/1.1 400 Bad Request\r\n\r\n');
      return;
    }
    const upgrade = (use: (ws: WebSocket) => void) => wss.handleUpgrade(req, socket, head, (ws) => {
      wss.emit('connection', ws, req);
      use(ws);
    });
    const open = options.sockets?.[path];
    if (open) {
      upgrade((ws) => open(ws, req));
      return;
    }
    let identity = null;
    try {
      identity = path === '/agent' ? await auth.agent(req) : null;
    } catch (e) {
      log(`agent authentication failed: ${(e as Error).message}`);
      socket.write('HTTP/1.1 503 Service Unavailable\r\n\r\n');
      socket.destroy();
      return;
    }
    if (!identity) {
      socket.write('HTTP/1.1 401 Unauthorized\r\n\r\n');
      socket.destroy();
      return;
    }
    upgrade((ws) => registry.accept(ws, log, identity.owner, identity.name, identity.mode ?? null));
  });

  return {
    http,
    registry,
    listen: () =>
      new Promise((resolve, reject) => {
        http.once('error', reject);
        http.listen(options.port, options.host, () => {
          const address = http.address();
          resolve(typeof address === 'object' && address ? address.port : options.port);
        });
      }),
    close: async (drainMs = 0) => {
      const closed = new Promise<void>((resolve) => http.close(() => resolve()));
      const deadline = Date.now() + drainMs;
      while (registry.all().some((a) => a.busy) && Date.now() < deadline) {
        for (const agent of registry.all()) if (!agent.busy) agent.close('relay restarting');
        await sleep(100);
      }
      for (const agent of registry.all()) agent.close('relay restarting');
      // The answers of the last calls are still being written.
      if (drainMs) await sleep(200);
      await handler.close();
      wss.close();
      http.closeAllConnections();
      await closed;
    },
    serveStdio: (owner) => {
      serveStdio(() => createMcpServer(registry, owner, mcpOptions));
    },
  };
}
