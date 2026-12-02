import type { IncomingMessage } from 'node:http';
import { timingSafeEqual } from 'node:crypto';

/** Who is calling: the account whose servers they may use. */
export interface Caller {
  owner: string;
  clientId: string;
  token: string;
}

/** A server plugin connecting: whose it is, and the name the relay already knows for it (paired servers). */
export interface AgentIdentity {
  owner: string;
  name?: string;
}

/** How the relay recognises AI clients and server plugins. */
export interface Authenticator {
  mcp(req: IncomingMessage): Promise<Caller | null>;
  agent(req: IncomingMessage): Promise<AgentIdentity | null>;
  /** Extra headers for a 401 on /mcp, e.g. where to find the OAuth metadata. */
  challenge(): Record<string, string>;
}

export function bearer(req: IncomingMessage): string | undefined {
  const h = req.headers.authorization;
  return h?.startsWith('Bearer ') ? h.slice(7) : undefined;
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
    async mcp(req) {
      const t = bearer(req);
      return tokenMatches(t, clientToken) ? { owner: 'self', clientId: 'token', token: t! } : null;
    },
    async agent(req) {
      return tokenMatches(bearer(req), agentToken) ? { owner: 'self' } : null;
    },
    challenge: () => ({ 'www-authenticate': 'Bearer' }),
  };
}
