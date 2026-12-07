import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { ArrowLeft, ArrowRight, ArrowUpRight } from 'lucide-react';
import { useI18n, type Lang } from '../i18n';
import { GITHUB } from '../components/layout';
import { CodeBlock, CopyField, cx, Mark, Select, Spinner } from '../components/ui';
import { headings, Markdown, parse, title } from '../components/Markdown';
import type { BrandName } from '../components/brands';
import { NotFound } from './Auth';

/** The pages, in the order of the side menu. Each is docs/<lang>/<slug>.md; its first "# " line is its title. */
const GROUPS: { key: 'start' | 'guides' | 'reference' | 'more'; pages: string[] }[] = [
  { key: 'start', pages: ['getting-started', 'levels'] },
  { key: 'guides', pages: ['notifications', 'velocity', 'dashboard', 'updating'] },
  { key: 'reference', pages: ['tools', 'config', 'commands'] },
  { key: 'more', pages: ['troubleshooting', 'self-hosting'] },
];
const ORDER = GROUPS.flatMap((g) => g.pages);

const files = import.meta.glob<string>('../docs/*/*.md', { query: '?raw', import: 'default' });
const path = (lang: Lang, slug: string) => `../docs/${lang}/${slug}.md`;

async function load(lang: Lang, slug: string): Promise<string | null> {
  const f = files[path(lang, slug)] ?? files[path('en', slug)];
  return f ? f() : null;
}

/** Page titles for the side menu, read from the first line of each page. */
function useTitles(lang: Lang): Record<string, string> {
  const [map, setMap] = useState<Record<string, string>>({});
  useEffect(() => {
    let live = true;
    Promise.all(ORDER.map(async (slug) => [slug, /^#\s+(.*)$/m.exec((await load(lang, slug)) ?? '')?.[1] ?? slug] as const))
      .then((list) => { if (live) setMap(Object.fromEntries(list)); });
    return () => { live = false; };
  }, [lang]);
  return map;
}

/** The section nearest the top of the screen, for "on this page". */
function useCurrentSection(ids: string[]): string {
  const [current, setCurrent] = useState('');
  useEffect(() => {
    const update = () => {
      let found = '';
      for (const id of ids) {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top < 140) found = id;
      }
      const atEnd = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
      if (atEnd && ids.length && window.scrollY > 0) found = ids[ids.length - 1];
      setCurrent(found);
    };
    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    return () => {
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, [ids]);
  return current;
}

/** How to add the MCP URL in the common clients. */
function Clients({ url }: { url: string }) {
  const { t } = useI18n();
  const tabs: { id: string; label: string; mark: BrandName; body: ReactNode }[] = [
    { id: 'claude-code', label: 'Claude Code', mark: 'claude', body: <CodeBlock>{`claude mcp add --transport http craftmcp ${url}`}</CodeBlock> },
    { id: 'claude', label: 'Claude', mark: 'claude', body: <p>{t('docs.claude')}</p> },
    { id: 'chatgpt', label: 'ChatGPT', mark: 'openai', body: <p>{t('docs.chatgpt')}</p> },
    { id: 'cursor', label: 'Cursor', mark: 'cursor', body: <CodeBlock label="~/.cursor/mcp.json">{JSON.stringify({ mcpServers: { craftmcp: { url } } }, null, 2)}</CodeBlock> },
    { id: 'vscode', label: 'VS Code', mark: 'vscode', body: <CodeBlock label=".vscode/mcp.json">{JSON.stringify({ servers: { craftmcp: { type: 'http', url } } }, null, 2)}</CodeBlock> },
    { id: 'gemini', label: 'Gemini CLI', mark: 'gemini', body: <CodeBlock label="~/.gemini/settings.json">{JSON.stringify({ mcpServers: { craftmcp: { httpUrl: url } } }, null, 2)}</CodeBlock> },
  ];
  const [active, setActive] = useState(tabs[0].id);
  return (
    <div className="overflow-hidden rounded-lg border border-line-strong">
      <div className="flex overflow-x-auto border-b border-line bg-subtle px-2">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActive(tab.id)}
            className={cx('relative flex items-center gap-1.5 px-3 py-2.5 text-[13px] whitespace-nowrap',
              active === tab.id ? 'font-medium text-fg after:absolute after:inset-x-3 after:-bottom-px after:h-0.5 after:bg-fg' : 'text-muted hover:text-fg')}
          >
            <Mark name={tab.mark} className="size-3.5" />{tab.label}
          </button>
        ))}
      </div>
      <div className="p-4 text-[14px] [&>div]:-m-4 [&>div]:rounded-none [&>div]:border-0">{tabs.find((tab) => tab.id === active)?.body}</div>
    </div>
  );
}

