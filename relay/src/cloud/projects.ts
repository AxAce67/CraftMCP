import { randomUUID } from 'node:crypto';
import type { Pool } from 'pg';

export interface Project {
  id: string;
  ownerId: string;
  name: string;
  createdAt: Date;
}

export const DEFAULT_PROJECT = 'Main';
/** A project name: 1 to 40 characters, any script, no control characters. */
export function projectName(input: unknown): string | null {
  const s = String(input ?? '').trim().replace(/\s+/g, ' ');
  return s.length >= 1 && s.length <= 40 && !/\p{Cc}/u.test(s) ? s : null;
}

/**
 * Projects group an account's servers. Every server is in exactly one. An AI app may be limited to some projects;
 * without a limit it sees all of them, including ones made later.
 */
export class ProjectStore {
  constructor(private readonly db: Pool) {}

  /** Runs after the server table exists: adds the project column and puts existing servers in a default project. */
  async migrate(): Promise<void> {
    await this.db.query(`
      create table if not exists craftmcp_project (
        id text primary key,
        owner_id text not null references "user"(id) on delete cascade,
        name text not null,
        created_at timestamptz not null default now(),
        unique (owner_id, name)
      );
      alter table craftmcp_server add column if not exists project_id text references craftmcp_project(id);
      insert into craftmcp_project (id, owner_id, name)
        select gen_random_uuid()::text, owner_id, '${DEFAULT_PROJECT}'
          from (select distinct owner_id from craftmcp_server where project_id is null) s
        on conflict (owner_id, name) do nothing;
      update craftmcp_server s set project_id = p.id from craftmcp_project p
        where s.project_id is null and p.owner_id = s.owner_id and p.name = '${DEFAULT_PROJECT}';
      create table if not exists craftmcp_app_access (
        owner_id text not null references "user"(id) on delete cascade,
        client_id text not null,
        project_ids text[] not null,
        primary key (owner_id, client_id)
      );`);
  }

  async list(ownerId: string): Promise<(Project & { servers: number })[]> {
    const r = await this.db.query(
      `select p.*, (select count(*) from craftmcp_server s where s.project_id = p.id)::int as servers
         from craftmcp_project p where p.owner_id = $1 order by p.created_at, p.name`, [ownerId]);
    return r.rows.map((x) => ({ ...row(x), servers: x.servers as number }));
  }

  async get(ownerId: string, id: string): Promise<Project | null> {
    const r = await this.db.query(`select * from craftmcp_project where owner_id = $1 and id = $2`, [ownerId, id]);
    return r.rows[0] ? row(r.rows[0]) : null;
  }

  /** null when the name is taken in this account. */
  async create(ownerId: string, name: string): Promise<Project | null> {
    try {
      const r = await this.db.query(`insert into craftmcp_project (id, owner_id, name) values ($1, $2, $3) returning *`,
        [randomUUID(), ownerId, name]);
      return row(r.rows[0]);
    } catch (e) {
      if ((e as { code?: string }).code === '23505') return null;
      throw e;
    }
  }

  /** The project new servers go to when none is chosen: the oldest one, made if the account has none. */
  async fallback(ownerId: string): Promise<Project> {
    const existing = await this.list(ownerId);
    if (existing.length > 0) return existing[0];
    return (await this.create(ownerId, DEFAULT_PROJECT)) ?? (await this.list(ownerId))[0];
  }

  /** 'taken' when the name is used by another project of this account. */
  async rename(ownerId: string, id: string, name: string): Promise<Project | null | 'taken'> {
    try {
      const r = await this.db.query(`update craftmcp_project set name = $3 where owner_id = $1 and id = $2 returning *`, [ownerId, id, name]);
      return r.rows[0] ? row(r.rows[0]) : null;
    } catch (e) {
      if ((e as { code?: string }).code === '23505') return 'taken';
      throw e;
    }
  }

  /** Only empty projects can be deleted. 'not-empty' otherwise. Apps limited to it lose it from their list. */
  async remove(ownerId: string, id: string): Promise<Project | null | 'not-empty'> {
    const client = await this.db.connect();
    try {
      await client.query('begin');
      const used = await client.query(`select 1 from craftmcp_server where owner_id = $1 and project_id = $2 limit 1`, [ownerId, id]);
      if (used.rowCount) {
        await client.query('rollback');
        return 'not-empty';
      }
      const r = await client.query(`delete from craftmcp_project where owner_id = $1 and id = $2 returning *`, [ownerId, id]);
      await client.query(`update craftmcp_app_access set project_ids = array_remove(project_ids, $2) where owner_id = $1`, [ownerId, id]);
      await client.query('commit');
      return r.rows[0] ? row(r.rows[0]) : null;
    } catch (e) {
      await client.query('rollback').catch(() => {});
      throw e;
    } finally {
      client.release();
    }
  }

  /** The projects an app may use; null means all of them. */
  async access(ownerId: string, clientId: string): Promise<string[] | null> {
    const r = await this.db.query(`select project_ids from craftmcp_app_access where owner_id = $1 and client_id = $2`, [ownerId, clientId]);
    return r.rows[0] ? (r.rows[0].project_ids as string[]) : null;
  }

  async accessAll(ownerId: string): Promise<Map<string, string[]>> {
    const r = await this.db.query(`select client_id, project_ids from craftmcp_app_access where owner_id = $1`, [ownerId]);
    return new Map(r.rows.map((x) => [x.client_id as string, x.project_ids as string[]]));
  }

  /** Limits an app to some projects of the account (null: all). Unknown ids are dropped; false if none is left. */
  async setAccess(ownerId: string, clientId: string, projectIds: string[] | null): Promise<boolean> {
    if (projectIds === null) {
      await this.db.query(`delete from craftmcp_app_access where owner_id = $1 and client_id = $2`, [ownerId, clientId]);
      return true;
    }
    const own = await this.db.query(`select id from craftmcp_project where owner_id = $1 and id = any($2)`, [ownerId, projectIds]);
    const ids = own.rows.map((x) => x.id as string);
    if (ids.length === 0) return false;
    await this.db.query(
      `insert into craftmcp_app_access (owner_id, client_id, project_ids) values ($1, $2, $3)
       on conflict (owner_id, client_id) do update set project_ids = excluded.project_ids`, [ownerId, clientId, ids]);
    return true;
  }

  /**
   * The servers an app may use, with their project's name: every server of the account, or those in its projects.
   */
  async visible(ownerId: string, clientId: string): Promise<Record<string, string>> {
    const r = await this.db.query(
      `select s.name, p.name as project from craftmcp_server s join craftmcp_project p on p.id = s.project_id
         left join craftmcp_app_access a on a.owner_id = s.owner_id and a.client_id = $2
        where s.owner_id = $1 and (a.client_id is null or s.project_id = any(a.project_ids))`,
      [ownerId, clientId]);
    return Object.fromEntries(r.rows.map((x) => [x.name as string, x.project as string]));
  }
}

function row(r: Record<string, unknown>): Project {
  return { id: String(r.id), ownerId: String(r.owner_id), name: String(r.name), createdAt: r.created_at as Date };
}
