import { useEffect, useState } from 'react';
import { api, type DownloadStats } from '../api';
import { useI18n } from '../i18n';
import { PageTitle, useMe } from '../components/layout';
import { Card, cx, Select, Spinner, table } from '../components/ui';

const PERIODS = [7, 30, 90, 365];

/** Downloads per day as thin bars, with the count of a day on hover. */
function DailyBars({ daily }: { daily: DownloadStats['daily'] }) {
  const { t, lang } = useI18n();
  const [hover, setHover] = useState<number | null>(null);
  const max = Math.max(1, ...daily.map((d) => d.count));
  const day = (iso: string) => new Date(`${iso}T00:00:00Z`).toLocaleDateString(lang, { month: 'short', day: 'numeric', timeZone: 'UTC' });
  const h = hover === null ? null : daily[hover];
  return (
    <div className="px-5 pt-4 pb-3">
      <div className="flex h-4 items-baseline justify-between text-xs text-muted">
        <span>{t('downloads.perDay')}</span>
        {h && <span className="tabular-nums"><span className="text-fg">{day(h.day)}</span> · {t('downloads.n', { n: h.count })}</span>}
      </div>
      <div className="relative mt-3 h-40" onMouseLeave={() => setHover(null)}>
        <div className="absolute inset-x-0 top-0 border-t border-dashed border-line" aria-hidden />
        <span className="absolute top-0 right-0 -translate-y-full pb-0.5 text-[11px] text-muted tabular-nums">{max}</span>
        <div className="absolute inset-0 flex items-end gap-[2px] border-b border-line-strong">
          {daily.map((d, i) => (
            <div key={d.day} className="flex h-full flex-1 items-end" onMouseEnter={() => setHover(i)}
              title={`${day(d.day)}: ${d.count}`}>
              <div className={cx('w-full rounded-t-[4px] bg-accent transition-opacity', hover !== null && hover !== i && 'opacity-40')}
                style={{ height: d.count ? `max(2px, ${(d.count / max) * 100}%)` : 0 }} />
            </div>
          ))}
        </div>
      </div>
      <div className="mt-1.5 flex justify-between text-[11px] text-muted tabular-nums">
        <span>{daily.length ? day(daily[0].day) : ''}</span>
        <span>{daily.length ? day(daily[daily.length - 1].day) : ''}</span>
      </div>
    </div>
  );
}

/** For the accounts in CRAFTMCP_ADMIN_EMAILS: how often each jar was downloaded through this site. */
export function DownloadsPage() {
  const { t } = useI18n();
  const { me } = useMe();
  const [days, setDays] = useState(30);
  const [stats, setStats] = useState<DownloadStats | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!me?.admin) return;
    setStats(null);
    api.downloads(days).then(setStats, () => setFailed(true));
  }, [days, me?.admin]);

  if (me && !me.admin) return <p className="text-[13.5px] text-muted">{t('downloads.notAdmin')}</p>;

  return (
    <>
      <PageTitle
        title={t('downloads.title')}
        description={t('downloads.lead')}
        action={
          <Select value={days} onChange={(e) => setDays(Number(e.target.value))} aria-label={t('downloads.period')}>
            {PERIODS.map((d) => <option key={d} value={d}>{t('downloads.days', { days: d })}</option>)}
          </Select>
        }
      />
      {failed ? <p className="text-[13.5px] text-danger">{t('downloads.error')}</p> : !stats ? <Spinner /> : (
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Card className="px-5 py-4">
              <p className="text-xs text-muted">{t('downloads.days', { days: stats.days })}</p>
              <p className="mt-1 text-[28px] leading-none font-semibold tabular-nums">{stats.total.toLocaleString()}</p>
            </Card>
            <Card className="px-5 py-4">
              <p className="text-xs text-muted">{t('downloads.allTime')}</p>
              <p className="mt-1 text-[28px] leading-none font-semibold tabular-nums">{stats.allTime.toLocaleString()}</p>
            </Card>
          </div>
          <Card><DailyBars daily={stats.daily} /></Card>
          <Card>
            {stats.files.length === 0 ? <p className="px-5 py-8 text-center text-[13.5px] text-muted">{t('downloads.none')}</p> : (
              <div className={table.wrap}>
                <table className={table.table}>
                  <thead>
                    <tr>
                      <th className={table.th}>{t('downloads.file')}</th>
                      <th className={cx(table.th, 'text-right')}>{t('downloads.page')}</th>
                      <th className={cx(table.th, 'text-right')}>{t('downloads.link')}</th>
                      <th className={cx(table.th, 'text-right')}>{t('downloads.total')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {stats.files.map((f) => (
                      <tr key={f.file} className={table.row}>
                        <td className={cx(table.td, 'font-mono text-[12.5px]')}>{f.file}</td>
                        <td className={cx(table.td, 'text-right tabular-nums text-muted')}>{f.page}</td>
                        <td className={cx(table.td, 'text-right tabular-nums text-muted')}>{f.link}</td>
                        <td className={cx(table.td, 'text-right font-medium tabular-nums')}>{f.count}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
          <p className="text-xs text-muted">{t('downloads.note')}</p>
        </div>
      )}
    </>
  );
}
