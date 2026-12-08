import { EventEmitter } from 'node:events';
import { randomUUID } from 'node:crypto';
import type { WebSocket } from 'ws';

export const PROTOCOL = 1;

export interface ToolSpec {
  name: string;
  description: string;
  inputSchema: Record<string, unknown>;
  level: string;
}

export interface ServerInfo {
  name: string;
  platform: string;
  version: string;
  plugin: string;
  /** The levels the server lets the AI use (informational; the plugin enforces them). */
  allowed: string[];
  /** The mode in effect and the highest the dashboard may choose (plugins from 0.4.0; older ones send neither). */
  mode?: string;
  maxMode?: string;
}

/** From least to most free. */
export const MODES = ['read', 'ask', 'auto', 'full'] as const;
export type ModeName = (typeof MODES)[number];
export const isMode = (v: unknown): v is ModeName => typeof v === 'string' && (MODES as readonly string[]).includes(v);
/** The lower of two modes. */
export const atMost = (mode: ModeName, max: ModeName): ModeName => (MODES.indexOf(mode) <= MODES.indexOf(max) ? mode : max);

export interface ToolResult {
  isError: boolean;
  text: string;
}

/** A dangerous call waiting for someone to approve it (in game, in the console, or on the dashboard). */
export interface ApprovalRequest {
  id: string;
  client: string;
  tool: string;
  summary: string;
  expiresAt: number;
  openedAt: number;
  /** What it would change (a diff of a config file, secrets hidden), when the server sends one. */
  preview?: string;
}

interface Pending {
  resolve: (r: ToolResult) => void;
  timer: NodeJS.Timeout;
}

const NAME = /^[A-Za-z0-9_.-]{1,32}$/;

/**
 * CraftMCP versions whose update_craftmcp moves the old jar out and then fails before the new one is in place (paths
 * given relative on Paper and Velocity), leaving the server without CraftMCP. The relay does not let it run.
 */
export const BROKEN_UPDATE = new Set(['0.4.1', '0.4.2']);

/** One connected server plugin. */
export class Agent {
  private readonly pending = new Map<string, Pending>();
  readonly approvals = new Map<string, ApprovalRequest>();

  constructor(
    /** The account the server belongs to ("self" for a relay you run yourself). */
    readonly owner: string,
    readonly info: ServerInfo,
    readonly tools: ToolSpec[],
    private readonly socket: WebSocket,
  ) {}

  call(tool: string, args: Record<string, unknown>, client: string, timeoutMs: number): Promise<ToolResult> {
    if (tool === 'update_craftmcp' && args.check !== true && BROKEN_UPDATE.has(this.info.plugin)) {
      return Promise.resolve({ isError: true, text: `update_craftmcp of CraftMCP ${this.info.plugin} can leave the server`
        + ' without CraftMCP, so it is turned off. Nothing was changed. Replace the jar by hand from'
        + ' https://craftmcp.aki.sh/download and restart the server.' });
    }
    const id = randomUUID();
    return new Promise((resolve) => {
      const timer = setTimeout(() => {
        this.pending.delete(id);
        resolve({ isError: true, text: `The server ${this.info.name} did not answer within ${timeoutMs / 1000} s.` });
      }, timeoutMs);
      this.pending.set(id, { resolve, timer });
      this.socket.send(JSON.stringify({ type: 'call', id, tool, arguments: args, client }));
    });
  }

  /** @internal */
  settle(id: string, result: ToolResult): void {
    const p = this.pending.get(id);
    if (p) {
      clearTimeout(p.timer);
      this.pending.delete(id);
      p.resolve(result);
    }
  }

  /** @internal */
  failAll(reason: string): void {
    for (const [id, p] of this.pending) {
      clearTimeout(p.timer);
      p.resolve({ isError: true, text: reason });
      this.pending.delete(id);
    }
  }

  /** Tells the plugin the mode chosen on the dashboard (null: its config.yml's). It answers with mode_ok. */
  setMode(mode: ModeName | null): void {
    this.socket.send(JSON.stringify({ type: 'mode', mode }));
  }

  /** Answers an approval request on behalf of the account owner. */
  answerApproval(id: string, approve: boolean, by: string): boolean {
    if (!this.approvals.has(id)) return false;
    this.socket.send(JSON.stringify({ type: 'approval_answer', id, approve, by }));
    return true;
  }

  close(reason: string): void {
    this.failAll(reason);
    this.socket.close(1000, reason.slice(0, 120));
  }
}

/**
 * Connected agents, by owner and server name. Each owner only ever sees their own servers. Emits `change` with
 * the owner when the set of agents or their tools changes, `connected` and `disconnected` with the agent, and
 * `approval` / `approval_closed` with the agent and the request.
 */
export class AgentRegistry extends EventEmitter {
  private readonly agents = new Map<string, Agent>();

  private static key(owner: string, name: string): string {
    return `${owner}\u0000${name}`;
  }

  list(owner: string): Agent[] {
    return [...this.agents.values()]
      .filter((a) => a.owner === owner)
      .sort((a, b) => a.info.name.localeCompare(b.info.name));
  }

  /** Every connected agent, of every account. */
  all(): Agent[] {
    return [...this.agents.values()];
  }

  owners(): string[] {
    return [...this.agents.values()].map((a) => a.owner);
  }

  get(owner: string, name: string): Agent | undefined {
    return this.agents.get(AgentRegistry.key(owner, name));
  }

