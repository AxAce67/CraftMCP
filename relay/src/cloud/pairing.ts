import { randomInt } from 'node:crypto';
import type { IncomingMessage } from 'node:http';
import type { WebSocket } from 'ws';
import { parseHello, type ServerInfo } from '../agents.js';

const ALPHABET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
const TTL_MS = 10 * 60_000;
/** Pending codes per address, so one client cannot fill the table. */
const PER_ADDRESS = 5;

export interface PendingPair {
  code: string;
  address: string;
  info: ServerInfo;
  expires: number;
  socket: WebSocket;
}

export function newCode(): string {
  let s = '';
  for (let i = 0; i < 8; i++) s += ALPHABET[randomInt(ALPHABET.length)];
  return `${s.slice(0, 4)}-${s.slice(4)}`;
}

export function normaliseCode(input: string): string {
  const s = input.toUpperCase().replace(/[^0-9A-Z]/g, '');
  return s.length === 8 ? `${s.slice(0, 4)}-${s.slice(4)}` : '';
}

/**
 * Servers waiting to be paired. A plugin opens /pair, gets a code, the owner confirms it on the website while
 * signed in, and the plugin receives its token over the same socket.
 */
export class Pairings {
  private readonly pending = new Map<string, PendingPair>();

  constructor(private readonly publicUrl: string, private readonly log: (m: string) => void,
              private readonly ipHeader?: string) {
    setInterval(() => this.expire(), 30_000).unref();
  }

  accept(socket: WebSocket, req: IncomingMessage): void {
    const forwarded = this.ipHeader ? req.headers[this.ipHeader] : undefined;
    const address = (Array.isArray(forwarded) ? forwarded[0] : forwarded)?.split(',')[0].trim() || req.socket.remoteAddress || '';
    let code: string | undefined;
    const close = () => {
      if (code) this.pending.delete(code);
    };
    socket.on('close', close);
    socket.on('message', (data) => {
      if (code) return;
      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(data.toString());
      } catch {
        socket.close(1008, 'invalid JSON');
        return;
      }
      const parsed = msg.type === 'pair' ? parseHello({ ...msg, tools: [] }) : 'expected pair';
      if (typeof parsed === 'string') {
        socket.send(JSON.stringify({ type: 'error', message: parsed }));
        socket.close(1008, parsed.slice(0, 120));
        return;
      }
      const fromAddress = [...this.pending.values()].filter((p) => p.address === address).length;
      if (this.pending.size > 10_000 || fromAddress >= PER_ADDRESS) {
        socket.send(JSON.stringify({ type: 'error', message: 'too many pending pairings, try again later' }));
        socket.close(1013, 'busy');
        return;
      }
      do code = newCode(); while (this.pending.has(code));
      this.pending.set(code, { code, address, info: parsed.server, expires: Date.now() + TTL_MS, socket });
      socket.send(JSON.stringify({
        type: 'pair_code', code, url: `${this.publicUrl}/pair?code=${code}`, expiresIn: TTL_MS / 1000,
      }));
      this.log(`pairing code issued for ${parsed.server.name}`);
    });
  }

  get(code: string): PendingPair | undefined {
    const p = this.pending.get(normaliseCode(code));
    return p && p.expires > Date.now() ? p : undefined;
  }

  /** Hands the token to the waiting plugin and forgets the code. */
  complete(code: string, token: string, name: string, account: string): boolean {
    const p = this.get(code);
    if (!p) return false;
    this.pending.delete(p.code);
    p.socket.send(JSON.stringify({ type: 'paired', token, name, account }));
    p.socket.close(1000, 'paired');
    return true;
  }

  private expire(): void {
    const now = Date.now();
    for (const [code, p] of this.pending) {
      if (p.expires <= now) {
        this.pending.delete(code);
        p.socket.send(JSON.stringify({ type: 'error', message: 'the pairing code expired' }));
        p.socket.close(1000, 'expired');
      }
    }
  }
}
