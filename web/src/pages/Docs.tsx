import { useEffect, useState, type ReactNode } from 'react';
import { ArrowUpRight, Info } from 'lucide-react';
import { useI18n } from '../i18n';
import { GITHUB } from '../components/layout';
import { CodeBlock, CopyField, cx, Mark, Rich } from '../components/ui';
import type { BrandName } from '../components/brands';

function Step({ id, n, title, children }: { id: string; n: number; title: string; children: ReactNode }) {
  return (
    <section id={id} className="group relative scroll-mt-20 pb-12 pl-12 last:pb-0">
      <span aria-hidden className="absolute top-8 bottom-0 left-[13px] w-px bg-line group-last:hidden" />
      <span className="absolute top-0 left-0 flex size-7 items-center justify-center rounded-md border border-line-strong bg-card font-mono text-[12px] font-medium">{n}</span>
      <h2 className="pt-0.5 text-lg font-semibold tracking-[-0.01em]">{title}</h2>
      <div className="mt-4 space-y-4 text-[14px] leading-relaxed">{children}</div>
    </section>
  );
}

/** The section nearest the top of the screen, for the table of contents. */
function useCurrentSection(ids: string[]): string {
  const [current, setCurrent] = useState('');
  useEffect(() => {
    const update = () => {
      let found = '';
      for (const id of ids) {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top < 140) found = id;
      }
      // At the end of the page the last sections cannot reach the top; the last one shown wins.
      const atEnd = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
      if (atEnd) {
        for (const id of ids) {
          const el = document.getElementById(id);
          if (el && el.getBoundingClientRect().top < window.innerHeight) found = id;
        }
      }
      setCurrent(found);
    };
    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    return () => {
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, []);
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
      <div className="p-4 [&>div]:-m-4 [&>div]:rounded-none [&>div]:border-0">{tabs.find((tab) => tab.id === active)?.body}</div>
    </div>
  );
}

export default function Docs() {
  const { t } = useI18n();
  const url = `${location.origin}/mcp`;
  const current = useCurrentSection(['install', 'pair', 'connect', 'levels', 'examples']);
  const toc = [
    { id: 'install', title: t('docs.1.title') },
    { id: 'pair', title: t('docs.2.title') },
    { id: 'connect', title: t('docs.3.title') },
    { id: 'levels', title: t('docs.4.title') },
    { id: 'examples', title: t('docs.5.title') },
  ];
  return (
    <>
    <div className="relative overflow-hidden border-b border-line bg-subtle">
      <div aria-hidden className="bg-blocks absolute inset-0" />
      <div className="relative mx-auto max-w-[1120px] px-5 py-14 sm:px-8">
        <p className="font-mono text-[12px] text-muted">{t('nav.docs')}</p>
        <h1 className="mt-2 text-[36px] leading-tight font-semibold tracking-[-0.025em]">{t('docs.title')}</h1>
        <p className="mt-3 max-w-[620px] text-[15px] text-muted">{t('docs.lead')}</p>
        <p className="mt-6 inline-flex items-center gap-2 rounded-md border border-line-strong bg-card px-3 py-2 text-[13px]"><Info className="size-3.5 text-muted" />{t('docs.req')}</p>
      </div>
    </div>
    <div className="mx-auto grid max-w-[1120px] gap-12 px-5 py-14 sm:px-8 lg:grid-cols-[200px_1fr]">
      <aside className="hidden lg:block">
        <nav className="sticky top-24 space-y-1 text-[13px]">
          <p className="mb-2 text-xs font-medium text-muted">{t('docs.title')}</p>
          {toc.map((s, i) => (
            <a key={s.id} href={`#${s.id}`} className={cx('block border-l py-1 pl-3', current === s.id || (!current && i === 0) ? 'border-fg text-fg' : 'border-line text-muted hover:text-fg')}>{s.title}</a>
          ))}
        </nav>
      </aside>
      <div className="max-w-[720px] min-w-0">
        <div>
          <Step id="install" n={1} title={t('docs.1.title')}>
            <p><Rich text={t('docs.1.body')} /></p>
            <a href={`${GITHUB}/releases`} className="inline-flex items-center gap-1 text-[13px] text-accent hover:underline">
              {t('docs.1.link')} <ArrowUpRight className="size-3.5" />
            </a>
          </Step>
          <Step id="pair" n={2} title={t('docs.2.title')}>
            <p>{t('docs.2.body')}</p>
            <CodeBlock>/craftmcp pair</CodeBlock>
            <p><Rich text={t('docs.2.after')} /></p>
          </Step>
          <Step id="connect" n={3} title={t('docs.3.title')}>
            <p>{t('docs.3.body')}</p>
            <CopyField value={url} />
            <Clients url={url} />
            <p className="text-[13px] text-muted">{t('docs.3.other')}</p>
          </Step>
          <Step id="levels" n={4} title={t('docs.4.title')}>
            <p><Rich text={t('docs.4.body')} /></p>
            <CodeBlock label="plugins/CraftMCP/config.yml">allowed-levels: [read, modify, command]</CodeBlock>
            <p><Rich text={t('docs.4.after')} /></p>
          </Step>
          <Step id="examples" n={5} title={t('docs.5.title')}>
            <ul className="divide-y divide-line rounded-md border border-line">
              {t('docs.5.examples').split('|').map((e) => <li key={e} className="px-4 py-2.5 text-[13px]">{e}</li>)}
            </ul>
          </Step>
        </div>
      </div>
    </div>
    </>
  );
}