export default function Docs() {
  const { t, lang } = useI18n();
  const { slug = ORDER[0] } = useParams();
  const navigate = useNavigate();
  const names = useTitles(lang);
  const [source, setSource] = useState<string | null | undefined>(undefined);
  const known = ORDER.includes(slug);

  useEffect(() => {
    let live = true;
    setSource(undefined);
    if (known) load(lang, slug).then((s) => { if (live) setSource(s); });
    return () => { live = false; };
  }, [lang, slug, known]);

  const origin = location.origin;
  const mcp = `${origin}/mcp`;
  const blocks = useMemo(() => (source ? parse(source.replaceAll('{{mcp}}', mcp).replaceAll('{{origin}}', origin)) : []), [source, mcp, origin]);
  const toc = useMemo(() => headings(blocks).filter((h) => h.level === 2), [blocks]);
  const ids = useMemo(() => toc.map((h) => h.id), [toc]);
  const current = useCurrentSection(ids);

  useEffect(() => {
    const name = title(blocks);
    if (name) document.title = `${name} · CraftMCP`;
    return () => { document.title = 'CraftMCP'; };
  }, [blocks]);

  // Jump to #section once the page is in place.
  useEffect(() => {
    if (blocks.length && location.hash) document.getElementById(decodeURIComponent(location.hash.slice(1)))?.scrollIntoView();
  }, [blocks]);

  if (!known || source === null) return <NotFound />;

  const at = ORDER.indexOf(slug);
  const prev = ORDER[at - 1];
  const next = ORDER[at + 1];
  const href = (s: string) => (s === ORDER[0] ? '/docs' : `/docs/${s}`);
  const group = GROUPS.find((g) => g.pages.includes(slug))!;

  return (
    <div className="mx-auto grid max-w-[1120px] gap-10 px-5 pt-10 pb-24 sm:px-8 lg:grid-cols-[190px_minmax(0,1fr)] xl:grid-cols-[190px_minmax(0,1fr)_170px] xl:gap-8">
      <aside className="hidden lg:block">
        <nav className="sticky top-24 space-y-7 text-[13.5px]">
          {GROUPS.map((g) => (
            <div key={g.key}>
              <p className="mb-2 font-mono text-[11px] font-medium tracking-[0.08em] text-fg/50 uppercase">{t(`docs.group.${g.key}`)}</p>
              <ul className="space-y-0.5">
                {g.pages.map((p) => (
                  <li key={p}>
                    <Link to={href(p)} className={cx('-mx-2.5 block rounded-md px-2.5 py-1.5', p === slug ? 'bg-subtle font-medium text-fg' : 'text-muted hover:text-fg')}>{names[p] ?? ' '}</Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
      </aside>

      <main className="max-w-[720px] min-w-0">
        <div className="mb-8 lg:hidden">
          <Select value={slug} onChange={(e) => navigate(href(e.target.value))} aria-label={t('nav.docs')}>
            {GROUPS.map((g) => (
              <optgroup key={g.key} label={t(`docs.group.${g.key}`)}>
                {g.pages.map((p) => <option key={p} value={p}>{names[p] ?? p}</option>)}
              </optgroup>
            ))}
          </Select>
        </div>
        <p className="font-mono text-[12px] text-muted">{t(`docs.group.${group.key}`)}</p>
        <h1 className="mt-2 text-[32px] leading-tight font-semibold tracking-[-0.025em]">{title(blocks) || names[slug] || ' '}</h1>
        <div className="mt-8">
          {source === undefined ? <Spinner /> : (
            <Markdown blocks={blocks} directives={{
              clients: <div className="space-y-3"><CopyField value={mcp} /><Clients url={mcp} /></div>,
            }} />
          )}
        </div>

        <div className="mt-16 grid gap-3 border-t border-line pt-8 sm:grid-cols-2">
          {prev ? (
            <Link to={href(prev)} className="rounded-lg border border-line px-4 py-3 hover:border-line-strong">
              <span className="flex items-center gap-1 text-[12px] text-muted"><ArrowLeft className="size-3.5" />{t('docs.prev')}</span>
              <span className="mt-0.5 block text-[14px] font-medium">{names[prev]}</span>
            </Link>
          ) : <span />}
          {next && (
            <Link to={href(next)} className="rounded-lg border border-line px-4 py-3 text-right hover:border-line-strong">
              <span className="flex items-center justify-end gap-1 text-[12px] text-muted">{t('docs.next')}<ArrowRight className="size-3.5" /></span>
              <span className="mt-0.5 block text-[14px] font-medium">{names[next]}</span>
            </Link>
          )}
        </div>
        <a href={`${GITHUB}/edit/main/web/src/docs/${lang}/${slug}.md`} className="mt-6 inline-flex items-center gap-1 text-[12.5px] text-muted hover:text-fg">
          {t('docs.edit')} <ArrowUpRight className="size-3.5" />
        </a>
      </main>

      <aside className="hidden xl:block">
        {toc.length > 1 && (
          <nav className="sticky top-24 text-[12.5px]">
            <p className="mb-2 font-mono text-[11px] font-medium tracking-[0.08em] text-fg/50 uppercase">{t('docs.onThisPage')}</p>
            <ul className="space-y-0.5 border-l border-line">
              {toc.map((h, i) => (
                <li key={h.id}>
                  <a href={`#${h.id}`} className={cx('-ml-px block border-l py-1 pl-3', current === h.id || (!current && i === 0) ? 'border-fg text-fg' : 'border-transparent text-muted hover:text-fg')}>{h.text}</a>
                </li>
              ))}
            </ul>
          </nav>
        )}
      </aside>
    </div>
  );
}
