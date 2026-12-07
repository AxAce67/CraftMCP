/** Which plugin a jar is for, from its file name. */
export type Kind = 'paper' | 'velocity' | 'fabric';

export interface ReleaseFile {
  kind: Kind;
  name: string;
  size: number;
  url: string;
  sha256: string | null;
}

export interface Release {
  version: string;
  date: string;
  notes: string;
  url: string;
  prerelease: boolean;
  files: ReleaseFile[];
}

interface GitHubAsset { name: string; size: number; browser_download_url: string; digest?: string | null }
interface GitHubRelease { tag_name: string; published_at: string | null; body: string | null; html_url: string; draft: boolean; prerelease: boolean; assets: GitHubAsset[] }

const JAR = /^CraftMCP-(Paper|Velocity|Fabric)-[\w.+-]+\.jar$/;
const DOWNLOAD = /^https:\/\/github\.com\/[\w.-]+\/[\w.-]+\/releases\/download\//;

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
        return [{ kind: m[1].toLowerCase() as Kind, name: a.name, size: a.size, url: a.browser_download_url, sha256: sha }];
      }),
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
              private readonly fetcher: typeof fetch = fetch, private readonly ttlMs = 10 * 60_000) {}

  list(): Promise<Release[]> {
    if (this.cached && Date.now() - this.fetchedAt < this.ttlMs) return Promise.resolve(this.cached);
    this.pending ??= this.load().finally(() => { this.pending = null; });
    return this.pending;
  }

  /** The newest full release that has a jar of this kind. */
  async latest(kind: Kind): Promise<ReleaseFile | null> {
    for (const r of await this.list()) {
      if (r.prerelease) continue;
      const f = r.files.find((x) => x.kind === kind);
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
