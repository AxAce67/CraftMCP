import { expect, it, vi } from 'vitest';
import type { Pool } from 'pg';
import { Notifier } from '../src/cloud/notify.js';
import type { Mail } from '../src/cloud/mail.js';

it('tells about servers given full access one after another in one email', async () => {
  vi.useFakeTimers();
  try {
    const db = { query: async (sql: string) => ({ rows: sql.includes('"user"') ? [{ email: 'owner@example.com' }] : [] }) } as unknown as Pool;
    const sent: { to: string; m: Mail }[] = [];
    const n = new Notifier(db, 'https://example.com', async (to, m) => { sent.push({ to, m }); }, () => {}, 1000, 60_000);
    n.fullAccess('a', 'Lobby', 'en');
    n.fullAccess('a', 'Resource', 'en');
    n.fullAccess('a', 'Lobby', 'en');
    expect(sent).toHaveLength(0);
    await vi.advanceTimersByTimeAsync(60_000);
    expect(sent).toHaveLength(1);
    expect(sent[0].to).toBe('owner@example.com');
    expect(JSON.stringify(sent[0].m)).toContain('Lobby, Resource');
    // A later change starts a new email.
    n.fullAccess('a', 'Survival', 'ja');
    await vi.advanceTimersByTimeAsync(60_000);
    expect(sent).toHaveLength(2);
    expect(JSON.stringify(sent[1].m)).toContain('フルアクセスになりました: Survival');
  } finally {
    vi.useRealTimers();
  }
});
