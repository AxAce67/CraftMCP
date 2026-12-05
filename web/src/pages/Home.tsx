import { Fragment, type ReactNode } from 'react';
import { Link } from 'react-router';
import { ArrowRight, Code2, MessageSquare } from 'lucide-react';
import { useI18n } from '../i18n';
import { brandPaths } from '../components/brands';
import { buttonClass, cx, LevelBadge, Logo, Rich, Status } from '../components/ui';

const wrap = 'mx-auto max-w-[1120px] px-5 sm:px-8';

function Brand({ path }: { path: string }) {
  return <svg viewBox="0 0 24 24" className="size-[18px] shrink-0" aria-hidden="true"><path fill="currentColor" d={path} /></svg>;
}

/** The AI clients people know, in grey so they do not shout. */
function ClientLogos() {
  const { t } = useI18n();
  const clients: { name: string; icon: ReactNode }[] = [
    { name: 'Claude', icon: <Brand path={brandPaths.claude} /> },
    { name: 'ChatGPT', icon: <MessageSquare className="size-[18px]" /> },
    { name: 'Gemini', icon: <Brand path={brandPaths.gemini} /> },
    { name: 'Cursor', icon: <Brand path={brandPaths.cursor} /> },
    { name: 'VS Code', icon: <Code2 className="size-[18px]" /> },
    { name: 'GitHub Copilot', icon: <Brand path={brandPaths.copilot} /> },
    { name: 'Windsurf', icon: <Brand path={brandPaths.windsurf} /> },
  ];
  return (
    <div className="flex flex-wrap items-center gap-x-7 gap-y-3">
      <span className="text-xs font-medium text-muted">{t('home.clientsLabel')}</span>
      {clients.map((c) => (
        <span key={c.name} className="inline-flex items-center gap-2 text-[14px] font-medium text-fg/65">
          {c.icon}
          {c.name}
        </span>
      ))}
    </div>
  );
}

