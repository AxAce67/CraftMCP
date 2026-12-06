import { useEffect, useState, type ReactNode } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';
import { ChevronRight, Search, Server as ServerIcon } from 'lucide-react';
import { api, ApiError, type Activity, type App, type Server } from '../api';
import { useI18n, useRelativeTime } from '../i18n';
import { PageTitle, useMe } from '../components/layout';
import {
  AppIcon, Badge, Button, Card, CodeBlock, CopyField, cx, Dialog, ErrorText, Input, LevelBadge, Mark, Rich, Select, Spinner, Status, table,
} from '../components/ui';
import type { BrandName } from '../components/brands';

/** A server's square icon, with a dot for whether it is connected. */
function ServerBadge({ online, size = 32 }: { online: boolean; size?: number }) {
  return (
    <span style={{ width: size, height: size }} className="relative inline-flex shrink-0 items-center justify-center rounded-md border border-line bg-subtle text-muted">
      <ServerIcon className="size-[45%]" />
      <span className={cx('absolute -right-0.5 -bottom-0.5 size-2.5 rounded-full border-2 border-card', online ? 'bg-ok' : 'bg-line-strong')} />
    </span>
  );
}

function useLoad<T>(load: () => Promise<T>, deps: unknown[] = []): [T | undefined, () => void, unknown] {
  const [data, setData] = useState<T>();
  const [error, setError] = useState<unknown>();
  const run = () => {
    load().then(setData, setError);
  };
  useEffect(run, deps);
  return [data, run, error];
}

function Empty({ children }: { children: ReactNode }) {
  return <div className="px-5 py-12 text-center text-[13px] text-muted">{children}</div>;
}

function duration(ms: number) {
  return ms < 1000 ? `${ms} ms` : `${(ms / 1000).toFixed(1)} s`;
}