  /**
   * Takes over a freshly authenticated socket. The agent is registered once its `hello` is valid.
   * @param fixedName when the relay already knows the server (paired servers), the name it must use
   */
  accept(socket: WebSocket, log: (msg: string) => void, owner: string, fixedName?: string, chosenMode: string | null = null): void {
    let agent: Agent | undefined;
    const fail = (message: string) => {
      socket.send(JSON.stringify({ type: 'error', message }));
      socket.close(1008, message.slice(0, 120));
    };
    const helloTimer = setTimeout(() => {
      if (!agent) fail('no hello received');
    }, 10_000);

    socket.on('message', (data) => {
      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(data.toString());
      } catch {
        return fail('invalid JSON');
      }
      if (msg.type === 'ping') {
        socket.send(JSON.stringify({ type: 'pong' }));
        return;
      }
      if (msg.type === 'pong') return;
      if (!agent) {
        if (msg.type !== 'hello') return fail('expected hello');
        const parsed = parseHello(msg);
        if (typeof parsed === 'string') return fail(parsed);
        clearTimeout(helloTimer);
        const server = fixedName ? { ...parsed.server, name: fixedName } : parsed.server;
        // The plugin takes the dashboard's mode with hello_ok, up to its own max-mode.
        if (isMode(chosenMode) && isMode(server.maxMode)) server.mode = atMost(chosenMode, server.maxMode);
        agent = new Agent(owner, server, parsed.tools, socket);
        const key = AgentRegistry.key(owner, server.name);
        const previous = this.agents.get(key);
        if (previous) previous.close('replaced by a new connection with the same name');
        this.agents.set(key, agent);
        socket.send(JSON.stringify({ type: 'hello_ok', features: ['approvals'], ...(isMode(chosenMode) ? { mode: chosenMode } : {}) }));
        log(`agent ${server.name} of ${owner} connected (${server.version}, ${agent.tools.length} tools)`);
        this.emit('change', owner);
        this.emit('connected', agent);
        return;
      }
      if (msg.type === 'mode_ok' && isMode(msg.mode)) {
        agent.info.mode = msg.mode;
        if (isMode(msg.maxMode)) agent.info.maxMode = msg.maxMode;
        this.emit('change', owner);
      }
      if (msg.type === 'result' && typeof msg.id === 'string') {
        agent.settle(msg.id, { isError: msg.isError === true, text: String(msg.text ?? '') });
      }
      if (msg.type === 'approval' && typeof msg.id === 'string' && /^\d{4}$/.test(msg.id) && agent.approvals.size < 50) {
        const request: ApprovalRequest = {
          id: msg.id,
          client: String(msg.client ?? '').slice(0, 100),
          tool: String(msg.tool ?? '').slice(0, 64),
          summary: String(msg.summary ?? '').slice(0, 500),
          expiresAt: Math.min(Number(msg.expiresAt) || 0, Date.now() + 3_600_000),
          openedAt: Date.now(),
          ...(typeof msg.preview === 'string' && msg.preview ? { preview: msg.preview.slice(0, 70_000) } : {}),
        };
        agent.approvals.set(request.id, request);
        this.emit('approval', agent, request);
      }
      if (msg.type === 'approval_closed' && typeof msg.id === 'string') {
        const request = agent.approvals.get(msg.id);
        if (request) {
          agent.approvals.delete(msg.id);
          this.emit('approval_closed', agent, request, String(msg.outcome ?? ''), String(msg.by ?? ''));
        }
      }
    });

    socket.on('close', () => {
      clearTimeout(helloTimer);
      const key = agent && AgentRegistry.key(agent.owner, agent.info.name);
      if (agent && key && this.agents.get(key) === agent) {
        this.agents.delete(key);
        agent.failAll(`The server ${agent.info.name} disconnected.`);
        log(`agent ${agent.info.name} of ${agent.owner} disconnected`);
        agent.approvals.clear();
        this.emit('change', agent.owner);
        this.emit('disconnected', agent);
      }
    });
  }
}

export function parseHello(msg: Record<string, unknown>): { server: ServerInfo; tools: ToolSpec[] } | string {
  if (msg.protocol !== PROTOCOL) return `unsupported protocol ${String(msg.protocol)}, expected ${PROTOCOL}`;
  const s = msg.server as Record<string, unknown> | undefined;
  if (!s || typeof s.name !== 'string' || !NAME.test(s.name)) {
    return 'server.name must be 1-32 letters, digits, dots, dashes or underscores';
  }
  if (!Array.isArray(msg.tools)) return 'tools must be an array';
  const tools: ToolSpec[] = [];
  const seen = new Set<string>();
  for (const t of msg.tools as Record<string, unknown>[]) {
    if (!t || typeof t.name !== 'string' || !/^[a-z][a-z0-9_]{0,63}$/.test(t.name) || seen.has(t.name)) {
      return `invalid or duplicate tool name ${String(t?.name)}`;
    }
    if (typeof t.inputSchema !== 'object' || t.inputSchema === null) return `tool ${t.name} has no inputSchema`;
    seen.add(t.name);
    tools.push({
      name: t.name,
      description: String(t.description ?? ''),
      inputSchema: t.inputSchema as Record<string, unknown>,
      level: String(t.level ?? 'read'),
    });
  }
  return {
    server: {
      name: s.name,
      platform: String(s.platform ?? 'unknown'),
      version: String(s.version ?? ''),
      plugin: String(s.plugin ?? ''),
      allowed: Array.isArray(s.allowed) ? s.allowed.filter((l): l is string => typeof l === 'string').slice(0, 8) : [],
      ...(isMode(s.mode) && isMode(s.maxMode) ? { mode: s.mode, maxMode: s.maxMode } : {}),
    },
    tools,
  };
}
