import { useState, type ReactNode } from 'react';
import { ExternalLink } from 'lucide-react';
import { useI18n } from '../i18n';
import { GITHUB } from '../components/layout';
import { CodeBlock, CopyField, cx } from '../components/ui';

function Step({ n, title, children }: { n: number; title: string; children: ReactNode }) {
  return (
    <section className="relative border-l border-line pb-12 pl-8 last:pb-0">
      <span className="absolute top-0 -left-[13px] flex size-[26px] items-center justify-center rounded-full border border-line bg-card font-mono text-xs text-accent">
        {n}
      </span>
      <h2 className="text-lg font-semibold tracking-tight">{title}</h2>
      <div className="mt-3 space-y-4 text-[15px] leading-relaxed text-muted">{children}</div>
    </section>
  );
}

/** How to add the MCP URL in the common clients. */
function Clients({ url }: { url: string }) {
  const { t } = useI18n();
  const tabs: { id: string; label: string; body: ReactNode }[] = [
    { id: 'claude-code', label: 'Claude Code', body: <CodeBlock>{`claude mcp add --transport http craftmcp ${url}`}</CodeBlock> },
    { id: 'claude', label: 'Claude', body: <p>{t('docs.claude')}</p> },
    { id: 'chatgpt', label: 'ChatGPT', body: <p>{t('docs.chatgpt')}</p> },
    { id: 'cursor', label: 'Cursor', body: <CodeBlock label="~/.cursor/mcp.json">{JSON.stringify({ mcpServers: { craftmcp: { url } } }, null, 2)}</CodeBlock> },
    { id: 'vscode', label: 'VS Code', body: <CodeBlock label=".vscode/mcp.json">{JSON.stringify({ servers: { craftmcp: { type: 'http', url } } }, null, 2)}</CodeBlock> },
    { id: 'gemini', label: 'Gemini CLI', body: <CodeBlock label="~/.gemini/settings.json">{JSON.stringify({ mcpServers: { craftmcp: { httpUrl: url } } }, null, 2)}</CodeBlock> },
  ];
  const [active, setActive] = useState(tabs[0].id);
  return (
    <div>
      <div className="flex flex-wrap gap-1 border-b border-line">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActive(tab.id)}
            className={cx('-mb-px border-b-2 px-3 py-2 text-sm transition',
              active === tab.id ? 'border-accent font-medium text-fg' : 'border-transparent text-muted hover:text-fg')}
          >
            {tab.label}
          </button>
        ))}
      </div>
      <div className="pt-4">{tabs.find((tab) => tab.id === active)?.body}</div>
      <p className="mt-4 text-sm">{t('docs.3.other')}</p>
    </div>
  );
}

export default function Docs() {
  const { t } = useI18n();
  const url = `${location.origin}/mcp`;
  return (
    <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
      <h1 className="text-3xl font-semibold tracking-tight">{t('docs.title')}</h1>
      <p className="mt-3 text-lg text-muted">{t('docs.lead')}</p>
      <p className="mt-6 rounded-lg border border-line bg-subtle px-4 py-3 text-sm text-muted">{t('docs.req')}</p>

      <div className="mt-12 ml-3">
        <Step n={1} title={t('docs.1.title')}>
          <p>{t('docs.1.body')}</p>
          <a href={`${GITHUB}/releases`} className="inline-flex items-center gap-1.5 text-sm font-medium text-accent hover:underline">
            {t('docs.1.link')} <ExternalLink className="size-3.5" />
          </a>
        </Step>
        <Step n={2} title={t('docs.2.title')}>
          <p>{t('docs.2.body')}</p>
          <CodeBlock>/craftmcp pair</CodeBlock>
          <p>{t('docs.2.after')}</p>
        </Step>
        <Step n={3} title={t('docs.3.title')}>
          <p>{t('docs.3.body')}</p>
          <CopyField value={url} />
          <Clients url={url} />
        </Step>
        <Step n={4} title={t('docs.4.title')}>
          <p>{t('docs.4.body')}</p>
          <CodeBlock label="plugins/CraftMCP/config.yml">allowed-levels: [read, modify, command, dangerous]</CodeBlock>
          <p>{t('docs.4.after')}</p>
        </Step>
        <Step n={5} title={t('docs.5.title')}>
          <ul className="space-y-2">
            {t('docs.5.examples').split('|').map((e) => (
              <li key={e} className="rounded-lg border border-line bg-card px-4 py-2.5 text-sm text-fg">“{e}”</li>
            ))}
          </ul>
        </Step>
      </div>
    </div>
  );
}
