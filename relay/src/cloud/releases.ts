/** Which plugin a jar is for, from its file name. */
export type Kind = 'paper' | 'velocity' | 'fabric' | 'neoforge';
export const KINDS: readonly Kind[] = ['paper', 'velocity', 'fabric', 'neoforge'];

export interface ReleaseFile {
  kind: Kind;
  /** For the mods, the Minecraft version the jar is built for (CraftMCP-Fabric-0.3.0+1.21.1.jar); else null. */
  minecraft: string | null;
  /** Every Minecraft version the jar runs on, oldest first; null like minecraft. */
  runsOn: string[] | null;
  name: string;
  size: number;
  url: string;
  sha256: string | null;
  /** Downloads counted by GitHub. */
  downloads: number;
}

export interface Release {
  version: string;
  date: string;
  notes: string;
  url: string;
  prerelease: boolean;
  files: ReleaseFile[];
}

interface GitHubAsset { name: string; size: number; browser_download_url: string; digest?: string | null; download_count?: number }
interface GitHubRelease { tag_name: string; published_at: string | null; body: string | null; html_url: string; draft: boolean; prerelease: boolean; assets: GitHubAsset[] }

/** Since 0.5.0 a mod jar can run on more Minecraft versions than the one in its name. */
const RUNS_ON: Record<string, string[]> = {
  '1.21.3': ['1.21.2', '1.21.3'],
  '1.21.8': ['1.21.6', '1.21.7', '1.21.8'],
  '1.21.10': ['1.21.9', '1.21.10'],
  '26.1.2': ['26.1', '26.1.1', '26.1.2'],
  '26.4': ['26.4', '26.4.1'],
};
const runsOn = (version: string, minecraft: string) => (compareVersions(version, '0.5.0') >= 0 && RUNS_ON[minecraft]) || [minecraft];

const JAR = /^CraftMCP-(Paper|Velocity|Fabric|NeoForge)-[\w.-]+?(?:\+([\w.-]+))?\.jar$/;
const DOWNLOAD = /^https:\/\/github\.com\/[\w.-]+\/[\w.-]+\/releases\/download\//;

/** Newest first when sorted with (a, b) => compareVersions(b, a): 26.3 > 26.1.2 > 1.21.11 > 1.21.1. */
export function compareVersions(a: string | null, b: string | null): number {
  const pa = (a ?? '').split('.').map((x) => parseInt(x, 10) || 0);
  const pb = (b ?? '').split('.').map((x) => parseInt(x, 10) || 0);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const d = (pa[i] ?? 0) - (pb[i] ?? 0);
    if (d !== 0) return d;
  }
  return 0;
}

export function parseReleases(list: GitHubRelease[]): Release[] {
  return list
    .filter((r) => !r.draft && r.published_at)
    .map((r) => ({
      version: r.tag_name.replace(/^v/, ''),
      date: r.published_at!,
      notes: (r.body ?? '').slice(0, 20_000),
      url: r.html_url,
      prerelease: r.prerelease,
      files: r.assets.flatMap((a): ReleaseFile[] => {
        const m = JAR.exec(a.name);
        if (!m || !DOWNLOAD.test(a.browser_download_url)) return [];
        const sha = a.digest?.startsWith('sha256:') ? a.digest.slice(7) : null;
        return [{ kind: m[1].toLowerCase() as Kind, minecraft: m[2] ?? null, runsOn: m[2] ? runsOn(r.tag_name.replace(/^v/, ''), m[2]) : null, name: a.name, size: a.size, url: a.browser_download_url, sha256: sha, downloads: a.download_count ?? 0 }];
      }).sort((a, b) => KINDS.indexOf(a.kind) - KINDS.indexOf(b.kind) || compareVersions(b.minecraft, a.minecraft)),
    }))
    .filter((r) => r.files.length > 0);
}

/**
 * The plugin's releases on GitHub, for the download page. Asked for at most every ten minutes, so visitors
 * never talk to GitHub themselves and the unauthenticated rate limit is never reached. On an error the last
 * list is kept.
 */
export class Releases {
  private cached: Release[] | null = null;
  private fetchedAt = 0;
  private pending: Promise<Release[]> | null = null;

  constructor(private readonly repo: string, private readonly log: (m: string) => void,
              private readonly fetcher: typeof fetch = fetch, private readonly ttlMs = 2 * 60_000) {}

  list(): Promise<Release[]> {
    if (this.cached && Date.now() - this.fetchedAt < this.ttlMs) return Promise.resolve(this.cached);
    this.pending ??= this.load().finally(() => { this.pending = null; });
    return this.pending;
  }

  /** A jar of any listed release, by its file name. */
  async file(name: string): Promise<ReleaseFile | null> {
    for (const r of await this.list()) {
      const f = r.files.find((x) => x.name === name);
      if (f) return f;
    }
    return null;
  }

  /**
   * The newest full release's version from what is already known, without waiting (null until the first list).
   * Asks GitHub again in the background when the list is old.
   */
  newest(): string | null {
    if (!this.cached || Date.now() - this.fetchedAt >= this.ttlMs) this.list().catch(() => {});
    return this.cached?.find((r) => !r.prerelease)?.version ?? null;
  }

  /**
   * The newest full release that has a jar of this kind; for the mods, for that Minecraft version, or the
   * newest Minecraft the release is built for.
   */
  async latest(kind: Kind, minecraft?: string): Promise<ReleaseFile | null> {
    for (const r of await this.list()) {
      if (r.prerelease) continue;
      const f = r.files.find((x) => x.kind === kind && (!minecraft || x.runsOn?.includes(minecraft)));
      if (f) return f;
    }
    return null;
  }

  private async load(): Promise<Release[]> {
    try {
      const res = await this.fetcher(`https://api.github.com/repos/${this.repo}/releases?per_page=20`, {
        headers: { accept: 'application/vnd.github+json', 'user-agent': 'CraftMCP-relay' },
        signal: AbortSignal.timeout(10_000),
      });
      if (!res.ok) throw new Error(`GitHub answered ${res.status}`);
      this.cached = parseReleases(await res.json() as GitHubRelease[]);
    } catch (e) {
      this.log(`could not list releases: ${(e as Error).message}`);
      this.cached ??= [];
    }
    this.fetchedAt = Date.now();
    return this.cached;
  }
}
