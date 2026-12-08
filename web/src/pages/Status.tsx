import { useEffect, useState } from 'react';
import { ArrowUpRight, CircleAlert, CircleCheck, CircleHelp, CircleX, Wrench } from 'lucide-react';
import { api, type StatusDay, type StatusReport, type StatusState } from '../api';
import { useI18n } from '../i18n';
import { STATUS } from '../components/layout';
import { cx, Spinner } from '../components/ui';
import type { Key } from '../locales/en';

const ICON = { up: CircleCheck, degraded: CircleAlert, down: CircleX, maintenance: Wrench, unknown: CircleHelp } as const;
const TEXT = { up: 'text-ok', degraded: 'text-warn', down: 'text-danger', maintenance: 'text-accent', unknown: 'text-muted' } as const;
const FILL = { up: 'bg-ok', degraded: 'bg-warn', down: 'bg-danger', maintenance: 'bg-accent', unknown: 'bg-line-strong' } as const;

/** A day as one state: a few minutes down count as down, any trouble as degraded. */
function dayState(d: StatusDay): StatusState {
  if (d.up + d.degraded + d.down + d.maintenance === 0) return 'unknown';
  if (d.down >= 5) return 'down';
  if (d.down > 0 || d.degraded > 0) return 'degraded';
  if (d.maintenance > 0 && d.up === 0) return 'maintenance';
  return 'up';
}

function Bars({ days }: { days: StatusDay[] }) {
  const { t, lang } = useI18n();
  const [hover, setHover] = useState<number | null>(null);
  const date = (ts: number) => new Date(ts * 1000).toLocaleDateString(lang, { month: 'short', day: 'numeric', timeZone: 'UTC' });
  const h = hover === null ? null : days[hover];
  const label = (d: StatusDay) => {
    const s = dayState(d);
    if (s === 'unknown') return t('status.noData');
    const total = d.up + d.degraded + d.down + d.maintenance;
    const pct = Math.round(((d.up + d.maintenance) / total) * 10000) / 100;
    return d.down || d.degraded ? t('status.dayTrouble', { pct, down: d.down, degraded: d.degraded }) : t('status.dayOk', { pct });
  };
  return (
    <div onMouseLeave={() => setHover(null)}>
      <div className="flex h-8 items-stretch gap-[2px]" role="img" aria-label={t('status.barsLabel', { days: days.length })}>
        {days.map((d, i) => (
          <div key={d.ts} onMouseEnter={() => setHover(i)} title={`${date(d.ts)}: ${label(d)}`}
            className={cx('flex-1 rounded-[2px] transition-opacity', FILL[dayState(d)], hover !== null && hover !== i && 'opacity-50')} />
        ))}
      </div>
      <div className="mt-1.5 flex h-4 justify-between text-[11px] text-muted tabular-nums">
        {h ? <span className="w-full text-center"><span className="text-fg">{date(h.ts)}</span> · {label(h)}</span> : (
          <>
            <span>{t('status.daysAgo', { days: days.length })}</span>
            <span>{t('status.today')}</span>
          </>
        )}
      </div>
    </div>
  );
}

/** The site's own status page: what Kener sees from another server, every minute. */
export default function Status() {
  const { t, lang } = useI18n();
  const [report, setReport] = useState<StatusReport | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const load = () => api.status().then((r) => { setReport(r); setFailed(false); }, () => setFailed(true));
    load();
    const timer = setInterval(load, 60_000);
    return () => clearInterval(timer);
  }, []);

  const Overall = report ? ICON[report.overall] : null;
  return (
    <div className="mx-auto max-w-[880px] px-5 pt-16 pb-24 sm:px-8">
      <h1 className="text-[34px] leading-tight font-semibold tracking-[-0.03em]">{t('status.title')}</h1>
      <p className="mt-3 text-[15px] leading-relaxed text-muted">{t('status.lead')}</p>

      {failed && !report ? (
        <div className="mt-10 rounded-xl border border-line bg-subtle p-6 text-[14px]">
          {t('status.error')}{' '}
          <a href={STATUS} className="inline-flex items-center gap-1 font-medium underline underline-offset-2">status.aki.sh <ArrowUpRight className="size-3.5" /></a>
        </div>
      ) : !report || !Overall ? <div className="mt-10"><Spinner /></div> : (
        <>
          <div className={cx('mt-10 flex items-center gap-3 rounded-xl border px-5 py-4',
            report.overall === 'up' ? 'border-ok/30 bg-ok/[0.06]' : report.overall === 'down' ? 'border-danger/30 bg-danger/[0.06]'
              : report.overall === 'degraded' ? 'border-warn/30 bg-warn/[0.06]' : 'border-line bg-subtle')}>
            <Overall className={cx('size-5 shrink-0', TEXT[report.overall])} strokeWidth={2} />
            <p className="text-[15px] font-semibold">{t(`status.overall.${report.overall}` as Key)}</p>
            <p className="ml-auto text-xs text-muted tabular-nums">
              {t('status.checked', { time: new Date(report.checkedAt).toLocaleTimeString(lang, { hour: '2-digit', minute: '2-digit' }) })}
            </p>
          </div>

          <ul className="mt-6 divide-y divide-line rounded-xl border border-line">
            {report.components.map((c) => {
              const Icon = ICON[c.state];
              return (
                <li key={c.id} className="px-5 py-5">
                  <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                    <div className="min-w-0">
                      <p className="text-[14.5px] font-medium">{t(`status.c.${c.id}` as Key)}</p>
                      <p className="mt-0.5 text-[12.5px] text-muted">{t(`status.d.${c.id}` as Key)}</p>
                    </div>
                    <div className="flex items-center gap-3 text-[13px]">
                      {c.uptime !== null && <span className="text-muted tabular-nums">{t('status.uptime', { pct: c.uptime })}</span>}
                      <span className={cx('inline-flex items-center gap-1.5 font-medium', TEXT[c.state])}>
                        <Icon className="size-4" strokeWidth={2} />{t(`status.state.${c.state}` as Key)}
                      </span>
                    </div>
                  </div>
                  {c.days.length > 0 ? <Bars days={c.days} /> : <p className="text-[12.5px] text-muted">{t('status.noData')}</p>}
                </li>
              );
            })}
          </ul>

          <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-xs text-muted">
            {(['up', 'degraded', 'down', 'unknown'] as const).map((s) => (
              <span key={s} className="inline-flex items-center gap-1.5">
                <span className={cx('size-2.5 rounded-[2px]', FILL[s])} />{t(`status.legend.${s}` as Key)}
              </span>
            ))}
          </div>
          <p className="mt-6 text-[13px] leading-relaxed text-muted">
            {t('status.note')}{' '}
            <a href={STATUS} className="inline-flex items-center gap-0.5 text-fg underline underline-offset-2">status.aki.sh<ArrowUpRight className="size-3" /></a>
          </p>
        </>
      )}
    </div>
  );
}
