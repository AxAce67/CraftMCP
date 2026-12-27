import { describe, expect, it } from 'vitest';
import { parseReleases, Releases } from '../src/cloud/releases.js';

const asset = (name: string, digest: string | null = 'sha256:abc') =>
  ({ name, size: 1000, browser_download_url: `https://github.com/AxAce67/CraftMCP/releases/download/v0.2.0/${name}`, digest });
const release = (tag: string, extra: object = {}) => ({
  tag_name: tag, published_at: '2026-12-07T00:00:00Z', body: '- first', html_url: `https://github.com/AxAce67/CraftMCP/releases/tag/${tag}`,
  draft: false, prerelease: false, assets: [asset(`CraftMCP-Paper-${tag.slice(1)}.jar`), asset(`CraftMCP-Velocity-${tag.slice(1)}.jar`, null),
    asset(`CraftMCP-Fabric-${tag.slice(1)}+1.21.1.jar`), asset(`CraftMCP-Fabric-${tag.slice(1)}+26.3.jar`),
    asset(`CraftMCP-NeoForge-${tag.slice(1)}+1.21.11.jar`), asset('SHA256SUMS')],
  ...extra,
});

describe('releases', () => {
  it('keeps the jars and their digests, and skips drafts and releases without jars', () => {
    const list = parseReleases([release('v0.2.0'), release('v0.1.9', { draft: true }), release('v0.1.8', { assets: [] })]);
    expect(list).toHaveLength(1);
    expect(list[0].version).toBe('0.2.0');
    expect(list[0].files.map((f) => [f.kind, f.minecraft, f.sha256])).toEqual([['paper', null, 'abc'], ['velocity', null, null],
      ['fabric', '26.3', 'abc'], ['fabric', '1.21.1', 'abc'], ['neoforge', '1.21.11', 'abc']]);
  });

  it('finds the mod jar for a Minecraft version, or the newest Minecraft', async () => {
    const r = new Releases('AxAce67/CraftMCP', () => {}, (async () => Response.json([release('v0.2.0')])) as typeof fetch);
    expect((await r.latest('fabric'))?.name).toBe('CraftMCP-Fabric-0.2.0+26.3.jar');
    expect((await r.latest('fabric', '1.21.1'))?.name).toBe('CraftMCP-Fabric-0.2.0+1.21.1.jar');
    expect(await r.latest('neoforge', '1.20.1')).toBeNull();
  });

  it('finds a jar that runs on several Minecraft versions by each of them, since 0.5.0', async () => {
    const list = (tag: string) => [release(tag, { assets: ['1.21.8', '26.4'].map((mc) => asset(`CraftMCP-Fabric-${tag.slice(1)}+${mc}.jar`)) })];
    const at = (tag: string) => new Releases('AxAce67/CraftMCP', () => {}, (async () => Response.json(list(tag))) as typeof fetch);
    expect((await at('v0.5.0').latest('fabric', '1.21.6'))?.name).toBe('CraftMCP-Fabric-0.5.0+1.21.8.jar');
    expect((await at('v0.5.0').latest('fabric', '26.4.1'))?.name).toBe('CraftMCP-Fabric-0.5.0+26.4.jar');
    expect(await at('v0.5.0').latest('fabric', '1.21.5')).toBeNull();
    expect(await at('v0.4.9').latest('fabric', '1.21.6')).toBeNull();
  });

  it('ignores links outside GitHub release downloads', () => {
    const bad = release('v0.2.0', { assets: [{ ...asset('CraftMCP-Paper-0.2.0.jar'), browser_download_url: 'https://evil.example/x.jar' }] });
    expect(parseReleases([bad])).toEqual([]);
  });

  it('asks GitHub once per interval, keeps the last list on errors, and skips prereleases for latest', async () => {
    let calls = 0;
    let fail = false;
    const fetcher = (async () => {
      calls++;
      if (fail) return new Response('no', { status: 500 });
      return Response.json([release('v0.3.0', { prerelease: true }), release('v0.2.0')]);
    }) as typeof fetch;
    const r = new Releases('AxAce67/CraftMCP', () => {}, fetcher, 0);
    expect((await r.latest('paper'))?.name).toBe('CraftMCP-Paper-0.2.0.jar');
    fail = true;
    expect(await r.list()).toHaveLength(2);
    expect(calls).toBe(2);

    const cachedCalls = { n: 0 };
    const slow = new Releases('x/y', () => {}, (async () => { cachedCalls.n++; return Response.json([]); }) as typeof fetch);
    await Promise.all([slow.list(), slow.list()]);
    await slow.list();
    expect(cachedCalls.n).toBe(1);
  });
});

describe('admin overview helpers', () => {
  it('reads the software and Minecraft version from what a server reported', async () => {
    const { software, minecraft } = await import('../src/cloud/admin.js');
    expect(software('Paper 1.21.11-58-abc (MC: 1.21.11)', 'paper')).toBe('Paper');
    expect(minecraft('Paper 1.21.11-58-abc (MC: 1.21.11)', 'paper')).toBe('1.21.11');
    expect(software('Folia 1.21.8-12 (MC: 1.21.8)', 'paper')).toBe('Folia');
    expect(minecraft('Velocity 3.5.1 (git-abc)', 'velocity')).toBe('-');
    expect(software('', 'fabric')).toBe('fabric');
    expect(minecraft('NeoForge 26.3', 'neoforge')).toBe('26.3');
  });
});
