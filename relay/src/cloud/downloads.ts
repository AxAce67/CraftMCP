import type { Pool } from 'pg';

/** Where a download started: a button on the download page, or a fixed /download/<kind> link (docs, scripts). */
export type DownloadSource = 'page' | 'link';

export interface DownloadStats {
  days: number;
  total: number;
  /** Every download ever recorded. */
  allTime: number;
  /** Per day, oldest first, with days without downloads as 0. */
  daily: { day: string; count: number }[];
  /** Per jar in the period, most first. */
  files: { file: string; count: number; page: number; link: number }[];
}

// Link previews, crawlers and uptime checks follow links too; they are not downloads.
const BOT = /bot|crawl|spider|slurp|preview|facebookexternalhit|embedly|monitor|uptime|headless|lighthouse/i;

/**
 * How often each jar is downloaded through craftmcp.aki.sh, as counts per day, file and source only:
 * no addresses, user agents or accounts are stored.
 */
export class Downloads {
  constructor(private readonly db: Pool, private readonly log: (m: string) => void) {}

  async migrate(): Promise<void> {
    await this.db.query(`
      create table if not exists craftmcp_downloads (
        day date not null,
        file text not null,
        source text not null,
        count integer not null default 0,
        primary key (day, file, source)
      );`);
  }

  isBot(userAgent: string | undefined): boolean {
    return !userAgent || BOT.test(userAgent);
  }

  record(file: string, source: DownloadSource): void {
    this.db.query(
      `insert into craftmcp_downloads (day, file, source, count) values ((now() at time zone 'utc')::date, $1, $2, 1)
       on conflict (day, file, source) do update set count = craftmcp_downloads.count + 1`,
      [file.slice(0, 200), source],
    ).catch((e) => this.log(`download not recorded: ${e.message}`));
  }

  async stats(days: number): Promise<DownloadStats> {
    days = Math.min(Math.max(Math.floor(days) || 30, 1), 366);
    const since = `(now() at time zone 'utc')::date - ($1::int - 1)`;
    const [daily, files, all] = await Promise.all([
      this.db.query(
        `select to_char(d, 'YYYY-MM-DD') as day, coalesce(sum(c.count), 0)::int as count
         from generate_series(${since}, (now() at time zone 'utc')::date, interval '1 day') d
         left join craftmcp_downloads c on c.day = d::date
         group by d order by d`, [days]),
      this.db.query(
        `select file, sum(count)::int as count,
                coalesce(sum(count) filter (where source = 'page'), 0)::int as page,
                coalesce(sum(count) filter (where source = 'link'), 0)::int as link
         from craftmcp_downloads where day >= ${since} group by file order by count desc, file`, [days]),
      this.db.query(`select coalesce(sum(count), 0)::int as n from craftmcp_downloads`),
    ]);
    const list = daily.rows as { day: string; count: number }[];
    return {
      days,
      total: list.reduce((n, d) => n + d.count, 0),
      allTime: all.rows[0].n as number,
      daily: list,
      files: files.rows as DownloadStats['files'],
    };
  }
}
