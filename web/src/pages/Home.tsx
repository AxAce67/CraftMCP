import { Link } from 'react-router';
import { ArrowRight } from 'lucide-react';
import { useI18n } from '../i18n';
import { buttonClass, cx, LevelBadge, Status } from '../components/ui';

/** A still of the console, so people see what they get. */
function ConsolePreview() {
  const { t } = useI18n();
  const rows = [
    { name: 'survival', version: 'Paper 1.21.11', online: true, allowed: ['read', 'modify'], seen: '—' },
    { name: 'lobby', version: 'Purpur 1.21.11', online: true, allowed: ['read', 'modify', 'command'], seen: '—' },
    { name: 'creative', version: 'Paper 1.21.4', online: false, allowed: [], seen: '2 h' },
  ];
  return (
    <div className="overflow-hidden rounded-lg border border-line-strong bg-card shadow-[0_1px_2px_rgba(0,0,0,0.04),0_12px_32px_-16px_rgba(0,0,0,0.12)]">
      <div className="flex h-10 items-center gap-6 border-b border-line px-4 text-xs">
        <span className="font-medium text-fg">{t('dash.servers')}</span>
        <span className="text-muted">{t('dash.activity')}</span>
        <span className="text-muted">{t('dash.apps')}</span>
        <span className="hidden text-muted sm:inline">{t('dash.settings')}</span>
      </div>
      <table className="w-full text-[13px]">
        <thead>
          <tr className="text-left text-xs text-muted">
            <th className="h-8 border-b border-line pl-4 font-medium">{t('server.name')}</th>
            <th className="h-8 border-b border-line font-medium">{t('server.status')}</th>
            <th className="hidden h-8 border-b border-line pr-4 font-medium sm:table-cell">{t('server.allowedShort')}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.name}>
              <td className="border-b border-line py-2.5 pl-4">
                <p className="font-medium">{r.name}</p>
                <p className="text-xs text-muted">{r.version}</p>
              </td>
              <td className="border-b border-line"><Status online={r.online} label={r.online ? t('server.online') : t('server.offline')} /></td>
              <td className="hidden border-b border-line pr-4 sm:table-cell">
                <span className="flex gap-1">{r.allowed.map((l) => <LevelBadge key={l} level={l} />)}</span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="flex items-center gap-2 bg-subtle px-4 py-2.5 font-mono text-xs text-muted">
        <span className="text-fg">read_logs</span> survival · Claude · 0.4 s
      </div>
    </div>
  );
}

/** AI client → CraftMCP ← your server. */
function Diagram() {
  const { t } = useI18n();
  const box = (title: string, sub: string, dark?: boolean) => (
    <div className={cx('rounded-md border px-4 py-3', dark ? 'border-fg bg-fg text-bg' : 'border-line-strong bg-card')}>
      <p className="text-[13px] font-semibold">{title}</p>
      <p className={cx('mt-0.5 text-xs', dark ? 'text-bg/70' : 'text-muted')}>{sub}</p>
    </div>
  );
  const edge = (label: string, dir: 'right' | 'left') => (
    <div className="flex flex-col items-center justify-center px-2 py-2 text-center md:py-0">
      <span className="font-mono text-[11px] text-muted">{label}</span>
      <span className="mt-1 text-muted">{dir === 'right' ? '⟶' : '⟵'}</span>
    </div>
  );
  return (
    <div className="grid items-stretch gap-1 md:grid-cols-[1fr_auto_1fr_auto_1fr]">
      {box(t('home.how.ai'), t('home.how.ai.sub'))}
      {edge(t('home.how.mcp'), 'right')}
      {box(t('home.how.relay'), t('home.how.relay.sub'), true)}
      {edge(t('home.how.ws'), 'left')}
      {box(t('home.how.server'), t('home.how.server.sub'))}
    </div>
  );
}

function Section({ title, lead, children, className }: { title: string; lead?: string; children: React.ReactNode; className?: string }) {
  return (
    <section className={cx('border-t border-line', className)}>
      <div className="mx-auto grid max-w-[1120px] gap-10 px-5 py-20 sm:px-8 lg:grid-cols-[300px_1fr]">
        <div>
          <h2 className="text-xl font-semibold tracking-[-0.01em]">{title}</h2>
          {lead && <p className="mt-3 text-[14px] text-muted">{lead}</p>}
        </div>
        <div className="min-w-0">{children}</div>
      </div>
    </section>
  );
}

