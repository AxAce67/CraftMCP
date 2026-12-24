import { randomUUID } from 'node:crypto';
import { Server } from '@modelcontextprotocol/server';
import type { Agent, AgentRegistry, ToolSpec } from './agents.js';

export const VERSION = '0.4.7';

const INSTRUCTIONS = `CraftMCP connects you to Minecraft servers. Use list_servers to see which servers are connected.
Prefer reading (server_status, read_logs, read_file) before changing anything. Changed config files are backed up
automatically. Some actions need an admin to approve them in game; if a call waits, that is why.`;

interface Offered {
  spec: ToolSpec;
  servers: string[];
}

/** The tools of all agents, merged by name. */
export function offeredTools(agents: Agent[]): Offered[] {
  const byName = new Map<string, Offered>();
  for (const agent of agents) {
    for (const spec of agent.tools) {
      const entry = byName.get(spec.name) ?? { spec, servers: [] };
      entry.servers.push(agent.info.name);
      byName.set(spec.name, entry);
    }
  }
  return [...byName.values()].sort((a, b) => a.spec.name.localeCompare(b.spec.name));
}

/** With several servers, a tool takes a `server` argument naming where to run it. */
export function toolSchema(o: Offered, several: boolean): Record<string, unknown> {
  if (!several) return o.spec.inputSchema;
  const schema = structuredClone(o.spec.inputSchema) as {
    properties?: Record<string, unknown>;
    required?: string[];
  };
  schema.properties = {
    server: { type: 'string', enum: o.servers, description: 'The server to run this on (see list_servers).' },
    ...(schema.properties ?? {}),
  };
  schema.required = ['server', ...(schema.required ?? []).filter((r) => r !== 'server')];
  return schema;
}

/** One finished tool call, for the activity log. Never contains arguments or results. */
export interface CallRecord {
  /** Pairs the record with its start. */
  id: string;
  owner: string;
  server: string;
  tool: string;
  client: string;
  clientId: string;
  ok: boolean;
  ms: number;
}

/** A tool call that has just started, for the live view. */
export interface CallStart {
  id: string;
  owner: string;
  server: string;
  tool: string;
  client: string;
  at: number;
}

export interface McpOptions {
  timeoutMs: number;
  log: (msg: string) => void;
  record?: (call: CallRecord) => void;
  started?: (call: CallStart) => void;
  /** Public address of the website, for the icon and link AI apps may show (hosted relay only). */
  publicUrl?: string;
}

/**
 * The app's name from its User-Agent ("claude-code/2.1.0 (cli)" is claude-code). A 2025-era client says its name only
 * when it connects, and each later request is served on its own. The names of plain HTTP libraries say nothing.
 */
export function userAgentName(userAgent: string | null | undefined): string | undefined {
  const name = /^[A-Za-z0-9][\w.@ -]{0,59}?(?=\/|\s*\(|$)/.exec(userAgent?.trim() ?? '')?.[0];
  return name && !/^(node|node-fetch|undici|mozilla|axios|python.*|go-http-client|okhttp|curl|java.*|bun|deno|reqwest)$/i.test(name)
    ? name : undefined;
}

/**
 * An MCP server for one account. The relay builds one per request (or per stdio connection); it only ever sees
 * the servers of {@code owner}, and of those only the ones in {@code scope} when it is given (the app was limited to
 * some projects). The scope maps each server's name to its project, which list_servers shows.
 */
export function createMcpServer(registry: AgentRegistry, owner: string, options: McpOptions, clientId = '',
                                scope?: Record<string, string>, clientName?: string, userAgent?: string | null): Server {
  const visible = () => registry.list(owner).filter((a) => !scope || Object.hasOwn(scope, a.info.name));
  const server = new Server(
    {
      name: 'craftmcp', title: 'CraftMCP', version: VERSION,
      ...(options.publicUrl ? {
        websiteUrl: options.publicUrl,
        icons: [
          { src: `${options.publicUrl}/favicon.svg`, mimeType: 'image/svg+xml', sizes: ['any'] },
          { src: `${options.publicUrl}/icon-512.png`, mimeType: 'image/png', sizes: ['512x512'] },
        ],
      } : {}),
    },
    { capabilities: { tools: { listChanged: true } }, instructions: INSTRUCTIONS },
  );

  server.setRequestHandler('tools/list', async () => {
    const agents = visible();
    const several = agents.length > 1;
    return {
      tools: [
        {
          name: 'list_servers',
          description: 'The Minecraft servers connected to CraftMCP, with their software and version.',
          inputSchema: { type: 'object' as const, properties: {} },
          annotations: { readOnlyHint: true },
        },
        ...offeredTools(agents).map((o) => ({
          name: o.spec.name,
          description: o.spec.description,
          inputSchema: toolSchema(o, several) as { type: 'object'; [k: string]: unknown },
          annotations: { readOnlyHint: o.spec.level === 'read', destructiveHint: o.spec.level === 'dangerous' },
        })),
      ],
    };
  });

  server.setRequestHandler('tools/call', async (request) => {
    const { name } = request.params;
    const args = { ...((request.params.arguments ?? {}) as Record<string, unknown>) };
    const agents = visible();
    if (name === 'list_servers') {
      const text = agents.length === 0
        ? (scope && registry.list(owner).length > 0
          ? 'No server of the projects this app may use is connected. The account owner can change which projects it may use on the CraftMCP dashboard.'
          : 'No Minecraft server is connected. Install the CraftMCP plugin on the server and run /craftmcp pair there (or set relay.token for a relay you run yourself).')
        : agents.map((a) => `${a.info.name}: ${a.info.platform}, ${a.info.version} (CraftMCP ${a.info.plugin}, ${a.tools.length} tools)`
          + (scope ? `, project ${scope[a.info.name]}` : '')).join('\n');
      return { content: [{ type: 'text' as const, text }] };
    }
    let agent: Agent | undefined;
    if (agents.length === 1) {
      agent = agents[0];
      delete args.server;
    } else {
      const target = typeof args.server === 'string' ? args.server : undefined;
      delete args.server;
      agent = target ? agents.find((a) => a.info.name === target) : undefined;
      if (!agent) {
        return error(target ? `No connected server is called ${target}.` : 'Say which server to use with the server argument.');
      }
    }
    if (!agent) return error('No Minecraft server is connected.');
    if (!agent.tools.some((t) => t.name === name)) return error(`The server ${agent.info.name} has no tool ${name}.`);
    const client = clientName ?? server.getClientVersion()?.name ?? userAgentName(userAgent) ?? 'unknown client';
    options.log(`${client} -> ${agent.info.name}: ${name}`);
    const started = Date.now();
    const id = randomUUID();
    options.started?.({ id, owner, server: agent.info.name, tool: name, client, at: started });
    const result = await agent.call(name, args, client, options.timeoutMs);
    options.record?.({ id, owner, server: agent.info.name, tool: name, client, clientId, ok: !result.isError, ms: Date.now() - started });
    return { content: [{ type: 'text' as const, text: result.text }], isError: result.isError };
  });

  return server;
}

function error(text: string) {
  return { content: [{ type: 'text' as const, text }], isError: true };
}
