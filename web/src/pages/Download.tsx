import { useEffect, useState, type ReactNode } from 'react';
import { ChevronDown } from 'lucide-react';
import { Link } from '../components/links';
import { ArrowRight, ArrowUpRight, Download as DownloadIcon } from 'lucide-react';
import { api, type Kind, type Release, type ReleaseFile } from '../api';
import { useI18n, useTitle } from '../i18n';
import { GITHUB } from '../components/layout';
import { buttonClass, CodeBlock, cx, lift, Rich, Spinner, useCopy } from '../components/ui';

/** Translated release notes (src/changelog/<lang>.md, "## <version>" sections); English comes from GitHub. */
const translated = import.meta.glob<string>('../changelog/*.md', { query: '?raw', import: 'default' });

function useTranslatedNotes(lang: string): Record<string, string> {
  const [map, setMap] = useState<Record<string, string>>({});
  useEffect(() => {
    let live = true;
    const load = translated[`../changelog/${lang}.md`];
    if (!load) { setMap({}); return; }
    load().then((text) => {
      const out: Record<string, string> = {};
      for (const part of text.split(/^## /m).slice(1)) {
        const nl = part.indexOf('\n');
        out[part.slice(0, nl).trim()] = part.slice(nl + 1).trim();
      }
      if (live) setMap(out);
    });
    return () => { live = false; };
  }, [lang]);
  return map;
}

/** The English part of a GitHub release: without the lines on downloading above it and the Japanese below. */
const english = (notes: string) => notes.replace(/\r/g, '').split(/^-{3,}$/m)[0].split(/\n{2,}/).filter((p) => !/^(\*\*(Download|ダウンロード):|See the \[README\])/.test(p)).join('\n\n');

const size = (bytes: number) => (bytes < 1024 * 1024 ? `${Math.round(bytes / 1024)} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`);

/** Release notes: "## " headings, "- " bullets and paragraphs, shown as text (never as HTML). */
function Notes({ text }: { text: string }) {
  const blocks: ReactNode[] = [];
  let items: string[] = [];
  const flush = () => {
    if (items.length) blocks.push(<ul key={blocks.length} className="list-disc space-y-1 pl-5">{items.map((x, i) => <li key={i}><Rich text={x} /></li>)}</ul>);
    items = [];
  };
  for (const raw of text.replace(/\r/g, '').split('\n')) {
    const line = raw.trim();
    if (/^[-*] /.test(line)) { items.push(line.slice(2)); continue; }
    flush();
    if (!line) continue;
    if (line.startsWith('#')) blocks.push(<p key={blocks.length} className="font-medium text-fg">{line.replace(/^#+\s*/, '')}</p>);
    else blocks.push(<p key={blocks.length}><Rich text={line} /></p>);
  }
  flush();
  return <div className="space-y-2 text-[13.5px] leading-relaxed text-muted">{blocks}</div>;
}

function Sha({ value }: { value: string }) {
  const { t } = useI18n();
  const [copied, copy] = useCopy();
  return (
    <button onClick={() => copy(value)} title={value} className="flex w-full items-center gap-2 text-left font-mono text-[11.5px] text-muted hover:text-fg">
      <span className="shrink-0">SHA-256</span>
      <span className="min-w-0 truncate">{value}</span>
      <span className="shrink-0 font-sans">{copied ? t('download.copied') : t('download.copy')}</span>
    </button>
  );
}

const range = (versions: string[]) => (versions.length > 1 ? `${versions[0]} – ${versions.at(-1)}` : versions[0]);

/** A card per plugin; the mods have a jar per Minecraft version, picked here (the newest by default). */
function Target({ kind, files, version, loading }: { kind: Kind; files: ReleaseFile[]; version?: string; loading: boolean }) {
  const { t } = useI18n();
  const [minecraft, setMinecraft] = useState<string | null>(null);
  const file = files.find((f) => f.minecraft === minecraft) ?? files[0];
  const mods = files.filter((f) => f.minecraft);
  return (
    <div className={cx('flex flex-col rounded-xl border border-line-strong bg-card p-6', lift)}>
      <p className="text-[17px] font-semibold tracking-[-0.01em]">{t(`download.${kind}.title`)}</p>
      <p className="mt-1.5 text-[13.5px] leading-relaxed text-muted">{t(`download.${kind}.body`)}</p>
      <div className="mt-auto pt-6">
        {mods.length > 1 && (
          <label className="relative mb-3 block">
            <span className="sr-only">{t('download.minecraft')}</span>
            <select value={file?.minecraft ?? ''} onChange={(e) => setMinecraft(e.target.value)}
              className="w-full appearance-none rounded-lg border border-line-strong bg-card py-2 pr-9 pl-3 text-[13.5px]">
              {mods.map((f) => <option key={f.name} value={f.minecraft!}>Minecraft {range(f.runsOn ?? [f.minecraft!])}</option>)}
            </select>
            <ChevronDown className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted" />
          </label>
        )}
        {file ? (
          <>
            <a href={`/download/file/${encodeURIComponent(file.name)}`} className={cx(buttonClass('primary', 'lg'), 'w-full justify-center')}>
              <DownloadIcon className="size-4" />{t('download.button', { version: version ?? '' })}
            </a>
            <p className="mt-2.5 truncate text-center font-mono text-[11.5px] text-muted">{file.name} · {size(file.size)}</p>
            {file.sha256 && <div className="mt-4 border-t border-line pt-3"><Sha value={file.sha256} /></div>}
          </>
        ) : (
          <span className={cx(buttonClass('secondary', 'lg'), 'pointer-events-none w-full justify-center opacity-50')}>
            {loading ? t('download.button', { version: '' }).trim() : t('download.soon')}
          </span>
        )}
      </div>
    </div>
  );
}

export default function Download() {
  const { t, lang } = useI18n();
  useTitle(`${t('download.title')} · CraftMCP`);
  const [releases, setReleases] = useState<Release[] | null>(null);
  const [failed, setFailed] = useState(false);
  const notes = useTranslatedNotes(lang);
  useEffect(() => {
    api.releases().then((r) => setReleases(r.releases)).catch(() => setFailed(true));
  }, []);

  const latest = releases?.find((r) => !r.prerelease) ?? releases?.[0];
  const date = (iso: string) => new Date(iso).toLocaleDateString(lang, { year: 'numeric', month: 'long', day: 'numeric' });
  const files = (kind: Kind) => latest?.files.filter((f) => f.kind === kind) ?? [];

  return (
    <div className="mx-auto max-w-[880px] px-5 pt-16 pb-24 sm:px-8">
      <h1 className="text-[34px] leading-tight font-semibold tracking-[-0.03em]">{t('download.title')}</h1>
      <p className="mt-3 text-[15px] leading-relaxed text-muted"><Rich text={t('download.lead')} /></p>
      <div className="mt-6 h-5 text-[13px] text-muted">
        {latest ? t('download.latest', { version: latest.version, date: date(latest.date) }) : releases === null && !failed ? <Spinner /> : null}
      </div>

      <div className="mt-3 grid gap-4 sm:grid-cols-2">
        {(['paper', 'velocity', 'fabric', 'neoforge'] as const).map((k) => <Target key={k} kind={k} files={files(k)} version={latest?.version} loading={!releases && !failed} />)}
      </div>
      <p className="mt-4 text-[13px] text-muted">{t('download.java')}</p>

      {(failed || (releases && !latest)) && (
        <div className="mt-10 rounded-xl border border-line bg-subtle p-6">
          <p className="text-[14px] font-semibold">{failed ? t('download.error.title') : t('download.none.title')}</p>
          <p className="mt-1.5 text-[13.5px] text-muted">{failed ? t('download.error.body') : t('download.none.body')}</p>
          <div className="mt-4"><CodeBlock>{'git clone https://github.com/AxAce67/CraftMCP\ncd CraftMCP && ./gradlew build'}</CodeBlock></div>
        </div>
      )}

      <div className="mt-10 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-line px-5 py-4">
        <p className="text-[14px]">{t('download.next')}</p>
        <Link to="/docs#pair" className="inline-flex items-center gap-1.5 text-[13.5px] font-medium hover:underline">{t('download.nextLink')} <ArrowRight className="size-4" /></Link>
      </div>

      {releases && releases.length > 0 && (
        <section className="mt-20">
          <div className="flex items-baseline justify-between gap-4">
            <h2 className="text-[22px] font-semibold tracking-[-0.02em]">{t('download.changes')}</h2>
            <a href={`${GITHUB}/releases`} className="inline-flex items-center gap-1 text-[13px] text-muted hover:text-fg">{t('download.all')} <ArrowUpRight className="size-3.5" /></a>
          </div>
          <ol className="mt-6 divide-y divide-line border-y border-line">
            {releases.map((r) => (
              <li key={r.version} className="grid gap-3 py-6 sm:grid-cols-[160px_1fr] sm:gap-8">
                <div>
                  <a href={r.url} className="font-mono text-[14px] font-medium hover:underline">{r.version}</a>
                  {r.prerelease && <span className="ml-2 rounded border border-line px-1.5 py-0.5 text-[11px] text-muted">{t('download.pre')}</span>}
                  <p className="mt-1 text-[12.5px] text-muted">{date(r.date)}</p>
                </div>
                <Notes text={notes[r.version] ?? english(r.notes)} />
              </li>
            ))}
          </ol>
        </section>
      )}
    </div>
  );
}