function ActivityTable({ rows, showServer = true }: { rows: Activity[]; showServer?: boolean }) {
  const { t, lang } = useI18n();
  const ago = useRelativeTime();
  return (
    <div className={table.wrap}>
      <table className={table.table}>
        <thead>
          <tr>
            <th className={table.th}>{t('activity.time')}</th>
            {showServer && <th className={table.th}>{t('activity.server')}</th>}
            <th className={table.th}>{t('activity.tool')}</th>
            <th className={table.th}>{t('activity.client')}</th>
            <th className={table.th}>{t('activity.result')}</th>
            <th className={cx(table.th, 'text-right')}>{t('activity.duration')}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id} className={cx(table.row, 'hover:bg-subtle')}>
              <td className={cx(table.td, 'whitespace-nowrap text-muted')} title={new Date(r.at).toLocaleString(lang)}>{ago(r.at)}</td>
              {showServer && <td className={cx(table.td, 'font-medium whitespace-nowrap')}>{r.server}</td>}
              <td className={table.td}><code className="font-mono text-[12.5px]">{r.tool}</code></td>
              <td className={cx(table.td, 'max-w-[240px]')}><span className="flex items-center gap-2"><AppIcon name={r.client} size={20} /><span className="truncate">{r.client}</span></span></td>
              <td className={cx(table.td, 'whitespace-nowrap')}>
                <span className={cx('inline-flex items-center gap-1.5', r.ok ? 'text-fg' : 'text-danger')}>
                  <span className={cx('size-1.5 rounded-full', r.ok ? 'bg-ok' : 'bg-danger')} />
                  {r.ok ? t('activity.ok') : t('activity.failed')}
                </span>
              </td>
              <td className={cx(table.td, 'text-right whitespace-nowrap text-muted tabular-nums')}>{duration(r.ms)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function AddServer() {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="primary" onClick={() => setOpen(true)}>{t('dash.addServer')}</Button>
      <Dialog open={open} onClose={() => setOpen(false)} title={t('dash.addServer')}>
        <p>{t('dash.addServer.body')}</p>
        <div className="mt-3 text-fg"><CodeBlock>/craftmcp pair</CodeBlock></div>
        <Link to="/docs" className="mt-3 inline-block text-accent hover:underline">{t('dash.howTo')}</Link>
      </Dialog>
    </>
  );
}

export function Overview() {
  const { t } = useI18n();
  const ago = useRelativeTime();
  const navigate = useNavigate();
  const { me } = useMe();
  const [servers] = useLoad(api.servers);
  const [apps] = useLoad(api.apps);
  const [recent] = useLoad(() => api.activity({ limit: 200 }));
  const [query, setQuery] = useState('');
  const dayAgo = Date.now() - 86_400_000;
  const stats: [string, number | undefined][] = [
    [t('dash.stat.servers'), servers?.length],
    [t('dash.stat.online'), servers?.filter((s) => s.online).length],
    [t('dash.stat.calls'), recent?.filter((a) => new Date(a.at).getTime() > dayAgo).length],
    [t('dash.stat.apps'), apps?.length],
  ];
  const marks: BrandName[] = ['claude', 'openai', 'gemini', 'cursor', 'vscode', 'copilot'];
  const shown = servers?.filter((s) => s.name.toLowerCase().includes(query.trim().toLowerCase()));

  return (
    <>
      <PageTitle title={t('dash.servers')} description={t('dash.serversLead')} action={<AddServer />} />

      <div className="mb-6 grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-line bg-line md:grid-cols-4">
        {stats.map(([label, value]) => (
          <div key={label} className="bg-card px-5 py-4">
            <p className="text-xs text-muted">{label}</p>
            <p className="mt-1 text-[24px] leading-none font-semibold tracking-[-0.02em] tabular-nums">{value ?? <span className="text-line-strong">—</span>}</p>
          </div>
        ))}
      </div>

      <div className="relative mb-8 overflow-hidden rounded-lg border border-line bg-subtle">
        <div aria-hidden className="bg-dots absolute inset-0 [mask-image:linear-gradient(90deg,transparent_40%,#000)]" />
        <div className="relative flex flex-wrap items-center gap-x-6 gap-y-3 px-5 py-4">
          <div className="min-w-[200px]">
            <p className="text-[13px] font-medium">{t('dash.mcpUrl')}</p>
            <p className="mt-0.5 text-xs text-muted">{t('dash.mcpUrlHint')} <Link to="/docs#connect" className="text-accent hover:underline">{t('dash.howTo')}</Link></p>
            <div className="mt-2.5 flex gap-2.5 text-fg/50">{marks.map((m) => <Mark key={m} name={m} className="size-4" />)}</div>
          </div>
          <CopyField value={me.mcpUrl} className="min-w-0 flex-1 basis-[320px]" />
        </div>
      </div>

      {servers && servers.length > 0 && (
        <div className="relative mb-3 max-w-xs">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted" />
          <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t('dash.search')} className="h-8 pl-8 text-[13px]" />
        </div>
      )}

      <Card>
        {!shown ? <div className="px-5"><Spinner /></div> : servers!.length === 0 ? (
          <div className="px-5 py-12">
            <div className="text-center">
              <span className="mx-auto flex size-11 items-center justify-center rounded-lg border border-line bg-subtle text-muted"><ServerIcon className="size-5" /></span>
              <p className="mt-4 text-[15px] font-semibold">{t('dash.noServers.title')}</p>
              <p className="mt-1 text-[13px] text-muted"><Rich text={t('dash.noServers.body')} /></p>
            </div>
            <ol className="mx-auto mt-8 grid max-w-3xl gap-3 md:grid-cols-3">
              {([1, 2, 3] as const).map((n) => (
                <li key={n} className="rounded-lg border border-line bg-subtle p-4">
                  <p className="text-[13px] font-semibold"><span className="mr-1.5 text-muted">{n}.</span>{t(`home.steps.${n}.title`)}</p>
                  <code className="mt-3 block truncate rounded border border-line bg-card px-2 py-1.5 font-mono text-xs">{n === 1 ? 'plugins/CraftMCP.jar' : n === 2 ? '/craftmcp pair' : me.mcpUrl}</code>
                </li>
              ))}
            </ol>
          </div>
        ) : (
          <div className={table.wrap}>
            <table className={table.table}>
              <thead>
                <tr>
                  <th className={table.th}>{t('server.name')}</th>
                  <th className={table.th}>{t('server.status')}</th>
                  <th className={table.th}>{t('server.allowedShort')}</th>
                  <th className={cx(table.th, 'hidden md:table-cell')}>{t('server.plugin')}</th>
                  <th className={cx(table.th, 'hidden md:table-cell')}>{t('server.lastSeen')}</th>
                  <th className={table.th} />
                </tr>
              </thead>
              <tbody>
                {shown.map((s: Server) => (
                  <tr key={s.id} onClick={() => navigate(`/dashboard/servers/${s.id}`)} className={cx(table.row, 'cursor-pointer hover:bg-subtle')}>
                    <td className={table.td}>
                      <span className="flex items-center gap-3">
                        <ServerBadge online={s.online} />
                        <span className="min-w-0">
                          <Link to={`/dashboard/servers/${s.id}`} className="font-medium hover:underline">{s.name}</Link>
                          <p className="text-xs text-muted">{s.version || s.platform}</p>
                        </span>
                      </span>
                    </td>
                    <td className={table.td}><Status online={s.online} label={s.online ? t('server.online') : t('server.offline')} /></td>
                    <td className={table.td}>
                      {s.online ? <span className="flex flex-wrap gap-1">{s.allowed.map((l) => <LevelBadge key={l} level={l} />)}</span> : <span className="text-muted">—</span>}
                    </td>
                    <td className={cx(table.td, 'hidden text-muted md:table-cell')}>{s.plugin ?? '—'}</td>
                    <td className={cx(table.td, 'hidden whitespace-nowrap text-muted md:table-cell')}>{s.online ? '—' : ago(s.lastSeen)}</td>
                    <td className={cx(table.td, 'w-8 text-muted')}><ChevronRight className="size-4" /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </>
  );
}

function Section({ title, description, action, children }: { title: string; description?: ReactNode; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="mt-10">
      <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-[15px] font-semibold">{title}</h2>
          {description && <p className="mt-0.5 text-[13px] text-muted">{description}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

export function ServerPage() {
  const { t, lang } = useI18n();
  const ago = useRelativeTime();
  const navigate = useNavigate();
  const { id = '' } = useParams();
  const [server, reload, loadError] = useLoad(() => api.server(id), [id]);
  const [activity] = useLoad(() => (server ? api.activity({ server: server.name, limit: 10 }) : Promise.resolve([])), [server?.name]);
  const [renaming, setRenaming] = useState(false);
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [removing, setRemoving] = useState(false);

  if (loadError) return <ErrorText>{loadError instanceof ApiError && loadError.status === 404 ? t('common.notFound') : t('common.error')}</ErrorText>;
  if (!server) return <Spinner />;

  const save = () => {
    setBusy(true);
    setError('');
    api.renameServer(server.id, name.trim()).then(() => {
      setRenaming(false);
      setBusy(false);
      reload();
    }, (e) => {
      setBusy(false);
      setError(e instanceof ApiError && e.status === 409 ? t('server.nameTaken') : e instanceof ApiError && e.status === 400 ? t('server.renameHint') : t('common.error'));
    });
  };
  const remove = () => {
    setBusy(true);
    api.removeServer(server.id).then(() => navigate('/dashboard'), () => setBusy(false));
  };

  const facts: [string, ReactNode][] = [
    [t('server.status'), <Status online={server.online} label={server.online ? t('server.online') : t('server.offline')} />],
    [t('server.version'), server.version || '—'],
    [t('server.plugin'), server.plugin ? `CraftMCP ${server.plugin}` : '—'],
    [t('server.paired'), new Date(server.createdAt).toLocaleDateString(lang)],
    [t('server.lastSeen'), server.online ? '—' : ago(server.lastSeen)],
    [t('server.id'), <code className="font-mono text-xs">{server.id}</code>],
  ];

  return (
    <>
      <nav className="mb-3 flex items-center gap-1.5 text-[13px] text-muted">
        <Link to="/dashboard" className="hover:text-fg">{t('dash.servers')}</Link>
        <ChevronRight className="size-3.5" />
        <span className="text-fg">{server.name}</span>
      </nav>

      {renaming ? (
        <form onSubmit={(e) => { e.preventDefault(); save(); }} className="mb-6">
          <div className="flex flex-wrap items-center gap-2">
            <Input autoFocus value={name} onChange={(e) => setName(e.target.value)} maxLength={32} className="w-72 font-medium" />
            <Button type="submit" variant="primary" busy={busy}>{t('server.save')}</Button>
            <Button type="button" onClick={() => { setRenaming(false); setError(''); }}>{t('server.cancel')}</Button>
          </div>
          <p className="mt-2 text-xs text-muted">{t('server.renameHint')}</p>
        </form>
      ) : (
        <PageTitle
          title={<span className="flex items-center gap-3"><ServerBadge online={server.online} size={36} />{server.name}</span>}
          action={<Button onClick={() => { setName(server.name); setRenaming(true); }}>{t('server.rename')}</Button>}
        />
      )}
      {error && <div className="mb-6"><ErrorText>{error}</ErrorText></div>}

      <Card>
        <dl className="grid sm:grid-cols-2 lg:grid-cols-3">
          {facts.map(([k, v]) => (
            <div key={k} className="border-b border-line px-5 py-3.5 sm:[&:nth-last-child(-n+2)]:border-b-0 lg:[&:nth-last-child(-n+3)]:border-b-0">
              <dt className="text-xs text-muted">{k}</dt>
              <dd className="mt-1 truncate text-[13px]">{v}</dd>
            </div>
          ))}
        </dl>
      </Card>

      <Section
        title={t('server.tools')}
        description={server.online
          ? <span className="inline-flex flex-wrap items-center gap-1.5">{t('server.allowed')}: {server.allowed.map((l) => <LevelBadge key={l} level={l} />)}</span>
          : t('server.allowedOffline')}
      >
        <Card>
          {server.toolList.length === 0 ? <Empty>{t('server.toolsOffline')}</Empty> : (
            <div className={table.wrap}>
              <table className={table.table}>
                <thead>
                  <tr>
                    <th className={table.th}>{t('activity.tool')}</th>
                    <th className={cx(table.th, 'hidden md:table-cell')}>{t('server.description')}</th>
                    <th className={table.th}>{t('home.levels.level')}</th>
                    <th className={table.th}>{t('server.allowedShort')}</th>
                  </tr>
                </thead>
                <tbody>
                  {server.toolList.map((tool) => {
                    const allowed = server.allowed.includes(tool.level);
                    return (
                      <tr key={tool.name} className={table.row}>
                        <td className={cx(table.td, 'whitespace-nowrap')}><code className="font-mono text-[12.5px] font-medium">{tool.name}</code></td>
                        <td className={cx(table.td, 'hidden max-w-[420px] text-muted md:table-cell')}><span className="line-clamp-1">{tool.description}</span></td>
                        <td className={table.td}><LevelBadge level={tool.level} /></td>
                        <td className={cx(table.td, 'whitespace-nowrap', allowed ? 'text-fg' : 'text-muted')}>{allowed ? t('server.toolAllowed') : t('server.toolBlocked')}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </Section>

      <Section
        title={t('dash.recent')}
        action={<Link to={`/dashboard/activity?server=${encodeURIComponent(server.name)}`} className="text-[13px] text-accent hover:underline">{t('dash.viewAll')}</Link>}
      >
        <Card>
          {!activity ? <div className="px-5"><Spinner /></div>
            : activity.length === 0 ? <Empty>{t('dash.noActivity')}</Empty>
            : <ActivityTable rows={activity} showServer={false} />}
        </Card>
      </Section>

      <Section title={t('server.danger')}>
        <Card className="flex flex-wrap items-center justify-between gap-4 px-5 py-4">
          <p className="max-w-xl text-[13px] text-muted">{t('server.removeBody')}</p>
          <Button variant="danger-outline" onClick={() => setRemoving(true)}>{t('server.remove')}</Button>
        </Card>
      </Section>

      <Dialog
        open={removing} onClose={() => setRemoving(false)} onConfirm={remove} busy={busy}
        title={t('server.removeConfirm', { name: server.name })} confirmLabel={t('server.remove')}
      >
        {t('server.removeBody')}
      </Dialog>
    </>
  );
}

export function ActivityPage() {
  const { t } = useI18n();
  const [params, setParams] = useSearchParams();
  const server = params.get('server') ?? '';
  const [servers] = useLoad(api.servers);
  const [rows, setRows] = useState<Activity[] | null>(null);
  const [more, setMore] = useState(false);
  const [busy, setBusy] = useState(false);
  const PAGE = 50;

  useEffect(() => {
    setRows(null);
    api.activity({ server: server || undefined, limit: PAGE }).then((r) => {
      setRows(r);
      setMore(r.length === PAGE);
    }, () => setRows([]));
  }, [server]);

  const loadMore = () => {
    if (!rows?.length) return;
    setBusy(true);
    api.activity({ server: server || undefined, limit: PAGE, before: rows[rows.length - 1].id }).then((r) => {
      setRows([...rows, ...r]);
      setMore(r.length === PAGE);
      setBusy(false);
    }, () => setBusy(false));
  };

  return (
    <>
      <PageTitle
        title={t('activity.title')}
        description={t('activity.lead')}
        action={
          <Select value={server} onChange={(e) => setParams(e.target.value ? { server: e.target.value } : {})}>
            <option value="">{t('activity.allServers')}</option>
            {servers?.map((s) => <option key={s.id} value={s.name}>{s.name}</option>)}
          </Select>
        }
      />
      <Card>
        {!rows ? <div className="px-5"><Spinner /></div>
          : rows.length === 0 ? <Empty>{t('dash.noActivity')}</Empty>
          : <ActivityTable rows={rows} showServer={!server} />}
      </Card>
      {more && <div className="mt-4 text-center"><Button onClick={loadMore} busy={busy}>{t('activity.more')}</Button></div>}
    </>
  );
}

export function Apps() {
  const { t, lang } = useI18n();
  const ago = useRelativeTime();
  const [apps, reload] = useLoad(api.apps);
  const [revoking, setRevoking] = useState<App | null>(null);
  const [busy, setBusy] = useState(false);

  const revoke = () => {
    if (!revoking) return;
    setBusy(true);
    api.revokeApp(revoking.id).then(() => {
      setBusy(false);
      setRevoking(null);
      reload();
    }, () => setBusy(false));
  };

  return (
    <>
      <PageTitle title={t('apps.title')} description={t('apps.lead')} />
      <Card>
        {!apps ? <div className="px-5"><Spinner /></div>
          : apps.length === 0 ? <Empty>{t('apps.none')}</Empty>
          : (
            <div className={table.wrap}>
              <table className={table.table}>
                <thead>
                  <tr>
                    <th className={table.th}>{t('apps.app')}</th>
                    <th className={table.th}>{t('apps.connected')}</th>
                    <th className={table.th}>{t('apps.lastUsed')}</th>
                    <th className={table.th} />
                  </tr>
                </thead>
                <tbody>
                  {apps.map((a) => (
                    <tr key={a.id} className={table.row}>
                      <td className={table.td}>
                        <span className="flex items-center gap-2.5">
                          <AppIcon name={a.name} icon={a.icon} size={28} />
                          <span className="font-medium">{a.name}</span>
                        </span>
                      </td>
                      <td className={cx(table.td, 'whitespace-nowrap text-muted')}>{new Date(a.createdAt).toLocaleDateString(lang)}</td>
                      <td className={cx(table.td, 'whitespace-nowrap text-muted')}>{a.lastUsed ? ago(a.lastUsed) : t('apps.never')}</td>
                      <td className={cx(table.td, 'text-right')}><Button size="sm" variant="danger-outline" onClick={() => setRevoking(a)}>{t('apps.revoke')}</Button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
      </Card>
      <Dialog
        open={!!revoking} onClose={() => setRevoking(null)} onConfirm={revoke} busy={busy}
        title={`${t('apps.revokeConfirm')}: ${revoking?.name ?? ''}`} confirmLabel={t('apps.revoke')}
      >
        {t('apps.lead')}
      </Dialog>
    </>
  );
}

/** A settings block: what it is on the left, the controls on the right. */
function SettingsBlock({ title, description, children, danger }: { title: string; description?: string; children: ReactNode; danger?: boolean }) {
  return (
    <section className="grid gap-4 border-t border-line py-8 first:border-t-0 first:pt-0 md:grid-cols-[240px_1fr] md:gap-10">
      <div>
        <h2 className={cx('text-[14px] font-semibold', danger && 'text-danger')}>{title}</h2>
        {description && <p className="mt-1 text-[13px] text-muted">{description}</p>}
      </div>
      <Card className={cx('self-start', danger && 'border-danger/30')}>{children}</Card>
    </section>
  );
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex min-h-12 flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-2.5 text-[13px] last:border-b-0">
      <span className="text-muted">{label}</span>
      <span className="flex items-center gap-3">{children}</span>
    </div>
  );
}

export function SettingsPage() {
  const { t, lang, setLang } = useI18n();
  const { me, reload } = useMe();
  const navigate = useNavigate();
  const [deleting, setDeleting] = useState(false);
  const [typed, setTyped] = useState('');
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState('');
  const hasDiscord = me.providers.includes('discord');

  const connectDiscord = () => {
    setBusy('discord');
    api.auth.linkDiscord('/dashboard/settings').then((r) => window.location.assign(r.url), () => {
      setBusy(null);
      setError(t('common.error'));
    });
  };
  const disconnectDiscord = () => {
    setBusy('discord');
    api.auth.unlink('discord').then(() => {
      setBusy(null);
      reload();
    }, () => {
      setBusy(null);
      setError(t('common.error'));
    });
  };
  const deleteAccount = () => {
    setBusy('delete');
    api.auth.deleteUser().then(() => navigate('/'), (e) => {
      setBusy(null);
      setError(e instanceof ApiError && /fresh|session/i.test(e.message) ? t('settings.deleteFresh') : t('common.error'));
      setDeleting(false);
    });
  };
  const confirmed = typed.trim().toLowerCase() === me.email.toLowerCase();

  return (
    <>
      <PageTitle title={t('settings.title')} />
      {error && <div className="mb-6"><ErrorText>{error}</ErrorText></div>}
      <SettingsBlock title={t('settings.account')} description={t('settings.accountLead')}>
        <Row label={t('settings.email')}>{me.email}</Row>
        <Row label={t('settings.since')}>{new Date(me.createdAt).toLocaleDateString(lang)}</Row>
        <Row label={t('settings.language')}>
          <Select value={lang} onChange={(e) => setLang(e.target.value as 'en' | 'ja')}>
            <option value="ja">日本語</option>
            <option value="en">English</option>
          </Select>
        </Row>
      </SettingsBlock>

      <SettingsBlock title={t('settings.methods')} description={t('settings.methodsLead')}>
        <Row label={t('settings.emailCode')}><Badge>{t('settings.connected')}</Badge></Row>
        {me.discordAvailable && (
          <Row label="Discord">
            {hasDiscord ? (
              <>
                <Badge>{t('settings.connected')}</Badge>
                <Button size="sm" onClick={disconnectDiscord} busy={busy === 'discord'}>{t('settings.disconnect')}</Button>
              </>
            ) : <Button size="sm" onClick={connectDiscord} busy={busy === 'discord'}>{t('settings.connect')}</Button>}
          </Row>
        )}
      </SettingsBlock>

      <SettingsBlock title={t('settings.delete')} description={t('settings.dangerLead')} danger>
        <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-4">
          <p className="max-w-lg text-[13px] text-muted">{t('settings.deleteBody')}</p>
          <Button variant="danger-outline" onClick={() => { setTyped(''); setDeleting(true); }}>{t('settings.delete')}</Button>
        </div>
      </SettingsBlock>

      <Dialog
        open={deleting} onClose={() => setDeleting(false)} busy={busy === 'delete'}
        onConfirm={() => { if (confirmed) deleteAccount(); }}
        title={t('settings.delete')} confirmLabel={t('settings.deleteConfirm')}
      >
        <p>{t('settings.deleteBody')}</p>
        <label className="mt-4 block text-[13px] font-medium text-fg">
          {t('settings.deleteType')}
          <Input value={typed} onChange={(e) => setTyped(e.target.value)} placeholder={me.email} className="mt-1.5" />
        </label>
      </Dialog>
    </>
  );
}
