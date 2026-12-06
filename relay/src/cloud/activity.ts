import type { Pool } from 'pg';
import type { CallRecord } from '../mcp.js';

export interface ActivityEntry {
  id: string;
  server: string;
  tool: string;
  client: string;
  clientId: string;
  ok: boolean;
  ms: number;
  at: Date;
}

const KEEP_DAYS = 90;

/** What the AI did, per account: which tool on which server, from which client, and whether it worked. */
export class ActivityLog {
  constructor(private readonly db: Pool, private readonly log: (m: string) => void) {}

  async migrate(): Promise<void> {
    await this.db.query(`
      create table if not exists craftmcp_activity (
        id bigserial primary key,
        owner_id text not null references "user"(id) on delete cascade,
        server text not null,
        tool text not null,
        client text not null,
        client_id text not null default '',
        ok boolean not null,
        ms integer not null,
        at timestamptz not null default now()
      );
      create index if not exists craftmcp_activity_owner_at on craftmcp_activity (owner_id, at desc);`);
    setInterval(() => {
      this.db.query(`delete from craftmcp_activity where at < now() - interval '${KEEP_DAYS} days'`)
        .catch((e) => this.log(`activity cleanup failed: ${e.message}`));
    }, 3_600_000).unref();
  }

  record(call: CallRecord): void {
    this.db.query(
      `insert into craftmcp_activity (owner_id, server, tool, client, client_id, ok, ms) values ($1, $2, $3, $4, $5, $6, $7)`,
      [call.owner, call.server, call.tool, call.client.slice(0, 100), call.clientId, call.ok, call.ms],
    ).catch((e) => this.log(`activity not recorded: ${e.message}`));
  }

  /** Newest first. `before` is the id of the last entry of the previous page. */
  async list(ownerId: string, options: { server?: string; servers?: string[]; limit?: number; before?: string } = {}): Promise<ActivityEntry[]> {
    const limit = Math.min(Math.max(options.limit ?? 50, 1), 200);
    const params: unknown[] = [ownerId];
    let where = 'a.owner_id = $1';
    if (options.server) {
      params.push(options.server);
      where += ` and a.server = $${params.length}`;
    }
    if (options.servers) {
      params.push(options.servers);
      where += ` and a.server = any($${params.length})`;
    }
    if (options.before && /^\d+$/.test(options.before)) {
      params.push(options.before);
      where += ` and a.id < $${params.length}`;
    }
    params.push(limit);
    // The registered app name is shown on the apps page too; the name an MCP client reports is only a fallback.
    const r = await this.db.query(
      `select a.*, c.name as app_name from craftmcp_activity a left join "oauthClient" c on c."clientId" = a.client_id
       where ${where} order by a.id desc limit $${params.length}`, params);
    return r.rows.map((x) => ({
      id: String(x.id), server: x.server, tool: x.tool, client: x.app_name || x.client, clientId: x.client_id, ok: x.ok, ms: x.ms, at: x.at,
    }));
  }

  /** Last use per client id, for the list of connected AI apps. */
  async lastUsed(ownerId: string): Promise<Map<string, Date>> {
    const r = await this.db.query(
      `select client_id, max(at) as at from craftmcp_activity where owner_id = $1 group by client_id`, [ownerId]);
    return new Map(r.rows.map((x) => [x.client_id as string, x.at as Date]));
  }

  async renameServer(ownerId: string, from: string, to: string): Promise<void> {
    await this.db.query(`update craftmcp_activity set server = $3 where owner_id = $1 and server = $2`, [ownerId, from, to]);
  }
}
