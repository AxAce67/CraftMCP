/**
 * The status page's data. The checks themselves run elsewhere (Kener, on another server, every minute), so they
 * keep counting while this site is down; this reads Kener's public day bars and keeps them for a minute.
 */

/** The parts of CraftMCP that Kener checks, in the order the page shows them. */
export const COMPONENTS = ['craftmcp-web', 'craftmcp-db', 'craftmcp-mcp', 'craftmcp-relay', 'craftmcp-download'] as const;
export type Component = (typeof COMPONENTS)[number];
export type State = 'up' | 'degraded' | 'down' | 'maintenance' | 'unknown';

export interface StatusDay {
  /** Start of the day in Japan, Unix seconds. The rest are minutes. */
  ts: number;
  up: number;
  degraded: number;
  down: number;
  maintenance: number;
}

export interface StatusReport {
  /** The worst current state of all parts. */
  overall: State;
  components: { id: Component; state: State; uptime: number | null; days: StatusDay[] }[];
  days: number;
  checkedAt: string;
  /** Where the checks are kept, also readable when this site is down. */
  source: string;
}

interface KenerBar {
  currentStatus?: string;
  uptime?: string;
  uptimeData?: { ts: number; countOfUp: number; countOfDown: number; countOfDegraded: number; countOfMaintenance: number }[];
}

const DAYS = 90;
const DAY = 86_400_000;
const JST = 9 * 3_600_000;
/** Minutes between two checks, where it is not one: Kener counts checks, not minutes. */
const EVERY: Partial<Record<Component, number>> = { 'craftmcp-download': 5 };
const TTL = 60_000;
const ORDER: State[] = ['up', 'maintenance', 'unknown', 'degraded', 'down'];

const state = (s: string | undefined): State =>
  s === 'UP' ? 'up' : s === 'DOWN' ? 'down' : s === 'DEGRADED' ? 'degraded' : s === 'MAINTENANCE' ? 'maintenance' : 'unknown';

/** The next midnight in Japan, Unix seconds, so each bar is one day there. */
export const endOfJstDay = (now: number) => (Math.floor((now + JST) / DAY + 1) * DAY - JST) / 1000;

export class StatusSource {
  private cached: { at: number; report: StatusReport } | null = null;
  private pending: Promise<StatusReport> | null = null;

  constructor(private readonly kener: string, private readonly log: (m: string) => void,
              private readonly fetcher: typeof fetch = fetch) {}

  report(): Promise<StatusReport> {
    if (this.cached && Date.now() - this.cached.at < TTL) return Promise.resolve(this.cached.report);
    this.pending ??= this.load().finally(() => { this.pending = null; });
    return this.pending;
  }

  private async load(): Promise<StatusReport> {
    let bars: Record<string, KenerBar> = {};
    try {
      const endOfDay = endOfJstDay(Date.now());
      const url = `${this.kener}/dashboard-apis/monitor-bars?days=${DAYS}&endOfDayTodayAtTz=${endOfDay}&tags=${COMPONENTS.join(',')}`;
      const res = await this.fetcher(url, { headers: { 'user-agent': 'CraftMCP-relay' }, signal: AbortSignal.timeout(8000) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      bars = ((await res.json()) as { data?: Record<string, KenerBar> }).data ?? {};
    } catch (e) {
      this.log(`could not read the status checks: ${(e as Error).message}`);
      // Keep showing the last answer rather than nothing, and ask again after the usual wait.
      if (this.cached) {
        this.cached = { at: Date.now(), report: this.cached.report };
        return this.cached.report;
      }
    }
    const components = COMPONENTS.map((id) => {
      const b = bars[id];
      const every = EVERY[id] ?? 1;
      const uptime = b?.uptime !== undefined && b.uptime !== '-' ? Number.parseFloat(b.uptime) : null;
      return {
        id,
        state: state(b?.currentStatus),
        uptime: uptime !== null && Number.isFinite(uptime) ? uptime : null,
        days: (b?.uptimeData ?? []).map((d) => ({
          ts: d.ts, up: d.countOfUp * every, degraded: d.countOfDegraded * every, down: d.countOfDown * every,
          maintenance: d.countOfMaintenance * every,
        })),
      };
    });
    const report: StatusReport = {
      overall: components.reduce<State>((w, c) => (ORDER.indexOf(c.state) > ORDER.indexOf(w) ? c.state : w), 'up'),
      components,
      days: DAYS,
      checkedAt: new Date().toISOString(),
      source: this.kener,
    };
    this.cached = { at: Date.now(), report };
    return report;
  }
}
