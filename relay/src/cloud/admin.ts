import type { Pool } from 'pg';
import type { AgentRegistry } from '../agents.js';
import type { Downloads, DownloadStats } from './downloads.js';
import type { Releases } from './releases.js';

export interface Count { key: string; count: number }
export interface Group { key: string; count: number; connected: number }

/** The site's own numbers for its admins. Only counts: no names, addresses or contents of any account. */
export interface Overview {
  days: number;
  accounts: { total: number; new: number; daily: { day: string; count: number }[] };
  servers: {
    paired: number;
    /** Connected at least once in the period. */
    active: number;
    connected: number;
    software: Group[];
    minecraft: Group[];
    plugin: Group[];
  };
  ai: {
    calls: number;
    failed: number;
    /** Accounts with at least one call in the period. */
    accounts: number;
    daily: { day: string; count: number; failed: number }[];
    tools: { key: string; count: number; failed: number; ms: number }[];
    clients: Count[];
    /** Apps that have been granted access, by name. */
    apps: Count[];
  };
  downloads: DownloadStats & {
    github: { total: number; latest: { version: string; total: number } | null };
    modrinth: number | null;
  };
}

/** "Paper 1.21.11-58-abc (MC: 1.21.11)" -> Paper; the first word of what the server reported. */
export function software(version: string, platform: string): string {
  const first = version.trim().split(/\s+/)[0];
  return first && /^[A-Za-z]/.test(first) ? first : platform || 'unknown';
}

/** The Minecraft version in what the server reported; none for a proxy. */
export function minecraft(version: string, platform: string): string {
  if (platform === 'velocity') return '-';
  const mc = /\(MC: ([\d.]+)\)/.exec(version) ?? /\b(\d+\.\d+(?:\.\d+)?)\b/.exec(version);
  return mc ? mc[1] : 'unknown';
}

function group(rows: { key: string; connected: boolean }[]): Group[] {
  const map = new Map<string, Group>();
  for (const r of rows) {
    const g = map.get(r.key) ?? { key: r.key, count: 0, connected: 0 };
    g.count++;
    if (r.connected) g.connected++;
    map.set(r.key, g);
  }
  return [...map.values()].sort((a, b) => b.count - a.count || a.key.localeCompare(b.key));
}

const MODRINTH_TTL = 10 * 60_000;

export class AdminStats {
  private modrinth: { at: number; value: number | null } = { at: 0, value: null };

  constructor(private readonly db: Pool, private readonly registry: AgentRegistry, private readonly downloads: Downloads,
              private readonly releases: Releases, private readonly modrinthProject: string,
              private readonly log: (m: string) => void, private readonly fetcher: typeof fetch = fetch) {}

  async overview(days: number): Promise<Overview> {
    days = Math.min(Math.max(Math.floor(days) || 30, 1), 366);
    const since = `(now() at time zone 'utc')::date - ($1::int - 1)`;
    const series = `generate_series(${since}, (now() at time zone 'utc')::date, interval '1 day') d`;
    const q = (sql: string, params: unknown[] = [days]) => this.db.query(sql, params);
    const [users, signups, serverRows, calls, tools, clients, apps, active, own, releases, modrinth] = await Promise.all([
      q(`select count(*)::int as total, (count(*) filter (where "createdAt" >= ${since}))::int as new from "user"`),
      q(`select to_char(d, 'YYYY-MM-DD') as day, count(u.id)::int as count from ${series}
         left join "user" u on (u."createdAt" at time zone 'utc')::date = d::date group by d order by d`),
      q(`select owner_id, name, platform, version, plugin, last_seen >= ${since} as active from craftmcp_server`),
      q(`select to_char(d, 'YYYY-MM-DD') as day, count(a.id)::int as count, (count(a.id) filter (where not a.ok))::int as failed
         from ${series} left join craftmcp_activity a on (a.at at time zone 'utc')::date = d::date group by d order by d`),
      q(`select tool as key, count(*)::int as count, (count(*) filter (where not ok))::int as failed, round(avg(ms))::int as ms
         from craftmcp_activity where at >= ${since} group by tool order by count desc, tool limit 30`),
      q(`select coalesce(nullif(client, ''), 'unknown') as key, count(*)::int as count from craftmcp_activity
         where at >= ${since} group by 1 order by count desc limit 15`),
      q(`select coalesce(nullif(c.name, ''), 'unknown') as key, count(distinct x."userId")::int as count
         from "oauthConsent" x join "oauthClient" c on c."clientId" = x."clientId" group by 1 order by count desc limit 15`, [])
        .catch(() => ({ rows: [] })),
      q(`select count(distinct owner_id)::int as n from craftmcp_activity where at >= ${since}`),
      this.downloads.stats(days),
      this.releases.list(),
      this.modrinthDownloads(),
    ]);

    const connected = new Set(this.registry.all().map((a) => `${a.owner}\u0000${a.info.name}`));
    const servers = serverRows.rows.map((r) => ({
      ...r,
      connected: connected.has(`${r.owner_id}\u0000${r.name}`),
    })) as { platform: string; version: string; plugin: string; active: boolean; connected: boolean }[];
    const daily = calls.rows as Overview['ai']['daily'];
    const githubTotal = releases.reduce((n, r) => n + r.files.reduce((m, f) => m + f.downloads, 0), 0);
    const latest = releases.find((r) => !r.prerelease);

    return {
      days,
      accounts: { total: users.rows[0].total, new: users.rows[0].new, daily: signups.rows },
      servers: {
        paired: servers.length,
        active: servers.filter((s) => s.active).length,
        connected: servers.filter((s) => s.connected).length,
        software: group(servers.map((s) => ({ key: software(s.version, s.platform), connected: s.connected }))),
        minecraft: group(servers.map((s) => ({ key: minecraft(s.version, s.platform), connected: s.connected }))),
        plugin: group(servers.map((s) => ({ key: s.plugin || 'unknown', connected: s.connected }))),
      },
      ai: {
        calls: daily.reduce((n, d) => n + d.count, 0),
        failed: daily.reduce((n, d) => n + d.failed, 0),
        accounts: active.rows[0].n,
        daily,
        tools: tools.rows,
        clients: clients.rows,
        apps: apps.rows,
      },
      downloads: {
        ...own,
        github: {
          total: githubTotal,
          latest: latest ? { version: latest.version, total: latest.files.reduce((m, f) => m + f.downloads, 0) } : null,
        },
        modrinth,
      },
    };
  }

  /** The project's downloads on Modrinth; null while it cannot be read (e.g. still in review). */
  private async modrinthDownloads(): Promise<number | null> {
    if (Date.now() - this.modrinth.at < MODRINTH_TTL) return this.modrinth.value;
    let value: number | null = null;
    try {
      const res = await this.fetcher(`https://api.modrinth.com/v2/project/${encodeURIComponent(this.modrinthProject)}`,
        { headers: { 'user-agent': 'CraftMCP-relay' }, signal: AbortSignal.timeout(5000) });
      if (res.ok) value = Number(((await res.json()) as { downloads?: number }).downloads ?? 0);
    } catch (e) {
      this.log(`could not read Modrinth downloads: ${(e as Error).message}`);
    }
    this.modrinth = { at: Date.now(), value };
    return value;
  }
}