export default function Home() {
  const { t } = useI18n();
  const mcpUrl = `${location.origin}/mcp`;
  const features = (['status', 'logs', 'files', 'backup', 'commands', 'servers'] as const)
    .map((k) => ({ title: t(`home.f.${k}.title`), body: t(`home.f.${k}.body`) }));
  const levels = [
    { level: 'read', what: t('home.levels.read'), def: t('home.levels.on') },
    { level: 'modify', what: t('home.levels.modify'), def: t('home.levels.on') },
    { level: 'command', what: t('home.levels.command'), def: t('home.levels.off') },
    { level: 'dangerous', what: t('home.levels.dangerous'), def: t('home.levels.approve') },
  ];

  return (
    <>
      <section className="mx-auto grid max-w-[1120px] items-center gap-14 px-5 pt-20 pb-24 sm:px-8 lg:grid-cols-[1fr_520px] lg:pt-28">
        <div>
          <h1 className="text-[40px] leading-[1.15] font-semibold tracking-[-0.025em] sm:text-[52px]">{t('home.title')}</h1>
          <p className="mt-6 max-w-[540px] text-[16px] leading-relaxed text-muted">{t('home.lead')}</p>
          <div className="mt-9 flex flex-wrap gap-3">
            <Link to="/docs" className={buttonClass('primary', 'lg')}>{t('home.start')} <ArrowRight className="size-4" /></Link>
            <Link to="/docs" className={buttonClass('secondary', 'lg')}>{t('home.readDocs')}</Link>
          </div>
          <p className="mt-5 text-[13px] text-muted">{t('home.free')}</p>
        </div>
        <ConsolePreview />
      </section>

      <Section title={t('home.how.title')} lead={t('home.how.lead')} className="bg-subtle">
        <Diagram />
        <ol className="mt-10 grid gap-x-8 gap-y-8 border-t border-line pt-8 md:grid-cols-3">
          <li>
            <p className="font-mono text-xs text-muted">01</p>
            <h3 className="mt-1.5 text-[15px] font-semibold">{t('home.steps.1.title')}</h3>
            <p className="mt-1 text-[13px] text-muted">{t('home.steps.1.body')}</p>
            <code className="mt-3 block rounded border border-line bg-card px-2.5 py-1.5 font-mono text-xs">plugins/CraftMCP.jar</code>
          </li>
          <li>
            <p className="font-mono text-xs text-muted">02</p>
            <h3 className="mt-1.5 text-[15px] font-semibold">{t('home.steps.2.title')}</h3>
            <p className="mt-1 text-[13px] text-muted">{t('home.steps.2.body')}</p>
            <code className="mt-3 block rounded border border-line bg-card px-2.5 py-1.5 font-mono text-xs">/craftmcp pair</code>
          </li>
          <li>
            <p className="font-mono text-xs text-muted">03</p>
            <h3 className="mt-1.5 text-[15px] font-semibold">{t('home.steps.3.title')}</h3>
            <p className="mt-1 text-[13px] text-muted">{t('home.steps.3.body')}</p>
            <code className="mt-3 block truncate rounded border border-line bg-card px-2.5 py-1.5 font-mono text-xs">{mcpUrl}</code>
          </li>
        </ol>
      </Section>

      <Section title={t('home.features.title')}>
        <dl className="grid gap-x-10 sm:grid-cols-2">
          {features.map((f) => (
            <div key={f.title} className="border-t border-line py-5">
              <dt className="text-[14px] font-semibold">{f.title}</dt>
              <dd className="mt-1 text-[13px] text-muted">{f.body}</dd>
            </div>
          ))}
        </dl>
      </Section>

      <Section title={t('home.levels.title')} lead={t('home.levels.lead')}>
        <div className="overflow-x-auto rounded-md border border-line">
          <table className="w-full text-[13px]">
            <thead className="bg-subtle">
              <tr className="text-left text-xs text-muted">
                <th className="h-9 px-4 font-medium">{t('home.levels.level')}</th>
                <th className="h-9 px-4 font-medium">{t('home.levels.what')}</th>
                <th className="h-9 px-4 font-medium">{t('home.levels.default')}</th>
              </tr>
            </thead>
            <tbody>
              {levels.map((l) => (
                <tr key={l.level} className="border-t border-line">
                  <td className="px-4 py-3"><LevelBadge level={l.level} /></td>
                  <td className="px-4 py-3">{l.what}</td>
                  <td className={cx('px-4 py-3', l.def === t('home.levels.on') ? 'text-fg' : 'text-muted')}>{l.def}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <ul className="mt-8 grid gap-x-10 gap-y-3 text-[13px] text-muted sm:grid-cols-2">
          {(['home.s.scope', 'home.s.secrets', 'home.s.audit', 'home.s.revoke'] as const).map((k) => (
            <li key={k} className="border-l-2 border-line-strong pl-3">{t(k)}</li>
          ))}
        </ul>
      </Section>

      <Section title={t('home.clients.title')}>
        <p className="flex flex-wrap gap-x-8 gap-y-2 text-[15px] font-medium">
          {['Claude', 'ChatGPT', 'Claude Code', 'Cursor', 'VS Code', 'Gemini CLI'].map((c) => <span key={c}>{c}</span>)}
        </p>
        <Link to="/docs" className="mt-5 inline-flex items-center gap-1 text-[13px] text-accent hover:underline">
          {t('home.readDocs')} <ArrowRight className="size-3.5" />
        </Link>
      </Section>

      <Section title={t('home.faq.title')}>
        <div className="divide-y divide-line border-y border-line">
          {([1, 2, 3, 4] as const).map((n) => (
            <details key={n} className="group py-4">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[14px] font-medium">
                {t(`home.faq.${n}.q`)}
                <span className="text-muted transition group-open:rotate-45">+</span>
              </summary>
              <p className="mt-2 max-w-2xl text-[13px] text-muted">{t(`home.faq.${n}.a`)}</p>
            </details>
          ))}
        </div>
      </Section>

      <section className="border-t border-line bg-fg text-bg">
        <div className="mx-auto flex max-w-[1120px] flex-wrap items-center justify-between gap-6 px-5 py-14 sm:px-8">
          <p className="text-xl font-semibold tracking-[-0.01em]">{t('home.cta.title')}</p>
          <Link to="/docs" className="inline-flex h-10 items-center gap-1.5 rounded-md bg-bg px-4 text-sm font-medium text-fg hover:bg-[#ececea]">
            {t('home.start')} <ArrowRight className="size-4" />
          </Link>
        </div>
      </section>
    </>
  );
}