/** A still of the console, so people see what they get. */
function ConsolePreview() {
  const { t } = useI18n();
  const rows = [
    { name: 'survival', version: 'Paper 1.21.11', online: true, allowed: ['read', 'modify'], plugin: '0.2.0', seen: '—' },
    { name: 'lobby', version: 'Purpur 1.21.11', online: true, allowed: ['read', 'modify', 'command'], plugin: '0.2.0', seen: '—' },
    { name: 'creative', version: 'Paper 1.21.4', online: false, allowed: [], plugin: '0.2.0', seen: '2 h' },
  ];
  const th = 'h-9 border-b border-line px-4 text-left text-xs font-medium text-muted first:pl-5';
  const td = 'border-b border-line px-4 py-3 first:pl-5';
  return (
    <div className="overflow-hidden rounded-lg border border-line-strong bg-card shadow-[0_1px_2px_rgba(0,0,0,0.04),0_32px_64px_-32px_rgba(0,0,0,0.25)]">
      <div className="flex h-11 items-center gap-2.5 border-b border-line px-5 text-[13px]">
        <Logo size={18} />
        <span className="text-line-strong">/</span>
        <span className="font-medium">steve</span>
      </div>
      <div className="flex gap-5 border-b border-line px-5 text-[13px]">
        <span className="relative py-2.5 font-medium after:absolute after:inset-x-0 after:-bottom-px after:h-0.5 after:bg-fg">{t('dash.servers')}</span>
        <span className="py-2.5 text-muted">{t('dash.activity')}</span>
        <span className="py-2.5 text-muted">{t('dash.apps')}</span>
        <span className="py-2.5 text-muted">{t('dash.settings')}</span>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-[13px]">
          <thead>
            <tr>
              <th className={th}>{t('server.name')}</th>
              <th className={th}>{t('server.status')}</th>
              <th className={th}>{t('server.allowedShort')}</th>
              <th className={cx(th, 'hidden md:table-cell')}>{t('server.plugin')}</th>
              <th className={cx(th, 'hidden md:table-cell')}>{t('server.lastSeen')}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.name} className="last:[&>td]:border-b-0">
                <td className={td}>
                  <p className="font-medium">{r.name}</p>
                  <p className="text-xs text-muted">{r.version}</p>
                </td>
                <td className={td}><Status online={r.online} label={r.online ? t('server.online') : t('server.offline')} /></td>
                <td className={td}>
                  {r.allowed.length ? <span className="flex gap-1">{r.allowed.map((l) => <LevelBadge key={l} level={l} />)}</span> : <span className="text-muted">—</span>}
                </td>
                <td className={cx(td, 'hidden text-muted md:table-cell')}>{r.plugin}</td>
                <td className={cx(td, 'hidden text-muted md:table-cell')}>{r.seen}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/** A panel that looks like a piece of the product: a title bar and some content. */
function Panel({ title, children, dark }: { title: ReactNode; children: ReactNode; dark?: boolean }) {
  return (
    <div className={cx('overflow-hidden rounded-lg border shadow-[0_24px_48px_-28px_rgba(0,0,0,0.22)]',
      dark ? 'border-[#2a2a2a] bg-[#161616] text-[#e8e8e8]' : 'border-line-strong bg-card')}>
      <div className={cx('flex h-9 items-center gap-2 border-b px-4 font-mono text-xs', dark ? 'border-[#2a2a2a] text-[#9a9a9a]' : 'border-line text-muted')}>
        {title}
      </div>
      {children}
    </div>
  );
}

function StatusPanel() {
  const stats = [['TPS', '14.2', 'text-warn'], ['MSPT', '70.4 ms', 'text-warn'], ['Memory', '5.1 / 8 GB', ''], ['Players', '23', '']];
  return (
    <Panel title={<><span className="text-fg">server_status</span> · survival</>}>
      <div className="grid grid-cols-2 border-b border-line sm:grid-cols-4">
        {stats.map(([k, v, tone]) => (
          <div key={k} className="border-line px-4 py-3 not-last:border-r max-sm:nth-2:border-r-0 max-sm:nth-[-n+2]:border-b">
            <p className="text-[11px] text-muted">{k}</p>
            <p className={cx('mt-0.5 font-mono text-[15px] font-medium tabular-nums', tone)}>{v}</p>
          </div>
        ))}
      </div>
      <div className="px-4 py-3 font-mono text-[12px] leading-[1.7]">
        <p className="text-muted">[09:41:07 INFO]: [ClearLag] Removed 0 entities</p>
        <p className="text-danger">[09:41:12 ERROR]: [ClearLag] Could not load config.yml</p>
        <p className="pl-4 text-danger/80">while scanning a simple key at line 14, column 3</p>
        <p className="text-muted">[09:41:30 WARN]: Can't keep up! Is the server overloaded?</p>
      </div>
    </Panel>
  );
}

function DiffPanel() {
  const { t } = useI18n();
  const lines: [string, string][] = [
    [' ', 'settings:'],
    [' ', '  auto-removal:'],
    ['-', '    interval 300'],
    ['+', '    interval: 300'],
    [' ', '    remove-mobs: true'],
    ['-', '  entity-limit: 9999'],
    ['+', '  entity-limit: 1200'],
  ];
  return (
    <Panel title={<><span className="text-fg">write_file</span> · plugins/ClearLag/config.yml</>}>
      <div className="py-2 font-mono text-[12px] leading-[1.8]">
        {lines.map(([sign, text], i) => (
          <div key={i} className={cx('flex px-4', sign === '+' && 'bg-[#eaf6ee] text-[#17663a]', sign === '-' && 'bg-[#fcefee] text-[#a3322b]')}>
            <span className="w-4 shrink-0 select-none opacity-60">{sign}</span>
            <span className="whitespace-pre">{text}</span>
          </div>
        ))}
      </div>
      <div className="flex items-center gap-2 border-t border-line bg-subtle px-4 py-2.5 text-xs text-muted">
        <span className="size-1.5 rounded-full bg-ok" />
        {t('home.x.backup')}: <code className="font-mono text-fg/80">config.yml.2026-12-06T09-42.bak</code>
      </div>
    </Panel>
  );
}

/** The in-game approval, drawn like the Minecraft chat. */
function ChatPanel() {
  const { t } = useI18n();
  return (
    <Panel dark title="Minecraft · survival">
      <div className="space-y-1 bg-[linear-gradient(180deg,#2b3a22_0%,#1e2a18_100%)] p-4 font-mono text-[12.5px] leading-[1.7]">
        <p><span className="text-[#aaaaaa]">&lt;Alex&gt;</span> {t('home.x.chat.say')}</p>
        <div className="rounded-sm bg-black/45 px-2.5 py-1.5">
          <p><span className="text-[#55ff55]">[CraftMCP]</span> {t('home.x.chat.request', { app: 'Claude' })}</p>
          <p className="text-[#ffff55]">/op Steve</p>
          <p>
            <span className="font-semibold text-[#55ff55]">{t('home.x.chat.approve')}</span>{' '}
            <span className="font-semibold text-[#ff5555]">{t('home.x.chat.deny')}</span>
          </p>
        </div>
        <p><span className="text-[#55ff55]">[CraftMCP]</span> <span className="text-[#aaaaaa]">{t('home.x.chat.done')}</span></p>
      </div>
    </Panel>
  );
}

function Showcase({ title, body, visual, flip }: { title: string; body: string; visual: ReactNode; flip?: boolean }) {
  return (
    <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
      <div className={cx(flip && 'lg:order-2')}>
        <h3 className="text-[22px] leading-snug font-semibold tracking-[-0.015em]">{title}</h3>
        <p className="mt-3 text-[15px] text-muted">{body}</p>
      </div>
      <div className={cx('min-w-0', flip && 'lg:order-1')}>{visual}</div>
    </div>
  );
}

/** AI client → CraftMCP ← your server. */
function Diagram() {
  const { t } = useI18n();
  const box = (title: string, sub: string, dark?: boolean) => (
    <div className={cx('flex flex-col justify-center rounded-md border px-4 py-3', dark ? 'border-fg bg-fg text-bg' : 'border-line-strong bg-card')}>
      <p className="text-[13px] font-semibold">{title}</p>
      <p className={cx('mt-0.5 text-xs', dark ? 'text-bg/70' : 'text-muted')}>{sub}</p>
    </div>
  );
  const edge = (label: string, dir: 'right' | 'left') => (
    <div className="flex items-center justify-center gap-2 py-1 md:flex-col md:gap-1 md:px-3 md:py-0">
      <span className="text-[11px] whitespace-nowrap text-muted">{label}</span>
      <span className="text-muted" aria-hidden><span className="hidden md:inline">{dir === 'right' ? '→' : '←'}</span><span className="md:hidden">{dir === 'right' ? '↓' : '↑'}</span></span>
    </div>
  );
  return (
    <div className="grid md:grid-cols-[1fr_auto_1fr_auto_1fr]">
      {box(t('home.how.ai'), t('home.how.ai.sub'))}
      {edge(t('home.how.mcp'), 'right')}
      {box(t('home.how.relay'), t('home.how.relay.sub'), true)}
      {edge(t('home.how.ws'), 'left')}
      {box(t('home.how.server'), t('home.how.server.sub'))}
    </div>
  );
}

function Heading({ title, lead }: { title: string; lead?: string }) {
  return (
    <div className="max-w-2xl">
      <h2 className="text-[28px] leading-tight font-semibold tracking-[-0.02em]">{title}</h2>
      {lead && <p className="mt-3 text-[15px] text-muted"><Rich text={lead} /></p>}
    </div>
  );
}

function Lines({ text }: { text: string }) {
  return <>{text.split('\n').map((line, i) => <Fragment key={i}>{i > 0 && <br className="hidden sm:block" />}{line}</Fragment>)}</>;
}

export default function Home() {
  const { t } = useI18n();
  const mcpUrl = `${location.origin}/mcp`;
  const levels = [
    { level: 'read', what: t('home.levels.read'), on: true, def: t('home.levels.on') },
    { level: 'modify', what: t('home.levels.modify'), on: true, def: t('home.levels.on') },
    { level: 'command', what: t('home.levels.command'), on: false, def: t('home.levels.off') },
    { level: 'dangerous', what: t('home.levels.dangerous'), on: false, def: t('home.levels.approve') },
  ];
  const steps = [
    { title: t('home.steps.1.title'), body: t('home.steps.1.body'), code: 'plugins/CraftMCP.jar' },
    { title: t('home.steps.2.title'), body: t('home.steps.2.body'), code: '/craftmcp pair' },
    { title: t('home.steps.3.title'), body: t('home.steps.3.body'), code: mcpUrl },
  ];
  const safety = ['scope', 'secrets', 'audit', 'revoke'] as const;

  return (
    <>
      <div className="relative overflow-hidden">
        <div aria-hidden className="bg-blocks pointer-events-none absolute inset-0" />
        <section className={cx(wrap, 'relative pt-20 pb-14 sm:pt-24')}>
          <h1 className="max-w-[860px] text-[36px] leading-[1.2] font-semibold tracking-[-0.025em] sm:text-[50px]">
            <Lines text={t('home.title')} />
          </h1>
          <p className="mt-6 max-w-[620px] text-[16px] leading-relaxed text-muted">{t('home.lead')}</p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link to="/docs" className={buttonClass('primary', 'lg')}>{t('home.start')} <ArrowRight className="size-4" /></Link>
            <Link to="/docs" className={buttonClass('secondary', 'lg')}>{t('home.readDocs')}</Link>
            <span className="ml-1 text-[13px] text-muted">{t('home.free')}</span>
          </div>
        </section>
        <section className={cx(wrap, 'relative pb-16')}>
          <ConsolePreview />
        </section>
      </div>

      <section className="border-y border-line bg-subtle">
        <div className={cx(wrap, 'py-7')}><ClientLogos /></div>
      </section>

      <section>
        <div className={cx(wrap, 'space-y-24 py-24')}>
          <Showcase title={t('home.x.status.title')} body={t('home.x.status.body')} visual={<StatusPanel />} />
          <Showcase flip title={t('home.x.files.title')} body={t('home.x.files.body')} visual={<DiffPanel />} />
          <Showcase title={t('home.x.approve.title')} body={t('home.x.approve.body')} visual={<ChatPanel />} />
        </div>
      </section>

      <section className="border-t border-line bg-subtle">
        <div className={cx(wrap, 'py-20')}>
          <Heading title={t('home.how.title')} lead={t('home.how.lead')} />
          <div className="mt-10"><Diagram /></div>
          <ol className="mt-10 grid gap-px overflow-hidden rounded-md border border-line bg-line md:grid-cols-3">
            {steps.map((s, i) => (
              <li key={s.title} className="flex flex-col bg-card p-5">
                <h3 className="text-[14px] font-semibold"><span className="mr-1.5 text-muted">{i + 1}.</span>{s.title}</h3>
                <p className="mt-1 mb-4 text-[13px] text-muted"><Rich text={s.body} /></p>
                <code className="mt-auto block truncate rounded border border-line bg-code px-2.5 py-1.5 font-mono text-xs">{s.code}</code>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="border-t border-line">
        <div className={cx(wrap, 'grid gap-10 py-20 lg:grid-cols-[320px_1fr]')}>
          <Heading title={t('home.levels.title')} lead={t('home.levels.lead')} />
          <div className="min-w-0 space-y-6">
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
                      <td className="w-px px-4 py-3 whitespace-nowrap"><LevelBadge level={l.level} /></td>
                      <td className="px-4 py-3">{l.what}</td>
                      <td className={cx('px-4 py-3', l.on ? 'text-fg' : 'text-muted')}>{l.def}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="grid gap-px overflow-hidden rounded-md border border-line bg-line sm:grid-cols-2">
              {safety.map((k) => (
                <div key={k} className="bg-card px-4 py-3.5">
                  <p className="text-[13px] font-semibold">{t(`home.s.${k}.title`)}</p>
                  <p className="mt-1 text-[13px] text-muted">{t(`home.s.${k}`)}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="border-t border-line">
        <div className={cx(wrap, 'grid gap-10 py-20 lg:grid-cols-[320px_1fr]')}>
          <Heading title={t('home.faq.title')} />
          <div className="divide-y divide-line rounded-md border border-line">
            {([1, 2, 3, 4] as const).map((n) => (
              <details key={n} className="group px-5">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 text-[14px] font-medium">
                  {t(`home.faq.${n}.q`)}
                  <span className="text-lg leading-none text-muted transition group-open:rotate-45">+</span>
                </summary>
                <p className="-mt-1 max-w-2xl pb-4 text-[13px] text-muted">{t(`home.faq.${n}.a`)}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section className="border-t border-line">
        <div className={cx(wrap, 'py-16')}>
          <div className="relative overflow-hidden rounded-lg border border-line-strong bg-card px-8 py-10 sm:px-10">
            <div aria-hidden className="bg-blocks pointer-events-none absolute inset-0 [mask-image:linear-gradient(90deg,transparent_30%,#000)]" />
            <div className="relative flex flex-wrap items-center justify-between gap-6">
              <div>
                <p className="text-[22px] font-semibold tracking-[-0.015em]">{t('home.cta.title')}</p>
                <p className="mt-1 text-[13px] text-muted">{t('home.free')}</p>
              </div>
              <div className="flex gap-3">
                <Link to="/docs" className={buttonClass('primary', 'lg')}>{t('home.start')} <ArrowRight className="size-4" /></Link>
                <Link to="/login" className={buttonClass('secondary', 'lg')}>{t('nav.signIn')}</Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
