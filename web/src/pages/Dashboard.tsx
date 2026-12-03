import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { ArrowLeft, ChevronRight, Pencil, Server as ServerIcon } from 'lucide-react';
import { api, ApiError, type Activity, type App, type Server } from '../api';
import { useI18n, useRelativeTime } from '../i18n';
import { PageTitle, useMe } from '../components/layout';
import {
  Avatar, Badge, Button, Card, CardHeader, Confirm, CopyField, cx, ErrorText, Input, LevelBadge, Spinner, StatusDot,
} from '../components/ui';

function useLoad<T>(load: () => Promise<T>, deps: unknown[] = []): [T | undefined, () => void, unknown] {
  const [data, setData] = useState<T>();
  const [error, setError] = useState<unknown>();
  const run = () => {
    load().then(setData, setError);
  };
  useEffect(run, deps);
  return [data, run, error];
}

function ActivityTable({ rows, showServer = true }: { rows: Activity[]; showServer?: boolean }) {
  const { t, lang } = useI18n();
  const ago = useRelativeTime();
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-line text-left text-xs text-muted">
            <th className="px-5 py-2.5 font-medium">{t('activity.time')}</th>
            {showServer && <th className="px-3 py-2.5 font-medium">{t('activity.server')}</th>}
            <th className="px-3 py-2.5 font-medium">{t('activity.tool')}</th>
            <th className="px-3 py-2.5 font-medium">{t('activity.client')}</th>
            <th className="px-5 py-2.5 text-right font-medium">{t('activity.result')}</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {rows.map((r) => (
            <tr key={r.id} className="hover:bg-subtle/60">
              <td className="px-5 py-2.5 whitespace-nowrap text-muted" title={new Date(r.at).toLocaleString(lang)}>{ago(r.at)}</td>
              {showServer && <td className="px-3 py-2.5 font-medium whitespace-nowrap">{r.server}</td>}
              <td className="px-3 py-2.5"><code className="font-mono text-[13px]">{r.tool}</code></td>
              <td className="max-w-[220px] truncate px-3 py-2.5 text-muted">{r.client}</td>
              <td className="px-5 py-2.5 text-right whitespace-nowrap">
                <span className="mr-2 text-xs text-muted tabular-nums">{r.ms < 1000 ? `${r.ms} ms` : `${(r.ms / 1000).toFixed(1)} s`}</span>
                <Badge tone={r.ok ? 'green' : 'red'}>{r.ok ? t('activity.ok') : t('activity.failed')}</Badge>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function ServerCard({ s }: { s: Server }) {
  const { t } = useI18n();
  const ago = useRelativeTime();
  return (
    <Link to={`/dashboard/servers/${s.id}`} className="group block rounded-xl border border-line bg-card p-5 transition hover:border-line-strong hover:shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-subtle text-muted"><ServerIcon className="size-4" /></span>
          <div className="min-w-0">
            <p className="truncate font-medium">{s.name}</p>
            <p className="truncate text-xs text-muted">{s.version || s.platform}</p>
          </div>
        </div>
        <ChevronRight className="size-4 shrink-0 text-muted transition group-hover:translate-x-0.5" />
      </div>
      <div className="mt-4 flex items-center justify-between text-xs">
        <span className="inline-flex items-center gap-2">
          <StatusDot online={s.online} />
          <span className={s.online ? 'text-fg' : 'text-muted'}>{s.online ? t('server.online') : t('server.offline')}</span>
        </span>
        {!s.online && <span className="text-muted">{t('server.lastSeen')} {ago(s.lastSeen)}</span>}
        {s.online && <span className="flex gap-1">{s.allowed.map((l) => <LevelBadge key={l} level={l} />)}</span>}
      </div>
    </Link>
  );
}

export function Overview() {
  const { t } = useI18n();
  const { me } = useMe();
  const [servers] = useLoad(api.servers);
  const [activity] = useLoad(() => api.activity({ limit: 8 }));

  return (
    <>
      <PageTitle title={t('dash.overview')} />
      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="space-y-6">
          <section>
            <h2 className="mb-3 text-sm font-medium text-muted">{t('dash.servers')}</h2>
            {!servers ? <Spinner /> : servers.length === 0 ? (
              <Card className="flex flex-col items-center px-6 py-12 text-center">
                <span className="flex size-11 items-center justify-center rounded-xl bg-accent-soft text-accent"><ServerIcon className="size-5" /></span>
                <p className="mt-4 font-medium">{t('dash.noServers.title')}</p>
                <p className="mt-1 max-w-sm text-sm text-muted">{t('dash.noServers.body')}</p>
                <code className="mt-5 rounded-md bg-code px-3 py-1.5 font-mono text-sm">/craftmcp pair</code>
                <Link to="/docs" className="mt-4 text-sm font-medium text-accent hover:underline">{t('dash.howTo')}</Link>
              </Card>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">{servers.map((s) => <ServerCard key={s.id} s={s} />)}</div>
            )}
          </section>
          <Card>
            <CardHeader title={t('dash.recent')} action={<Link to="/dashboard/activity" className="text-sm text-muted hover:text-fg">{t('dash.viewAll')}</Link>} />
            {!activity ? <div className="px-5"><Spinner /></div>
              : activity.length === 0 ? <p className="px-5 py-8 text-sm text-muted">{t('dash.noActivity')}</p>
              : <ActivityTable rows={activity} />}
          </Card>
        </div>
        <aside>
          <Card className="p-5">
            <h2 className="text-sm font-semibold">{t('dash.mcpUrl')}</h2>
            <p className="mt-1 mb-3 text-[13px] text-muted">{t('dash.mcpUrlHint')}</p>
            <CopyField value={me.mcpUrl} />
            <Link to="/docs" className="mt-3 inline-block text-[13px] font-medium text-accent hover:underline">{t('dash.howTo')}</Link>
          </Card>
        </aside>
      </div>
    </>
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

  const facts: [string, React.ReactNode][] = [
    [t('server.version'), server.version || '—'],
    [t('server.plugin'), server.plugin ? `CraftMCP ${server.plugin}` : '—'],
    [t('server.paired'), new Date(server.createdAt).toLocaleDateString(lang)],
    [t('server.lastSeen'), server.online ? t('server.online') : ago(server.lastSeen)],
  ];

  return (
    <>
      <Link to="/dashboard" className="mb-5 inline-flex items-center gap-1.5 text-sm text-muted hover:text-fg"><ArrowLeft className="size-4" /> {t('server.back')}</Link>
      <PageTitle
        title={
          renaming ? (
            <form onSubmit={(e) => { e.preventDefault(); save(); }} className="flex flex-wrap items-center gap-2">
              <Input autoFocus value={name} onChange={(e) => setName(e.target.value)} maxLength={32} className="h-10 w-64 text-lg font-semibold" />
              <Button type="submit" variant="primary" busy={busy}>{t('server.save')}</Button>
              <Button type="button" variant="ghost" onClick={() => { setRenaming(false); setError(''); }}>{t('server.cancel')}</Button>
            </form>
          ) : (
            <span className="inline-flex items-center gap-3">
              {server.name}
              <button onClick={() => { setName(server.name); setRenaming(true); }} title={t('server.rename')} className="rounded-md p-1 text-muted hover:bg-card hover:text-fg">
                <Pencil className="size-4" />
              </button>
            </span>
          )
        }
        description={
          <span className="inline-flex items-center gap-2">
            <StatusDot online={server.online} /> {server.online ? t('server.online') : t('server.offline')}
          </span>
        }
      />
      {renaming && <p className="-mt-5 mb-6 text-xs text-muted">{t('server.renameHint')}</p>}
      {error && <div className="mb-6"><ErrorText>{error}</ErrorText></div>}

      <div className="space-y-6">
        <Card className="grid grid-cols-2 divide-line sm:grid-cols-4 sm:divide-x">
          {facts.map(([k, v]) => (
            <div key={k} className="px-5 py-4">
              <p className="text-xs text-muted">{k}</p>
              <p className="mt-1 truncate text-sm font-medium" title={typeof v === 'string' ? v : undefined}>{v}</p>
            </div>
          ))}
        </Card>

        <Card>
          <CardHeader
            title={t('server.tools')}
            description={server.online ? <span className="inline-flex flex-wrap items-center gap-1.5">{t('server.allowed')}: {server.allowed.map((l) => <LevelBadge key={l} level={l} />)}</span> : t('server.allowedOffline')}
          />
          {server.toolList.length === 0 ? <p className="px-5 py-6 text-sm text-muted">{t('server.toolsOffline')}</p> : (
            <ul className="divide-y divide-line">
              {server.toolList.map((tool) => (
                <li key={tool.name} className="flex items-start justify-between gap-4 px-5 py-3">
                  <div className="min-w-0">
                    <code className="font-mono text-[13px] font-medium">{tool.name}</code>
                    <p className="mt-0.5 line-clamp-2 text-[13px] text-muted">{tool.description}</p>
                  </div>
                  <span className={cx(!server.allowed.includes(tool.level) && 'opacity-40')}><LevelBadge level={tool.level} /></span>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card>
          <CardHeader title={t('dash.recent')} action={<Link to={`/dashboard/activity?server=${encodeURIComponent(server.name)}`} className="text-sm text-muted hover:text-fg">{t('dash.viewAll')}</Link>} />
          {!activity ? <div className="px-5"><Spinner /></div>
            : activity.length === 0 ? <p className="px-5 py-6 text-sm text-muted">{t('dash.noActivity')}</p>
            : <ActivityTable rows={activity} showServer={false} />}
        </Card>

        <Card className="border-danger/30">
          <div className="flex flex-wrap items-center justify-between gap-4 p-5">
            <div className="max-w-xl">
              <h2 className="text-[15px] font-semibold">{t('server.remove')}</h2>
              <p className="mt-1 text-[13px] text-muted">{t('server.removeBody')}</p>
            </div>
            <Button variant="danger" onClick={() => setRemoving(true)}>{t('server.remove')}</Button>
          </div>
        </Card>
      </div>
      <Confirm
        open={removing} onClose={() => setRemoving(false)} onConfirm={remove} busy={busy}
        title={t('server.removeConfirm', { name: server.name })} body={t('server.removeBody')} confirmLabel={t('server.remove')}
      />
    </>
  );
}

export function ActivityPage() {
  const { t } = useI18n();
  const params = new URLSearchParams(location.search);
  const [server, setServer] = useState(params.get('server') ?? '');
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
          <select
            value={server} onChange={(e) => setServer(e.target.value)}
            className="h-9 rounded-lg border border-line-strong bg-card px-3 text-sm text-fg outline-none focus:border-accent"
          >
            <option value="">{t('activity.allServers')}</option>
            {servers?.map((s) => <option key={s.id} value={s.name}>{s.name}</option>)}
          </select>
        }
      />
      <Card>
        {!rows ? <div className="px-5"><Spinner /></div>
          : rows.length === 0 ? <p className="px-5 py-10 text-center text-sm text-muted">{t('dash.noActivity')}</p>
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
          : apps.length === 0 ? <p className="px-5 py-10 text-center text-sm text-muted">{t('apps.none')}</p>
          : (
            <ul className="divide-y divide-line">
              {apps.map((a) => (
                <li key={a.id} className="flex flex-wrap items-center justify-between gap-4 px-5 py-4">
                  <div className="flex min-w-0 items-center gap-3">
                    {a.icon ? <img src={a.icon} alt="" className="size-9 rounded-lg" /> : <Avatar name={a.name} size={36} />}
                    <div className="min-w-0">
                      <p className="truncate font-medium">{a.name}</p>
                      <p className="text-xs text-muted">
                        {t('apps.connected')} {new Date(a.createdAt).toLocaleDateString(lang)} · {a.lastUsed ? `${t('apps.lastUsed')} ${ago(a.lastUsed)}` : t('apps.never')}
                      </p>
                    </div>
                  </div>
                  <Button size="sm" onClick={() => setRevoking(a)}>{t('apps.revoke')}</Button>
                </li>
              ))}
            </ul>
          )}
      </Card>
      <Confirm
        open={!!revoking} onClose={() => setRevoking(null)} onConfirm={revoke} busy={busy}
        title={`${t('apps.revokeConfirm')}: ${revoking?.name ?? ''}`} body={t('apps.lead')} confirmLabel={t('apps.revoke')}
      />
    </>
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

  const Row = ({ label, children }: { label: string; children: React.ReactNode }) => (
    <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
      <span className="text-sm text-muted">{label}</span>
      <span className="text-sm">{children}</span>
    </div>
  );

  return (
    <>
      <PageTitle title={t('settings.title')} />
      <div className="space-y-6">
        {error && <ErrorText>{error}</ErrorText>}
        <Card>
          <CardHeader title={t('settings.account')} />
          <div className="divide-y divide-line">
            <Row label={t('settings.email')}>{me.email}</Row>
            <Row label={t('settings.since')}>{new Date(me.createdAt).toLocaleDateString(lang)}</Row>
            <Row label={t('settings.language')}>
              <select
                value={lang} onChange={(e) => setLang(e.target.value as 'en' | 'ja')}
                className="h-8 rounded-lg border border-line-strong bg-card px-2 text-sm outline-none focus:border-accent"
              >
                <option value="ja">日本語</option>
                <option value="en">English</option>
              </select>
            </Row>
          </div>
        </Card>

        <Card>
          <CardHeader title={t('settings.methods')} description={t('settings.methodsLead')} />
          <div className="divide-y divide-line">
            <Row label={t('settings.emailCode')}><Badge tone="green">{t('settings.connected')}</Badge></Row>
            {me.discordAvailable && (
              <Row label="Discord">
                {hasDiscord
                  ? <span className="inline-flex items-center gap-3"><Badge tone="green">{t('settings.connected')}</Badge>
                      <Button size="sm" variant="ghost" onClick={disconnectDiscord} busy={busy === 'discord'}>{t('settings.disconnect')}</Button></span>
                  : <Button size="sm" onClick={connectDiscord} busy={busy === 'discord'}>{t('settings.connect')}</Button>}
              </Row>
            )}
          </div>
        </Card>

        <Card className="border-danger/30">
          <div className="flex flex-wrap items-center justify-between gap-4 p-5">
            <div className="max-w-xl">
              <h2 className="text-[15px] font-semibold">{t('settings.delete')}</h2>
              <p className="mt-1 text-[13px] text-muted">{t('settings.deleteBody')}</p>
            </div>
            <Button variant="danger" onClick={() => { setTyped(''); setDeleting(true); }}>{t('settings.delete')}</Button>
          </div>
        </Card>
      </div>
      <Confirm
        open={deleting} onClose={() => setDeleting(false)} busy={busy === 'delete'}
        onConfirm={() => { if (typed.trim().toLowerCase() === me.email.toLowerCase()) deleteAccount(); }}
        title={t('settings.delete')} body={t('settings.deleteBody')} confirmLabel={t('settings.deleteConfirm')}
      >
        <label className="block text-[13px] font-medium">
          {t('settings.deleteType')}
          <Input value={typed} onChange={(e) => setTyped(e.target.value)} placeholder={me.email} className="mt-1.5" />
        </label>
      </Confirm>
    </>
  );
}
