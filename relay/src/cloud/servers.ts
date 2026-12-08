import { createHash, randomBytes, randomUUID } from 'node:crypto';
import type { Pool } from 'pg';

export interface PairedServer {
  id: string;
  ownerId: string;
  projectId: string;
  name: string;
  platform: string;
  version: string;
  createdAt: Date;
  lastSeen: Date | null;
  /** The mode chosen on the dashboard (read, ask, auto, full); null: the server's config.yml decides. */
  mode: string | null;
}

const hash = (token: string) => createHash('sha256').update(token).digest('hex');

/** Paired servers. Only a hash of each server's token is stored. */
export class ServerStore {
  constructor(private readonly db: Pool) {}

  async migrate(): Promise<void> {
    await this.db.query(`
      create table if not exists craftmcp_server (
        id text primary key,
        owner_id text not null references "user"(id) on delete cascade,
        name text not null,
        token_hash text not null unique,
        platform text not null default '',
        version text not null default '',
        created_at timestamptz not null default now(),
        last_seen timestamptz,
        unique (owner_id, name)
      );
      alter table craftmcp_server add column if not exists plugin text not null default '';
      alter table craftmcp_server add column if not exists mode text;`);
  }

  /** What a server said about itself when it last connected: software and Minecraft version, plugin version. */
  async updateInfo(ownerId: string, name: string, info: { platform: string; version: string; plugin: string }): Promise<void> {
    await this.db.query(`update craftmcp_server set platform = $3, version = $4, plugin = $5 where owner_id = $1 and name = $2`,
      [ownerId, name, info.platform.slice(0, 40), info.version.slice(0, 200), info.plugin.slice(0, 40)]);
  }

  /** Registers a server for an account and returns its token. The name is made unique within the account. */
  async create(ownerId: string, projectId: string, wanted: string, platform: string, version: string): Promise<{ server: PairedServer; token: string }> {
    const token = `cmcp_${randomBytes(32).toString('base64url')}`;
    const taken = new Set((await this.list(ownerId)).map((s) => s.name));
    let name = wanted;
    for (let i = 2; taken.has(name); i++) name = `${wanted.slice(0, 28)}-${i}`;
    const id = randomUUID();
    await this.db.query(
      `insert into craftmcp_server (id, owner_id, project_id, name, token_hash, platform, version) values ($1, $2, $3, $4, $5, $6, $7)`,
      [id, ownerId, projectId, name, hash(token), platform, version],
    );
    return { server: (await this.get(ownerId, id))!, token };
  }

  async byToken(token: string): Promise<PairedServer | null> {
    const r = await this.db.query(`update craftmcp_server set last_seen = now() where token_hash = $1 returning *`, [hash(token)]);
    return r.rows[0] ? row(r.rows[0]) : null;
  }

  async list(ownerId: string): Promise<PairedServer[]> {
    const r = await this.db.query(`select * from craftmcp_server where owner_id = $1 order by name`, [ownerId]);
    return r.rows.map(row);
  }

  async get(ownerId: string, id: string): Promise<PairedServer | null> {
    const r = await this.db.query(`select * from craftmcp_server where owner_id = $1 and id = $2`, [ownerId, id]);
    return r.rows[0] ? row(r.rows[0]) : null;
  }

  /** Renames a server; null when the name is taken in this account. */
  async rename(ownerId: string, id: string, name: string): Promise<PairedServer | null> {
    try {
      const r = await this.db.query(`update craftmcp_server set name = $3 where owner_id = $1 and id = $2 returning *`, [ownerId, id, name]);
      return r.rows[0] ? row(r.rows[0]) : null;
    } catch (e) {
      if ((e as { code?: string }).code === '23505') return null;
      throw e;
    }
  }

  /** Moves a server to another project of the same account. */
  async setMode(ownerId: string, id: string, mode: string | null): Promise<PairedServer | null> {
    const r = await this.db.query(`update craftmcp_server set mode = $3 where owner_id = $1 and id = $2 returning *`, [ownerId, id, mode]);
    return r.rows[0] ? row(r.rows[0]) : null;
  }

  async move(ownerId: string, id: string, projectId: string): Promise<PairedServer | null> {
    const r = await this.db.query(
      `update craftmcp_server set project_id = p.id from craftmcp_project p
        where craftmcp_server.owner_id = $1 and craftmcp_server.id = $2 and p.owner_id = $1 and p.id = $3 returning craftmcp_server.*`,
      [ownerId, id, projectId]);
    return r.rows[0] ? row(r.rows[0]) : null;
  }

  async remove(ownerId: string, id: string): Promise<PairedServer | null> {
    const r = await this.db.query(`delete from craftmcp_server where owner_id = $1 and id = $2 returning *`, [ownerId, id]);
    return r.rows[0] ? row(r.rows[0]) : null;
  }
}

function row(r: Record<string, unknown>): PairedServer {
  return {
    id: String(r.id),
    ownerId: String(r.owner_id),
    projectId: String(r.project_id ?? ''),
    name: String(r.name),
    platform: String(r.platform),
    version: String(r.version),
    createdAt: r.created_at as Date,
    lastSeen: (r.last_seen as Date | null) ?? null,
    mode: (r.mode as string | null) ?? null,
  };
}
