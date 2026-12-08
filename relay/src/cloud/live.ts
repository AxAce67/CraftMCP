import type { CallRecord, CallStart } from '../mcp.js';

/** What the live view of the dashboard is sent. Never contains arguments or results. */
export type LiveEvent =
  | { kind: 'start'; id: string; server: string; tool: string; client: string; at: number }
  | { kind: 'end'; id: string; server: string; tool: string; client: string; ok: boolean; ms: number; at: number };

/** Something on the dashboard changed and should be read again: the servers (online, mode, name) or the approvals. */
export type LiveSignal = { kind: 'signal'; what: 'servers' | 'approvals' };

type Listener = (e: LiveEvent | LiveSignal) => void;

const MAX_LISTENERS = 10;

/** Tool calls as they start and end, per account, for the dashboard's live view. Kept in memory only. */
export class LiveFeed {
  private readonly listeners = new Map<string, Set<Listener>>();
  private readonly running = new Map<string, Map<string, LiveEvent & { kind: 'start' }>>();

  start(call: CallStart): void {
    const e = { kind: 'start' as const, id: call.id, server: call.server, tool: call.tool, client: call.client, at: call.at };
    let mine = this.running.get(call.owner);
    if (!mine) this.running.set(call.owner, (mine = new Map()));
    mine.set(call.id, e);
    this.emit(call.owner, e);
  }

  end(call: CallRecord): void {
    const mine = this.running.get(call.owner);
    mine?.delete(call.id);
    if (mine?.size === 0) this.running.delete(call.owner);
    this.emit(call.owner, { kind: 'end', id: call.id, server: call.server, tool: call.tool, client: call.client,
      ok: call.ok, ms: call.ms, at: Date.now() });
  }

  /** Tells the account's open dashboards to read the servers or the approvals again. */
  signal(owner: string, what: LiveSignal['what']): void {
    this.emit(owner, { kind: 'signal', what });
  }

  /** The calls of an account that are still running. */
  runningOf(owner: string): LiveEvent[] {
    return [...(this.running.get(owner)?.values() ?? [])];
  }

  /** Returns a function that stops listening, or null when the account already has too many listeners. */
  subscribe(owner: string, listener: Listener): (() => void) | null {
    let set = this.listeners.get(owner);
    if (!set) this.listeners.set(owner, (set = new Set()));
    if (set.size >= MAX_LISTENERS) return null;
    set.add(listener);
    return () => {
      set.delete(listener);
      if (set.size === 0) this.listeners.delete(owner);
    };
  }

  private emit(owner: string, e: LiveEvent | LiveSignal): void {
    for (const l of this.listeners.get(owner) ?? []) {
      try {
        l(e);
      } catch {
        // a closed connection; it is removed when it closes
      }
    }
  }
}
