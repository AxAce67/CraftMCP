import { describe, expect, it } from 'vitest';
import { endOfJstDay, StatusSource } from '../src/cloud/status.js';

const day = (ts: number, up: number, down = 0) => ({ ts, countOfUp: up, countOfDown: down, countOfDegraded: 0, countOfMaintenance: 0 });

describe('status page data', () => {
  it('reads the day bars, takes the worst state, and keeps the last answer when Kener is away', async () => {
    let calls = 0;
    let fail = false;
    const fetcher = (async (url: string) => {
      calls++;
      expect(url).toContain('/dashboard-apis/monitor-bars?days=90');
      expect(url).toContain('craftmcp-web,craftmcp-db');
      if (fail) throw new Error('offline');
      return Response.json({ data: {
        'craftmcp-web': { currentStatus: 'UP', uptime: '99.95', uptimeData: [day(100, 1439, 1)] },
        'craftmcp-download': { currentStatus: 'UP', uptime: '100', uptimeData: [day(100, 287, 1)] },
        'craftmcp-relay': { currentStatus: 'DEGRADED', uptime: '100', uptimeData: [day(100, 1440)] },
      } });
    }) as typeof fetch;
    const source = new StatusSource('https://status.example', () => {}, fetcher);

    const r = await source.report();
    expect(r.overall).toBe('degraded');
    expect(r.components.map((c) => c.id)).toEqual(['craftmcp-web', 'craftmcp-db', 'craftmcp-mcp', 'craftmcp-relay', 'craftmcp-download']);
    expect(r.components[0]).toEqual({ id: 'craftmcp-web', state: 'up', uptime: 99.95, days: [{ ts: 100, up: 1439, degraded: 0, down: 1, maintenance: 0 }] });
    expect(r.components[1]).toMatchObject({ id: 'craftmcp-db', state: 'unknown', uptime: null, days: [] });

    expect(r.components[4]!.days).toEqual([{ ts: 100, up: 1435, degraded: 0, down: 5, maintenance: 0 }]);

    await source.report();
    expect(calls).toBe(1);

    fail = true;
    (source as unknown as { cached: { at: number } }).cached.at = 0;
    expect((await source.report()).overall).toBe('degraded');
  });

  it('ends the day at midnight in Japan', () => {
    const end = Date.parse('2026-12-16T00:00:00+09:00') / 1000;
    expect(endOfJstDay(Date.parse('2026-12-15T00:00:00+09:00'))).toBe(end);
    expect(endOfJstDay(Date.parse('2026-12-15T23:59:59+09:00'))).toBe(end);
  });
});
