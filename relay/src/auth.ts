import type { IncomingMessage } from 'node:http';
import { timingSafeEqual } from 'node:crypto';

/** Who is calling: the account whose servers they may use. */
export interface Caller {
  owner: string;
  clientId: string;
  token: string;
  /** The servers this caller may use, by name, with the project each is in. Absent: all of the owner's servers. */
  scope?: Record<string, string>;
  /** The name the app was registered with, when known; shown to people instead of what the client calls itself. */
  clientName?: string;
}

/** A server plugin connecting: whose it is, and the name the relay already knows for it (paired servers). */
export interface AgentIdentity {
  owner: string;
  name?: string;
  /** The mode chosen on the dashboard, sent to the plugin as it connects. */
  mode?: string | null;
}

/** Serves one authenticated MCP request. */
export type McpServe = (request: Request, caller: Caller) => Promise<Response>;

/** How the relay recognises AI clients and server plugins. */
export interface Authenticator {
  /** Wraps MCP serving: authenticates each request and answers 401 with the right challenge otherwise. */
  mcp(serve: McpServe): (request: Request) => Promise<Response>;
  agent(req: IncomingMessage): Promise<AgentIdentity | null>;
}

export function bearer(header: string | null | undefined): string | undefined {
  return header?.startsWith('Bearer ') ? header.slice(7) : undefined;
}

export function tokenMatches(given: string | undefined, token: string): boolean {
  if (!given) return false;
  const a = Buffer.from(given);
  const b = Buffer.from(token);
  return a.length === b.length && timingSafeEqual(a, b);
}

/** A relay you run yourself: one account ("self") and two fixed tokens from the config. */
export function tokenAuth(clientToken: string, agentToken: string): Authenticator {
  return {
    mcp: (serve) => async (request) => {
      const t = bearer(request.headers.get('authorization'));
      if (!tokenMatches(t, clientToken)) {
        return new Response(JSON.stringify({ error: 'unauthorized' }), {
          status: 401,
          headers: { 'content-type': 'application/json', 'www-authenticate': 'Bearer' },
        });
      }
      return serve(request, { owner: 'self', clientId: 'token', token: t! });
    },
    async agent(req) {
      return tokenMatches(bearer(req.headers.authorization), agentToken) ? { owner: 'self' } : null;
    },
  };
}
