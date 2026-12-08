import { describe, expect, it } from 'vitest';
import { LiveFeed } from '../src/cloud/live.js';

const start = (id: string, owner = 'a') => ({ id, owner, server: 's1', tool: 'server_status', client: 'Claude', at: 1 });
const end = (id: string, owner = 'a') => ({ id, owner, server: 's1', tool: 'server_status', client: 'Claude', clientId: '', ok: true, ms: 5 });

describe('live feed', () => {
  it('sends each account only its own calls and remembers the running ones', () => {
    const feed = new LiveFeed();
    const seenA: string[] = [];
    const seenB: string[] = [];
    const offA = feed.subscribe('a', (e) => seenA.push(`${e.kind}:${'id' in e ? e.id : e.what}`))!;
    feed.subscribe('b', (e) => seenB.push(`${e.kind}:${'id' in e ? e.id : e.what}`));
    feed.start(start('1'));
    feed.start(start('2'));
    feed.start(start('3', 'b'));
    feed.end(end('1'));
    expect(seenA).toEqual(['start:1', 'start:2', 'end:1']);
    expect(seenB).toEqual(['start:3']);
    expect(feed.runningOf('a').map((e) => e.id)).toEqual(['2']);
    offA();
    feed.end(end('2'));
    expect(seenA).toHaveLength(3);
    expect(feed.runningOf('a')).toEqual([]);
  });

  it('limits how many listeners an account can have', () => {
    const feed = new LiveFeed();
    const offs = Array.from({ length: 10 }, () => feed.subscribe('a', () => {}));
    expect(offs.every(Boolean)).toBe(true);
    expect(feed.subscribe('a', () => {})).toBeNull();
    offs[0]!();
    expect(feed.subscribe('a', () => {})).not.toBeNull();
  });
});

it('tells only that account\'s dashboards what changed', () => {
  const live = new LiveFeed();
  const mine: unknown[] = [];
  const theirs: unknown[] = [];
  live.subscribe('a', (e) => mine.push(e));
  live.subscribe('b', (e) => theirs.push(e));
  live.signal('a', 'servers');
  live.signal('a', 'approvals');
  expect(mine).toEqual([{ kind: 'signal', what: 'servers' }, { kind: 'signal', what: 'approvals' }]);
  expect(theirs).toEqual([]);
});
