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
}

export interface ToolResult {
  isError: boolean;
  text: string;
}

interface Pending {
  resolve: (r: ToolResult) => void;
  timer: NodeJS.Timeout;
}

const NAME = /^[A-Za-z0-9_.-]{1,32}$/;

/** One connected server plugin. */
export class Agent {
  private readonly pending = new Map<string, Pending>();

  constructor(
    readonly info: ServerInfo,
    readonly tools: ToolSpec[],
    private readonly socket: WebSocket,
  ) {}

  call(tool: string, args: Record<string, unknown>, client: string, timeoutMs: number): Promise<ToolResult> {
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

  close(reason: string): void {
    this.failAll(reason);
    this.socket.close(1000, reason.slice(0, 120));
  }
}

/** Connected agents by server name. Emits `change` when the set of agents or their tools changes. */
export class AgentRegistry extends EventEmitter {
  private readonly agents = new Map<string, Agent>();

  list(): Agent[] {
    return [...this.agents.values()].sort((a, b) => a.info.name.localeCompare(b.info.name));
  }

  get(name: string): Agent | undefined {
    return this.agents.get(name);
  }

  /** Takes over a freshly authenticated socket. The agent is registered once its `hello` is valid. */
  accept(socket: WebSocket, log: (msg: string) => void): void {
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
        agent = new Agent(parsed.server, parsed.tools, socket);
        const previous = this.agents.get(agent.info.name);
        if (previous) previous.close('replaced by a new connection with the same name');
        this.agents.set(agent.info.name, agent);
        socket.send(JSON.stringify({ type: 'hello_ok' }));
        log(`agent ${agent.info.name} connected (${agent.info.version}, ${agent.tools.length} tools)`);
        this.emit('change');
        return;
      }
      if (msg.type === 'result' && typeof msg.id === 'string') {
        agent.settle(msg.id, { isError: msg.isError === true, text: String(msg.text ?? '') });
      }
    });

    socket.on('close', () => {
      clearTimeout(helloTimer);
      if (agent && this.agents.get(agent.info.name) === agent) {
        this.agents.delete(agent.info.name);
        agent.failAll(`The server ${agent.info.name} disconnected.`);
        log(`agent ${agent.info.name} disconnected`);
        this.emit('change');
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
    },
    tools,
  };
}
