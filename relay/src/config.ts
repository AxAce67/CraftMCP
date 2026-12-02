import { randomBytes } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';

export interface RelayConfig {
  host: string;
  port: number;
  /** Given to AI clients (MCP). */
  clientToken: string;
  /** Given to server plugins. */
  agentToken: string;
  timeoutMs: number;
}

const DEFAULTS = { host: '127.0.0.1', port: 8787, timeoutMs: 120_000 };

export function newToken(): string {
  return randomBytes(24).toString('base64url');
}

/**
 * Settings come from the file (created with fresh tokens on first start), then environment variables
 * (CRAFTMCP_HOST, CRAFTMCP_PORT, CRAFTMCP_CLIENT_TOKEN, CRAFTMCP_AGENT_TOKEN, CRAFTMCP_TIMEOUT_MS).
 */
export function loadConfig(file: string, env: NodeJS.ProcessEnv): { config: RelayConfig; created: boolean } {
  let stored: Partial<RelayConfig> = {};
  let created = false;
  if (existsSync(file)) {
    stored = JSON.parse(readFileSync(file, 'utf8')) as Partial<RelayConfig>;
  } else if (!env.CRAFTMCP_CLIENT_TOKEN || !env.CRAFTMCP_AGENT_TOKEN) {
    stored = { clientToken: newToken(), agentToken: newToken() };
    writeFileSync(file, JSON.stringify(stored, null, 2) + '\n', { mode: 0o600 });
    created = true;
  }
  const config: RelayConfig = {
    host: env.CRAFTMCP_HOST ?? stored.host ?? DEFAULTS.host,
    port: Number(env.CRAFTMCP_PORT ?? stored.port ?? DEFAULTS.port),
    clientToken: env.CRAFTMCP_CLIENT_TOKEN ?? stored.clientToken ?? '',
    agentToken: env.CRAFTMCP_AGENT_TOKEN ?? stored.agentToken ?? '',
    timeoutMs: Number(env.CRAFTMCP_TIMEOUT_MS ?? stored.timeoutMs ?? DEFAULTS.timeoutMs),
  };
  if (config.clientToken.length < 16 || config.agentToken.length < 16) {
    throw new Error('clientToken and agentToken must be at least 16 characters');
  }
  if (config.clientToken === config.agentToken) {
    throw new Error('clientToken and agentToken must differ');
  }
  if (!Number.isInteger(config.port) || config.port < 1 || config.port > 65535) {
    throw new Error(`invalid port ${config.port}`);
  }
  return { config, created };
}
