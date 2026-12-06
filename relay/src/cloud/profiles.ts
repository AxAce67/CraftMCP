import type { Pool } from 'pg';

/** The date of the terms and privacy policy people agree to (web/src/pages/Legal.tsx shows the same date). */
export const TERMS_VERSION = '2026-12-06';

export interface Profile {
  termsAcceptedAt: Date | null;
  termsVersion: string | null;
}

/** What each account agreed to and when; an account without it is sent through the first-time setup. */
export class ProfileStore {
  constructor(private readonly db: Pool) {}

  async migrate(): Promise<void> {
    await this.db.query(`
      create table if not exists craftmcp_profile (
        owner_id text primary key references "user"(id) on delete cascade,
        terms_version text,
        terms_accepted_at timestamptz,
        terms_ip text
      )`);
  }

  async get(owner: string): Promise<Profile> {
    const r = await this.db.query(`select terms_version, terms_accepted_at from craftmcp_profile where owner_id = $1`, [owner]);
    return { termsAcceptedAt: r.rows[0]?.terms_accepted_at ?? null, termsVersion: r.rows[0]?.terms_version ?? null };
  }

  async acceptTerms(owner: string, ip: string | null): Promise<void> {
    await this.db.query(
      `insert into craftmcp_profile (owner_id, terms_version, terms_accepted_at, terms_ip) values ($1, $2, now(), $3)
       on conflict (owner_id) do update set terms_version = $2, terms_accepted_at = now(), terms_ip = $3`,
      [owner, TERMS_VERSION, ip]);
  }
}
