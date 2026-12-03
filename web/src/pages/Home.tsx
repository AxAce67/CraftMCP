import { Link } from 'react-router';
import { ArchiveRestore, ArrowRight, FileCog, Gauge, Layers, ScrollText, ShieldCheck, Terminal } from 'lucide-react';
import { useI18n } from '../i18n';
import { GITHUB } from '../components/layout';
import { buttonClass, GithubIcon, Logo } from '../components/ui';

function Demo() {
  const { t } = useI18n();
  const calls = [
    { tool: 'server_status', detail: 'TPS 14.2 · MSPT 70.4' },
    { tool: 'read_logs', detail: 'errors · 2 found' },
    { tool: 'read_file', detail: 'plugins/ClearLag/config.yml' },
  ];
  return (
    <div className="relative">
      <div aria-hidden className="absolute -inset-6 -z-10 rounded-[28px] bg-[radial-gradient(60%_60%_at_70%_30%,var(--accent-soft),transparent)]" />
      <div className="overflow-hidden rounded-2xl border border-line bg-card shadow-[0_24px_60px_-30px_rgba(0,0,0,0.35)]">
        <div className="flex items-center justify-between border-b border-line px-4 py-2.5">
          <div className="flex gap-1.5">
            <span className="size-2.5 rounded-full bg-line-strong" />
            <span className="size-2.5 rounded-full bg-line-strong" />
            <span className="size-2.5 rounded-full bg-line-strong" />
          </div>
          <span className="text-[11px] tracking-wide text-muted uppercase">{t('home.demo.label')}</span>
        </div>
        <div className="space-y-4 p-5 text-sm">
          <div className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-md bg-subtle px-4 py-2.5">{t('home.demo.user')}</div>
          <div className="space-y-1.5">
            {calls.map((c) => (
              <div key={c.tool} className="flex items-center gap-2 font-mono text-[12px] text-muted">
                <span className="inline-flex size-4 items-center justify-center rounded bg-accent-soft"><Logo size={11} /></span>
                <span className="text-fg">{c.tool}</span>
                <span className="truncate">{c.detail}</span>
              </div>
            ))}
          </div>
          <p className="leading-relaxed">{t('home.demo.ai')}</p>
        </div>
      </div>
    </div>
  );
}

