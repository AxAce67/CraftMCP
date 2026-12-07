import type { Pool } from 'pg';

/** The date of the terms and privacy policy people agree to (web/src/pages/Legal.tsx shows the same date). */
export const TERMS_VERSION = '2026-12-07';

/**
 * Accounts made before the first-time setup existed agreed by signing in: the sign-in page said that continuing
 * meant agreeing to the terms of FIRST_VERSION. They are recorded as such (and asked again only for newer terms).
 */
const SETUP_STARTED = '2026-12-06T17:00:00Z';
const FIRST_VERSION = '2026-12-06';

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
    await this.db.query(`alter table craftmcp_profile add column if not exists terms_how text`);
    await this.db.query(
      `insert into craftmcp_profile (owner_id, terms_version, terms_accepted_at, terms_how)
       select id, $1, "createdAt", 'signed in before the setup' from "user" where "createdAt" < $2
       on conflict (owner_id) do nothing`,
      [FIRST_VERSION, SETUP_STARTED]);
  }

  async get(owner: string): Promise<Profile> {
    const r = await this.db.query(`select terms_version, terms_accepted_at from craftmcp_profile where owner_id = $1`, [owner]);
    return { termsAcceptedAt: r.rows[0]?.terms_accepted_at ?? null, termsVersion: r.rows[0]?.terms_version ?? null };
  }

  async acceptTerms(owner: string, ip: string | null): Promise<void> {
    await this.db.query(
      `insert into craftmcp_profile (owner_id, terms_version, terms_accepted_at, terms_ip, terms_how) values ($1, $2, now(), $3, 'setup')
       on conflict (owner_id) do update set terms_version = $2, terms_accepted_at = now(), terms_ip = $3, terms_how = 'setup'`,
      [owner, TERMS_VERSION, ip]);
  }
}
