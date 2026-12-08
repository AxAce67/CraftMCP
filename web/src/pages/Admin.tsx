import { useEffect, useState, type ReactNode } from 'react';
import { api, type AdminGroup, type AdminOverview } from '../api';
import { useI18n } from '../i18n';
import { PageTitle, useMe } from '../components/layout';
import { Card, cx, Select, Spinner, table } from '../components/ui';

const PERIODS = [7, 30, 90, 365];

/** One count per day as thin bars, with the day's number on hover. */
function DailyBars({ title, daily, unit }: { title: string; daily: { day: string; count: number }[]; unit: (n: number) => string }) {
  const { lang } = useI18n();
  const [hover, setHover] = useState<number | null>(null);
  const max = Math.max(1, ...daily.map((d) => d.count));
  const day = (iso: string) => new Date(`${iso}T00:00:00Z`).toLocaleDateString(lang, { month: 'short', day: 'numeric', timeZone: 'UTC' });
  const h = hover === null ? null : daily[hover];
  return (
    <div className="px-5 pt-4 pb-3">
      <div className="flex h-4 items-baseline justify-between text-xs text-muted">
        <span>{title}</span>
        {h && <span className="tabular-nums"><span className="text-fg">{day(h.day)}</span> · {unit(h.count)}</span>}
      </div>
      <div className="relative mt-4 h-32" onMouseLeave={() => setHover(null)}>
        <div className="absolute inset-x-0 top-0 border-t border-dashed border-line" aria-hidden />
        <span className="absolute top-0 right-0 -translate-y-full pb-0.5 text-[11px] text-muted tabular-nums">{max}</span>
        <div className="absolute inset-0 flex items-end gap-[2px] border-b border-line-strong">
          {daily.map((d, i) => (
            <div key={d.day} className="flex h-full flex-1 items-end" onMouseEnter={() => setHover(i)} title={`${day(d.day)}: ${d.count}`}>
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

function Tile({ label, value, sub }: { label: string; value: ReactNode; sub?: ReactNode }) {
  return (
    <Card className="px-5 py-4">
      <p className="text-xs text-muted">{label}</p>
      <p className="mt-1.5 text-[26px] leading-none font-semibold tabular-nums">{value}</p>
      {sub && <p className="mt-1.5 text-xs text-muted tabular-nums">{sub}</p>}
    </Card>
  );
}

function Heading({ title, lead }: { title: string; lead?: string }) {
  return (
    <div className="mt-12 mb-4">
      <h2 className="text-[17px] font-semibold tracking-[-0.01em]">{title}</h2>
      {lead && <p className="mt-1 text-[13px] text-muted">{lead}</p>}
    </div>
  );
}

/** A breakdown as labelled bars: the share of all, and how many of them are connected now. */
function Breakdown({ title, rows, total, connectedLabel }: { title: string; rows: AdminGroup[]; total: number; connectedLabel?: (n: number) => string }) {
  const { t } = useI18n();
  return (
    <Card className="px-5 py-4">
      <p className="text-xs text-muted">{title}</p>
      {rows.length === 0 ? <p className="mt-3 text-[13px] text-muted">{t('admin.none')}</p> : (
        <ul className="mt-3 space-y-2.5">
          {rows.map((r) => (
            <li key={r.key} className="text-[13px]">
              <div className="flex items-baseline justify-between gap-3">
                <span className="truncate font-mono text-[12.5px]">{r.key}</span>
                <span className="shrink-0 tabular-nums">
                  {r.count}
                  {connectedLabel && <span className="ml-1.5 text-xs text-muted">{connectedLabel(r.connected ?? 0)}</span>}
                </span>
              </div>
              <div className="mt-1 h-1.5 rounded-full bg-subtle">
                <div className="h-full rounded-full bg-accent" style={{ width: `${total ? (r.count / total) * 100 : 0}%` }} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

const pct = (part: number, all: number) => (all ? `${Math.round((part / all) * 1000) / 10}%` : '0%');

/** For the accounts in CRAFTMCP_ADMIN_EMAILS: accounts, servers, AI use and downloads, as counts only. */
export function AdminPage() {
  const { t } = useI18n();
  const { me } = useMe();
  const [days, setDays] = useState(30);
  const [data, setData] = useState<AdminOverview | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!me?.admin) return;
    setData(null);
    setFailed(false);
    api.adminOverview(days).then(setData, () => setFailed(true));
  }, [days, me?.admin]);

  if (me && !me.admin) return <p className="text-[13.5px] text-muted">{t('downloads.notAdmin')}</p>;
  const period = t('downloads.days', { days });

  return (
    <>
      <PageTitle
        title={t('admin.title')}
        description={t('admin.lead')}
        action={
          <Select value={days} onChange={(e) => setDays(Number(e.target.value))} aria-label={t('downloads.period')}>
            {PERIODS.map((d) => <option key={d} value={d}>{t('downloads.days', { days: d })}</option>)}
          </Select>
        }
      />
      {failed ? <p className="text-[13.5px] text-danger">{t('downloads.error')}</p> : !data ? <Spinner /> : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Tile label={t('admin.accounts')} value={data.accounts.total.toLocaleString()} sub={t('admin.newIn', { n: data.accounts.new, period })} />
            <Tile label={t('admin.servers')} value={data.servers.paired.toLocaleString()}
              sub={t('admin.serversSub', { connected: data.servers.connected, active: data.servers.active })} />
            <Tile label={t('admin.calls')} value={data.ai.calls.toLocaleString()}
              sub={t('admin.callsSub', { failed: pct(data.ai.failed, data.ai.calls), accounts: data.ai.accounts })} />
            <Tile label={t('downloads.title')} value={data.downloads.total.toLocaleString()} sub={period} />
          </div>

          <Heading title={t('admin.usage')} lead={t('admin.usageLead')} />
          <Card><DailyBars title={t('admin.signups')} daily={data.accounts.daily} unit={(n) => t('admin.nAccounts', { n })} /></Card>

          <Heading title={t('admin.serversTitle')} lead={t('admin.serversLead')} />
          <div className="grid gap-4 lg:grid-cols-3">
            <Breakdown title={t('admin.software')} rows={data.servers.software} total={data.servers.paired} connectedLabel={(n) => t('admin.nConnected', { n })} />
            <Breakdown title={t('admin.minecraft')} rows={data.servers.minecraft} total={data.servers.paired} connectedLabel={(n) => t('admin.nConnected', { n })} />
            <Breakdown title={t('admin.plugin')} rows={data.servers.plugin} total={data.servers.paired} connectedLabel={(n) => t('admin.nConnected', { n })} />
          </div>

          <Heading title={t('admin.ai')} lead={t('admin.aiLead')} />
          <Card><DailyBars title={t('admin.callsPerDay')} daily={data.ai.daily} unit={(n) => t('admin.nCalls', { n })} /></Card>
          <div className="mt-4 grid gap-4 lg:grid-cols-[2fr_1fr]">
            <Card>
              {data.ai.tools.length === 0 ? <p className="px-5 py-8 text-center text-[13.5px] text-muted">{t('admin.none')}</p> : (
                <div className={table.wrap}>
                  <table className={table.table}>
                    <thead>
                      <tr>
                        <th className={table.th}>{t('admin.tool')}</th>
                        <th className={cx(table.th, 'text-right')}>{t('admin.callsCol')}</th>
                        <th className={cx(table.th, 'text-right')}>{t('admin.failedCol')}</th>
                        <th className={cx(table.th, 'text-right')}>{t('admin.msCol')}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.ai.tools.map((r) => (
                        <tr key={r.key} className={table.row}>
                          <td className={cx(table.td, 'font-mono text-[12.5px]')}>{r.key}</td>
                          <td className={cx(table.td, 'text-right tabular-nums')}>{r.count}</td>
                          <td className={cx(table.td, 'text-right tabular-nums', r.failed / r.count >= 0.2 ? 'font-medium text-danger' : 'text-muted')}>
                            {r.failed ? `${r.failed} (${pct(r.failed, r.count)})` : '0'}
                          </td>
                          <td className={cx(table.td, 'text-right tabular-nums text-muted')}>{r.ms.toLocaleString()}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Card>
            <div className="space-y-4">
              <Breakdown title={t('admin.clients')} rows={data.ai.clients} total={data.ai.calls} />
              <Breakdown title={t('admin.apps')} rows={data.ai.apps} total={Math.max(1, ...data.ai.apps.map((a) => a.count))} />
            </div>
          </div>

          <Heading title={t('downloads.title')} lead={t('downloads.lead')} />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Tile label={t('admin.ownPeriod')} value={data.downloads.total.toLocaleString()} sub={period} />
            <Tile label={t('admin.ownAll')} value={data.downloads.allTime.toLocaleString()} />
            <Tile label="GitHub" value={data.downloads.github.total.toLocaleString()}
              sub={data.downloads.github.latest && t('admin.latest', { version: data.downloads.github.latest.version, n: data.downloads.github.latest.total })} />
            <Tile label="Modrinth" value={data.downloads.modrinth === null ? '–' : data.downloads.modrinth.toLocaleString()}
              sub={data.downloads.modrinth === null ? t('admin.modrinthUnknown') : undefined} />
          </div>
          <Card className="mt-4"><DailyBars title={t('downloads.perDay')} daily={data.downloads.daily} unit={(n) => t('downloads.n', { n })} /></Card>
          <Card className="mt-4">
            {data.downloads.files.length === 0 ? <p className="px-5 py-8 text-center text-[13.5px] text-muted">{t('downloads.none')}</p> : (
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
                    {data.downloads.files.map((f) => (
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
          <p className="mt-3 text-xs text-muted">{t('downloads.note')}</p>
        </>
      )}
    </>
  );
}