export default function Home() {
  const { t } = useI18n();
  const features = [
    { icon: Gauge, title: t('home.f.status.title'), body: t('home.f.status.body') },
    { icon: ScrollText, title: t('home.f.logs.title'), body: t('home.f.logs.body') },
    { icon: FileCog, title: t('home.f.files.title'), body: t('home.f.files.body') },
    { icon: ArchiveRestore, title: t('home.f.backup.title'), body: t('home.f.backup.body') },
    { icon: Terminal, title: t('home.f.commands.title'), body: t('home.f.commands.body') },
    { icon: Layers, title: t('home.f.servers.title'), body: t('home.f.servers.body') },
  ];
  const safety = ['home.s.levels', 'home.s.approval', 'home.s.scope', 'home.s.secrets', 'home.s.audit', 'home.s.revoke'] as const;
  const faq = [1, 2, 3, 4] as const;

  return (
    <>
      <section className="mx-auto grid max-w-6xl items-center gap-14 px-4 pt-16 pb-20 sm:px-6 lg:grid-cols-[1.05fr_1fr] lg:pt-24">
        <div>
          <span className="inline-flex items-center gap-2 rounded-full border border-line bg-card px-3 py-1 text-xs text-muted">
            <span className="size-1.5 rounded-full bg-accent" /> {t('home.badge')}
          </span>
          <h1 className="mt-6 text-4xl leading-[1.15] font-semibold tracking-tight text-balance sm:text-5xl">{t('home.title')}</h1>
          <p className="mt-5 max-w-xl text-[17px] leading-relaxed text-muted">{t('home.lead')}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/docs" className={buttonClass('primary', 'lg')}>{t('home.start')} <ArrowRight className="size-4" /></Link>
            <a href={GITHUB} className={buttonClass('secondary', 'lg')}><GithubIcon /> GitHub</a>
          </div>
          <p className="mt-6 text-[13px] text-muted">Paper · Purpur 1.20.6 – 26.x</p>
        </div>
        <Demo />
      </section>

      <section id="how" className="border-y border-line bg-subtle">
        <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
          <h2 className="text-2xl font-semibold tracking-tight">{t('home.steps.title')}</h2>
          <ol className="mt-10 grid gap-6 md:grid-cols-3">
            {([1, 2, 3] as const).map((n) => (
              <li key={n} className="rounded-xl border border-line bg-card p-6">
                <span className="font-mono text-sm text-accent">0{n}</span>
                <h3 className="mt-3 font-semibold">{t(`home.steps.${n}.title`)}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">{t(`home.steps.${n}.body`)}</p>
                {n === 2 && <code className="mt-4 block rounded-md bg-code px-3 py-2 font-mono text-[13px]">/craftmcp pair</code>}
                {n === 3 && <code className="mt-4 block truncate rounded-md bg-code px-3 py-2 font-mono text-[13px]">{location.origin}/mcp</code>}
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
        <h2 className="text-2xl font-semibold tracking-tight">{t('home.features.title')}</h2>
        <p className="mt-3 max-w-2xl text-muted">{t('home.features.lead')}</p>
        <div className="mt-10 grid gap-px overflow-hidden rounded-xl border border-line bg-line sm:grid-cols-2 lg:grid-cols-3">
          {features.map(({ icon: Icon, title, body }) => (
            <div key={title} className="bg-card p-6">
              <Icon className="size-5 text-accent" />
              <h3 className="mt-4 font-medium">{title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-muted">{body}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="border-y border-line bg-subtle">
        <div className="mx-auto grid max-w-6xl gap-12 px-4 py-20 sm:px-6 lg:grid-cols-[1fr_1.4fr]">
          <div>
            <ShieldCheck className="size-6 text-accent" />
            <h2 className="mt-4 text-2xl font-semibold tracking-tight">{t('home.safety.title')}</h2>
            <p className="mt-3 text-muted">{t('home.safety.lead')}</p>
          </div>
          <ul className="grid gap-4 sm:grid-cols-2">
            {safety.map((k) => (
              <li key={k} className="flex gap-3 text-sm leading-relaxed">
                <span className="mt-2 size-1.5 shrink-0 rounded-full bg-accent" />
                <span>{t(k)}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
        <h2 className="text-center text-sm font-medium tracking-wide text-muted uppercase">{t('home.clients.title')}</h2>
        <div className="mt-6 flex flex-wrap justify-center gap-x-10 gap-y-4 text-lg font-medium text-muted">
          {['Claude', 'ChatGPT', 'Gemini', 'Cursor', 'VS Code', 'Claude Code'].map((c) => <span key={c}>{c}</span>)}
        </div>
      </section>

      <section className="mx-auto max-w-3xl px-4 pb-20 sm:px-6">
        <h2 className="text-2xl font-semibold tracking-tight">{t('home.faq.title')}</h2>
        <div className="mt-8 divide-y divide-line border-y border-line">
          {faq.map((n) => (
            <details key={n} className="group py-4">
              <summary className="flex cursor-pointer list-none items-center justify-between font-medium">
                {t(`home.faq.${n}.q`)}
                <span className="text-muted transition group-open:rotate-45">+</span>
              </summary>
              <p className="mt-3 text-sm leading-relaxed text-muted">{t(`home.faq.${n}.a`)}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-24 sm:px-6">
        <div className="flex flex-col items-start justify-between gap-6 rounded-2xl border border-line bg-card p-8 sm:flex-row sm:items-center sm:p-10">
          <div>
            <h2 className="text-xl font-semibold tracking-tight">{t('home.cta.title')}</h2>
            <p className="mt-1 text-muted">{t('home.cta.body')}</p>
          </div>
          <Link to="/docs" className={buttonClass('primary', 'lg')}>{t('home.start')} <ArrowRight className="size-4" /></Link>
        </div>
      </section>
    </>
  );
}
