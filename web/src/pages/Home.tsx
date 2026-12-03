import { Fragment, type ReactNode } from 'react';
import { Link } from 'react-router';
import { ArrowRight } from 'lucide-react';
import { useI18n } from '../i18n';
import { buttonClass, cx, LevelBadge, Logo, Rich, Status } from '../components/ui';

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
    <div className="overflow-hidden rounded-lg border border-line-strong bg-card shadow-[0_24px_48px_-24px_rgba(0,0,0,0.18)]">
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

const wrap = 'mx-auto max-w-[1120px] px-5 sm:px-8';

function Heading({ title, lead }: { title: string; lead?: string }) {
  return (
    <div className="max-w-2xl">
      <h2 className="text-[26px] leading-tight font-semibold tracking-[-0.015em]">{title}</h2>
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
  const features = (['status', 'logs', 'files', 'backup', 'commands', 'servers'] as const)
    .map((k) => ({ title: t(`home.f.${k}.title`), body: t(`home.f.${k}.body`) }));
  const levels = [
    { level: 'read', what: t('home.levels.read'), on: true, def: t('home.levels.on') },
    { level: 'modify', what: t('home.levels.modify'), on: true, def: t('home.levels.on') },
    { level: 'command', what: t('home.levels.command'), on: false, def: t('home.levels.off') },
    { level: 'dangerous', what: t('home.levels.dangerous'), on: false, def: t('home.levels.approve') },
  ];
  const steps: { title: string; body: string; code: ReactNode }[] = [
    { title: t('home.steps.1.title'), body: t('home.steps.1.body'), code: 'plugins/CraftMCP.jar' },
    { title: t('home.steps.2.title'), body: t('home.steps.2.body'), code: '/craftmcp pair' },
    { title: t('home.steps.3.title'), body: t('home.steps.3.body'), code: mcpUrl },
  ];
  const safety = ['scope', 'secrets', 'audit', 'revoke'] as const;

  return (
    <>
      <section className={cx(wrap, 'pt-20 pb-16 sm:pt-24')}>
        <h1 className="max-w-[860px] text-[36px] leading-[1.2] font-semibold tracking-[-0.025em] sm:text-[48px]">
          <Lines text={t('home.title')} />
        </h1>
        <p className="mt-6 max-w-[640px] text-[16px] leading-relaxed text-muted">{t('home.lead')}</p>
        <div className="mt-8 flex flex-wrap items-center gap-3">
          <Link to="/docs" className={buttonClass('primary', 'lg')}>{t('home.start')} <ArrowRight className="size-4" /></Link>
          <Link to="/docs" className={buttonClass('secondary', 'lg')}>{t('home.readDocs')}</Link>
          <span className="ml-1 text-[13px] text-muted">{t('home.free')}</span>
        </div>
      </section>

      <section className={cx(wrap, 'pb-24')}>
        <ConsolePreview />
      </section>

      <section className="border-t border-line bg-subtle">
        <div className={cx(wrap, 'py-20')}>
          <Heading title={t('home.how.title')} lead={t('home.how.lead')} />
          <div className="mt-10"><Diagram /></div>
          <p className="mt-4 text-[13px] text-muted">{t('home.how.clients')}</p>
          <ol className="mt-12 grid gap-px overflow-hidden rounded-md border border-line bg-line md:grid-cols-3">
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
        <div className={cx(wrap, 'py-20')}>
          <Heading title={t('home.features.title')} />
          <dl className="mt-10 grid gap-x-10 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((f) => (
              <div key={f.title} className="border-t border-line py-5">
                <dt className="text-[14px] font-semibold">{f.title}</dt>
                <dd className="mt-1 text-[13px] text-muted">{f.body}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section className="border-t border-line">
        <div className={cx(wrap, 'grid gap-10 py-20 lg:grid-cols-[320px_1fr]')}>
          <Heading title={t('home.levels.title')} lead={t('home.levels.lead')} />
          <div className="min-w-0">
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
            <dl className="mt-10 grid gap-x-10 sm:grid-cols-2">
              {safety.map((k) => (
                <div key={k} className="border-t border-line py-4">
                  <dt className="text-[13px] font-semibold">{t(`home.s.${k}.title`)}</dt>
                  <dd className="mt-1 text-[13px] text-muted">{t(`home.s.${k}`)}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </section>

      <section className="border-t border-line">
        <div className={cx(wrap, 'grid gap-10 py-20 lg:grid-cols-[320px_1fr]')}>
          <Heading title={t('home.faq.title')} />
          <div className="divide-y divide-line border-y border-line">
            {([1, 2, 3, 4] as const).map((n) => (
              <details key={n} className="group">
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
        <div className={cx(wrap, 'flex flex-wrap items-center justify-between gap-6 py-14')}>
          <div>
            <p className="text-[18px] font-semibold tracking-[-0.01em]">{t('home.cta.title')}</p>
            <p className="mt-1 text-[13px] text-muted">{t('home.free')}</p>
          </div>
          <div className="flex gap-3">
            <Link to="/docs" className={buttonClass('primary', 'lg')}>{t('home.start')} <ArrowRight className="size-4" /></Link>
            <Link to="/login" className={buttonClass('secondary', 'lg')}>{t('nav.signIn')}</Link>
          </div>
        </div>
      </section>
    </>
  );
}
