import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { ArrowLeft, ArrowRight, ArrowUpRight, Code2, MessageSquare, Terminal, type LucideIcon } from 'lucide-react';
import { useI18n, type Lang } from '../i18n';
import { GITHUB } from '../components/layout';
import { buttonClass, CodeBlock, CopyField, cx, Mark, Rich, Select, Spinner } from '../components/ui';
import { headings, Markdown, parse, title } from '../components/Markdown';
import type { BrandName } from '../components/brands';
import { NotFound } from './Auth';

/** The pages, in the order of the side menu. Each is docs/<lang>/<slug>.md; its first "# " line is its title. */
const GROUPS: { key: 'start' | 'guides' | 'reference' | 'more'; pages: string[] }[] = [
  { key: 'start', pages: ['getting-started', 'levels'] },
  { key: 'guides', pages: ['notifications', 'velocity', 'fabric', 'dashboard', 'updating'] },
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

type Category = 'cli' | 'chat' | 'editor';
interface Client { id: string; label: string; mark?: BrandName; icon?: LucideIcon; body: ReactNode }

/** How to add the MCP URL, for each kind of client: terminal, chat app or editor. */
function Clients({ url }: { url: string }) {
  const { t } = useI18n();
  const json = (v: unknown) => JSON.stringify(v, null, 2);
  const text = (s: string) => <p className="text-[14px] leading-relaxed"><Rich text={s} /></p>;
  const cursorLink = `cursor://anysphere.cursor-deeplink/mcp/install?name=craftmcp&config=${btoa(JSON.stringify({ url }))}`;
  const groups: Record<Category, Client[]> = {
    cli: [
      { id: 'claude-code', label: 'Claude Code', mark: 'claude', body: <>
        <CodeBlock>{`claude mcp add --transport http craftmcp ${url}`}</CodeBlock>
        {text(t('docs.c.claudeCode'))}
      </> },
      { id: 'codex', label: 'Codex', mark: 'codex', body: <>
        <CodeBlock>{`codex mcp add craftmcp --url ${url}\ncodex mcp login craftmcp`}</CodeBlock>
        {text(t('docs.c.login'))}
      </> },
      { id: 'gemini', label: 'Gemini CLI', mark: 'gemini', body: <>
        <CodeBlock>{`gemini mcp add --transport http craftmcp ${url}`}</CodeBlock>
        {text(t('docs.c.gemini'))}
      </> },
      { id: 'copilot-cli', label: 'Copilot CLI', mark: 'copilot', body: <>
        <CodeBlock>{`copilot mcp add --transport http craftmcp ${url}`}</CodeBlock>
        {text(t('docs.c.firstUse'))}
      </> },
      { id: 'opencode', label: 'OpenCode', icon: Terminal, body: <>
        <CodeBlock label="opencode.json">{json({ $schema: 'https://opencode.ai/config.json', mcp: { craftmcp: { type: 'remote', url } } })}</CodeBlock>
        <CodeBlock>opencode mcp auth craftmcp</CodeBlock>
      </> },
    ],
    chat: [
      { id: 'claude', label: 'Claude', mark: 'claude', body: text(t('docs.claude')) },
      { id: 'chatgpt', label: 'ChatGPT', mark: 'openai', body: text(t('docs.chatgpt')) },
      { id: 'lechat', label: 'Le Chat', icon: MessageSquare, body: text(t('docs.c.lechat')) },
    ],
    editor: [
      { id: 'cursor', label: 'Cursor', mark: 'cursor', body: <>
        <a href={cursorLink} className={buttonClass('primary')}><Mark name="cursor" className="size-4" />{t('docs.c.addTo', { app: 'Cursor' })}</a>
        {text(t('docs.c.orFile'))}
        <CodeBlock label="~/.cursor/mcp.json">{json({ mcpServers: { craftmcp: { url } } })}</CodeBlock>
      </> },
      { id: 'vscode', label: 'VS Code', mark: 'vscode', body: <>
        <CodeBlock>{`code --add-mcp '${JSON.stringify({ name: 'craftmcp', type: 'http', url })}'`}</CodeBlock>
        {text(t('docs.c.orFile'))}
        <CodeBlock label=".vscode/mcp.json">{json({ servers: { craftmcp: { type: 'http', url } } })}</CodeBlock>
      </> },
      { id: 'windsurf', label: 'Windsurf', mark: 'windsurf', body: <>
        <CodeBlock label="~/.codeium/windsurf/mcp_config.json">{json({ mcpServers: { craftmcp: { serverUrl: url } } })}</CodeBlock>
        {text(t('docs.c.firstUse'))}
      </> },
      { id: 'zed', label: 'Zed', icon: Code2, body: <>
        <CodeBlock label="~/.config/zed/settings.json">{json({ context_servers: { craftmcp: { url } } })}</CodeBlock>
        {text(t('docs.c.firstUse'))}
      </> },
      { id: 'jetbrains', label: 'JetBrains', icon: Code2, body: <>
        {text(t('docs.c.jetbrains'))}
        <CodeBlock>{json({ mcpServers: { craftmcp: { url } } })}</CodeBlock>
      </> },
      { id: 'cline', label: 'Cline', mark: 'cline', body: <>
        {text(t('docs.c.cline'))}
        <CodeBlock label="cline_mcp_settings.json">{json({ mcpServers: { craftmcp: { type: 'streamableHttp', url } } })}</CodeBlock>
      </> },
    ],
  };
  const [category, setCategory] = useState<Category>('cli');
  const [active, setActive] = useState<Record<Category, string>>({ cli: 'claude-code', chat: 'claude', editor: 'cursor' });
  const list = groups[category];
  const client = list.find((c) => c.id === active[category]) ?? list[0];
  const icon = (c: Client, cls: string) => (c.mark ? <Mark name={c.mark} className={cls} /> : c.icon ? <c.icon className={cls} strokeWidth={1.75} /> : null);
  return (
    <div className="overflow-hidden rounded-xl border border-line-strong">
      <div className="flex gap-1 border-b border-line bg-subtle p-1.5">
        {(['cli', 'chat', 'editor'] as const).map((k) => {
          const Icon = k === 'cli' ? Terminal : k === 'chat' ? MessageSquare : Code2;
          return (
            <button key={k} onClick={() => setCategory(k)} aria-pressed={category === k}
              className={cx('flex flex-1 items-center justify-center gap-1.5 rounded-md px-3 py-1.5 text-[13px] whitespace-nowrap transition-colors',
                category === k ? 'bg-card font-medium text-fg shadow-sm ring-1 ring-line' : 'text-muted hover:text-fg')}>
              <Icon className="size-3.5" strokeWidth={1.75} />{t(`docs.cat.${k}`)}
            </button>
          );
        })}
      </div>
      <div className="flex flex-wrap gap-1.5 border-b border-line px-3 py-2.5">
        {list.map((c) => (
          <button key={c.id} onClick={() => setActive((s) => ({ ...s, [category]: c.id }))}
            className={cx('flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[12.5px] transition-colors',
              c.id === client.id ? 'border-fg bg-fg text-bg' : 'border-line text-muted hover:border-line-strong hover:text-fg')}>
            {icon(c, 'size-3.5')}{c.label}
          </button>
        ))}
      </div>
      <div className="space-y-3 p-4">{client.body}</div>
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
