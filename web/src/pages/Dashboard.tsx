import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useParams, useSearchParams } from 'react-router';
import { Link, useNavigate } from '../components/links';
import { Bell, Check, CheckCircle2, ChevronRight, Download, FolderClosed, KeyRound, Mail, Monitor, Plus, Search, Server as ServerIcon, ShieldAlert, Smartphone } from 'lucide-react';
import { browserSupportsWebAuthn, startAuthentication, startRegistration } from '@simplewebauthn/browser';
import { api, ApiError, MODES, type Mode, type Activity, type App, type Approval, type Notifications, type Passkey, type Project, type Server, type Social } from '../api';
import { LANGS, useI18n, useRelativeTime, type Lang } from '../i18n';
import { PageTitle, useApprovals, useMe, useProjects } from '../components/layout';
import { ProjectPicker } from '../components/ProjectPicker';
import { LivePanel, useAiWorking, useLiveDone, useLiveSignal, WorldBackups } from '../components/Live';
import {
  AppIcon, Avatar, Badge, Button, buttonClass, Card, CodeBlock, CopyField, cx, Dialog, ErrorText, Input, LevelBadge, Mark, Rich, Select, SOCIAL_NAMES, SocialIcon, Spinner, Status, table,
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

/** Whether a tool of this level runs, waits for approval, or is blocked, in a mode (or by the older level list). */
function toolState(server: Server, level: string): 'run' | 'approve' | 'blocked' {
  const mode = server.mode;
  if (!mode) return server.allowed.includes(level) ? (level === 'dangerous' ? 'approve' : 'run') : 'blocked';
  if (mode === 'read') return level === 'read' ? 'run' : 'blocked';
  if (mode === 'full') return 'run';
  if (level === 'dangerous' || (mode === 'ask' && level === 'command')) return 'approve';
  return 'run';
}

/** How freely the AI may act on a server: four modes, chosen here up to the server's max-mode. */
function ModePicker({ server, onChange }: { server: Server; onChange: (s: Server) => void }) {
  const { t } = useI18n();
  const [busy, setBusy] = useState<Mode | null>(null);
  const [error, setError] = useState('');
  const [confirmFull, setConfirmFull] = useState(false);
  const supported = server.online && !!server.mode && !!server.maxMode;
  const choose = (mode: Mode) => {
    if (mode === server.mode || busy) return;
    if (mode === 'full') {
      setConfirmFull(true);
      return;
    }
    setBusy(mode);
    setError('');
    api.setServerMode(server.id, mode).then((s) => {
      setBusy(null);
      onChange(s);
    }, () => {
      setBusy(null);
      setError(t('common.error'));
    });
  };
  return (
    <div>
      <div className="grid gap-2.5 sm:grid-cols-2">
        {MODES.map((m) => {
          const above = !!server.maxMode && MODES.indexOf(m) > MODES.indexOf(server.maxMode);
          const selected = server.mode === m;
          return (
            <button
              key={m} type="button" onClick={() => choose(m)} disabled={!supported || above || !!busy}
              aria-pressed={selected}
              className={cx('rounded-lg border p-4 text-left transition-colors disabled:cursor-not-allowed',
                selected ? 'border-fg bg-card ring-1 ring-fg' : 'border-line bg-card hover:border-line-strong',
                (!supported || above) && !selected && 'opacity-50')}
            >
              <span className="flex items-center justify-between gap-2">
                <span className="text-[14px] font-semibold">{t(`mode.${m}`)}</span>
                {busy === m ? <Spinner /> : selected && <CheckCircle2 className="size-4 text-fg" />}
              </span>
              <span className="mt-1.5 block text-[12.5px] leading-relaxed text-muted">{t(`mode.${m}Body`)}</span>
              {above && <span className="mt-2 block text-[12px] text-muted">{t('mode.aboveMax')}</span>}
            </button>
          );
        })}
      </div>
      {!supported && <p className="mt-3 text-[13px] text-muted">{server.online ? t('mode.oldPlugin') : t('mode.offline')}</p>}
      <ErrorText>{error}</ErrorText>
      {confirmFull && <FullAccessDialog server={server} onClose={() => setConfirmFull(false)} onDone={(s) => {
        setConfirmFull(false);
        onChange(s);
      }} />}
    </div>
  );
}

/**
 * Full access is chosen only after signing in again, with a passkey or a code sent to the account's address, so
 * someone holding a stolen session cannot turn it on. The relay checks this as well and sends a notification.
 */
function FullAccessDialog({ server, onClose, onDone }: { server: Server; onClose: () => void; onDone: (s: Server) => void }) {
  const { t } = useI18n();
  const { me } = useMe();
  const [passkeys, setPasskeys] = useState<boolean>(false);
  // Signed in again within the last few minutes: confirming is enough. undefined while asking.
  const [fresh, setFresh] = useState<boolean>();
  const [busy, setBusy] = useState<'enable' | 'passkey' | 'send' | 'code' | null>(null);
  const [sent, setSent] = useState(false);
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  useEffect(() => {
    api.sessionFresh().then((r) => setFresh(!!r.until && new Date(r.until).getTime() > Date.now() + 5000), () => setFresh(false));
    if (!browserSupportsWebAuthn()) return;
    api.auth.passkeys().then((list) => setPasskeys(list.length > 0), () => {});
  }, []);
  const confirmFresh = () => {
    setBusy('enable');
    setError('');
    enable().catch((e: unknown) => {
      setBusy(null);
      // The few minutes ran out meanwhile: sign in again after all.
      if (e instanceof ApiError && e.status === 403) setFresh(false);
      else setError(t('common.error'));
    });
  };
  const enable = () => api.setServerMode(server.id, 'full').then(onDone);
  const fail = (e: unknown) => {
    setBusy(null);
    // Closing the browser's passkey window is not an error worth showing.
    if (e instanceof Error && (e.name === 'NotAllowedError' || e.name === 'AbortError')) return;
    setError(e instanceof ApiError && (e.status === 400 || e.status === 401 || e.status === 403) ? t('mode.verifyFailed') : t('common.error'));
  };
  const withPasskey = async () => {
    setBusy('passkey');
    setError('');
    try {
      const optionsJSON = await api.auth.passkeyAuthOptions();
      const response = await startAuthentication({ optionsJSON: optionsJSON as never });
      await api.auth.passkeySignIn(response);
      await enable();
    } catch (e) {
      fail(e);
    }
  };
  const sendCode = () => {
    setBusy('send');
    setError('');
    api.auth.sendCode(me.email).then(() => {
      setSent(true);
      setBusy(null);
    }, fail);
  };
  const submitCode = () => {
    setBusy('code');
    setError('');
    api.auth.signInWithCode(me.email, code.trim()).then(enable).catch(fail);
  };
  // The footer's button does what this step needs: turn it on, or check the code and turn it on.
  const footer = fresh ? { label: t('mode.enable'), run: confirmFresh, ready: true, busy: busy === 'enable' }
    : fresh === false ? { label: t('mode.verifyAndEnable'), run: submitCode, ready: sent && code.length === 6, busy: busy === 'code' }
      : null;
  return (
    <Dialog
      open title={t('mode.fullTitle', { server: server.name })} onClose={onClose}
      onConfirm={footer?.run} confirmLabel={footer?.label} busy={footer?.busy}
      confirmDisabled={!footer?.ready || (!!busy && !footer?.busy)}
    >
      <div className="space-y-4">
        <div>
          <p className="flex gap-2 rounded-md border border-danger/25 bg-danger-soft px-3 py-2.5 text-[13px] leading-relaxed text-danger">
            <ShieldAlert className="mt-0.5 size-4 shrink-0" />{t('mode.fullWarn')}
          </p>
          <p className="mt-2 text-[12.5px]">{t('mode.fullNotify')}</p>
        </div>
        {fresh === undefined ? <Spinner /> : !fresh && (!sent ? (
          <div className="space-y-2">
            <p className="text-fg">{t('mode.fullVerify')}</p>
            {passkeys && (
              <Button className="w-full" busy={busy === 'passkey'} disabled={!!busy} onClick={() => void withPasskey()}>
                <KeyRound className="size-4" />{t('mode.verifyPasskey')}
              </Button>
            )}
            <Button className="w-full" busy={busy === 'send'} disabled={!!busy} onClick={sendCode}>
              <Mail className="size-4" />{t('mode.verifyEmail')}
            </Button>
          </div>
        ) : (
          <form onSubmit={(e) => { e.preventDefault(); if (code.length === 6 && !busy) submitCode(); }}>
            <label className="block text-[13px] font-medium text-fg">
              {t('login.code')}
              <Input
                autoFocus inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required
                value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
                className="mt-1.5 text-center font-mono text-lg tracking-[0.5em]"
              />
            </label>
            <p className="mt-1.5 text-[12.5px]">{t('login.codeSent', { email: me.email })}</p>
          </form>
        ))}
        <ErrorText>{error}</ErrorText>
      </div>
    </Dialog>
  );
}

/** A newer CraftMCP is out: update it from here, or say how to by hand. */
function UpdateCard({ server }: { server: Server }) {
  const { t } = useI18n();
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null);
  if (!server.update || !server.online) return null;
  const update = () => {
    setBusy(true);
    setResult(null);
    api.worlds(server.id, 'update_craftmcp', { version: server.update! }).then((r) => {
      setBusy(false);
      setResult({ ok: r.ok, text: r.ok ? t('update.done') : r.text.startsWith('An admin did not approve') ? t('worlds.denied') : r.text });
    }, () => {
      setBusy(false);
      setResult({ ok: false, text: t('common.error') });
    });
  };
  return (
    <Card className="mb-6 flex flex-wrap items-center gap-x-4 gap-y-3 border-accent/30 px-5 py-4">
      <Download className="size-4 shrink-0 text-accent" />
      <div className="min-w-0 flex-1">
        <p className="text-[13.5px] font-medium">{t('update.available', { version: server.update })}</p>
        <p className="mt-0.5 text-[12.5px] text-muted">
          {result ? <span className={result.ok ? 'text-ok' : 'text-danger'}>{result.text}</span>
            : server.canUpdate ? t('update.how') : t('update.manual', { plugin: server.plugin ?? '' })}
        </p>
      </div>
      {server.canUpdate
        ? !result?.ok && <Button variant="primary" busy={busy} onClick={update}>{t('update.button')}</Button>
        : <Link to="/download" className={buttonClass('secondary')}>{t('update.download')}</Link>}
    </Card>
  );
}

/** Calls `refresh` every so often while the tab is shown, so servers coming and going show without reloading. */
function useEvery(refresh: () => void, ms: number) {
  const latest = useRef(refresh);
  latest.current = refresh;
  useEffect(() => {
    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') latest.current();
    }, ms);
    return () => clearInterval(timer);
  }, [ms]);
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

/** The address to add to an AI client, with a link to how. */
function McpUrlCard({ className }: { className?: string }) {
  const { t } = useI18n();
  const { me } = useMe();
  const marks: BrandName[] = ['claude', 'openai', 'gemini', 'cursor', 'vscode', 'copilot'];
  return (
    <div className={cx('relative overflow-hidden rounded-lg border border-line bg-subtle', className)}>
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
  );
}

export function Overview() {
  const { t } = useI18n();
  const ago = useRelativeTime();
  const navigate = useNavigate();
  const { me } = useMe();
  const { projects, current, setCurrent } = useProjects();
  const { approvals } = useApprovals();
  const [servers, reloadServers] = useLoad(api.servers);
  useLiveSignal('servers', reloadServers);
  useEvery(reloadServers, 30_000);
  const [apps] = useLoad(api.apps);
  const [recent, reloadRecent] = useLoad(() => api.activity({ limit: 200, project: current || undefined }), [current]);
  useLiveDone(reloadRecent);
  const [query, setQuery] = useState('');
  const project = projects?.find((p) => p.id === current);
  const inProject = servers?.filter((s) => !current || s.projectId === current);
  const dayAgo = Date.now() - 86_400_000;
  const stats: [string, number | undefined][] = [
    [t('dash.stat.servers'), inProject?.length],
    [t('dash.stat.online'), inProject?.filter((s) => s.online).length],
    [t('dash.stat.calls'), recent?.filter((a) => new Date(a.at).getTime() > dayAgo).length],
    [t('dash.stat.apps'), apps?.filter((a) => !current || !a.projects || a.projects.includes(current)).length],
  ];
  const shown = inProject?.filter((s) => s.name.toLowerCase().includes(query.trim().toLowerCase()));
  // With every project shown and more than one in use, the table is split by project.
  const groups: [Project | null, Server[]][] = !shown ? []
    : !current && projects && new Set(shown.map((s) => s.projectId)).size > 1
      ? projects.map((p): [Project | null, Server[]] => [p, shown.filter((s) => s.projectId === p.id)]).filter(([, list]) => list.length > 0)
      : [[null, shown]];

  return (
    <>
      <PageTitle
        title={project ? <span className="flex items-center gap-2.5"><FolderClosed className="size-5 text-muted" />{project.name}</span> : t('dash.servers')}
        description={project ? t('dash.serversLeadProject') : t('dash.serversLead')}
        action={<AddServer />}
      />

      {approvals && approvals.length > 0 && (
        <Link to="/dashboard/approvals" className="mb-6 flex items-center gap-3 rounded-lg border border-warn/30 bg-warn-soft px-4 py-3 text-[13px] hover:border-warn/50">
          <ShieldAlert className="size-4 shrink-0 text-warn" />
          <span className="min-w-0 flex-1 truncate"><span className="font-medium">{t('dash.approvals')} · {approvals.length}</span>
            <span className="ml-2 text-muted">{approvals[0].server}: <code className="font-mono text-xs">{approvals[0].summary}</code></span></span>
          <ChevronRight className="size-4 text-muted" />
        </Link>
      )}

      <div className="mb-6 grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-line bg-line md:grid-cols-4">
        {stats.map(([label, value]) => (
          <div key={label} className="bg-card px-5 py-4">
            <p className="text-xs text-muted">{label}</p>
            <p className="mt-1 text-[24px] leading-none font-semibold tracking-[-0.02em] tabular-nums">{value ?? <span className="text-line-strong">—</span>}</p>
          </div>
        ))}
      </div>

      {apps && apps.length === 0 && <McpUrlCard className="mb-8" />}

      {inProject && inProject.length > 0 && (
        <div className="relative mb-3 max-w-xs">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted" />
          <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t('dash.search')} className="h-8 pl-8 text-[13px]" />
        </div>
      )}

      <Card>
        {!shown ? <div className="px-5"><Spinner /></div> : servers!.length > 0 && inProject!.length === 0 ? (
          <Empty>
            <span className="mx-auto mb-3 flex size-10 items-center justify-center rounded-lg border border-line bg-subtle"><FolderClosed className="size-4" /></span>
            {t('project.empty')}
            <span className="mt-1 block"><Rich text={t('dash.noServers.body')} /></span>
          </Empty>
        ) : servers!.length === 0 ? (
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
                {groups.map(([group, list]) => [
                  group && (
                    <tr key={group.id}>
                      <td colSpan={6} className="border-b border-line bg-subtle px-5 py-1.5">
                        <button onClick={() => setCurrent(group.id)} className="flex items-center gap-1.5 text-xs font-medium text-muted hover:text-fg">
                          <FolderClosed className="size-3.5" />{group.name}<span className="font-normal">· {t('project.count', { n: list.length })}</span>
                        </button>
                      </td>
                    </tr>
                  ),
                  ...list.map((s: Server) => (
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
                      {!s.online ? <span className="text-muted">—</span> : s.mode
                        ? <Badge tone={s.mode === 'full' ? 'red' : s.mode === 'auto' ? 'amber' : 'neutral'}>{t(`mode.${s.mode}`)}</Badge>
                        : <span className="flex flex-wrap gap-1">{s.allowed.map((l) => <LevelBadge key={l} level={l} />)}</span>}
                    </td>
                    <td className={cx(table.td, 'hidden whitespace-nowrap text-muted md:table-cell')}>{s.plugin ?? '—'}
                      {s.update && <span className="ml-2 text-xs text-accent" title={t('update.available', { version: s.update })}>→ {s.update}</span>}</td>
                    <td className={cx(table.td, 'hidden whitespace-nowrap text-muted md:table-cell')}>{s.online ? '—' : ago(s.lastSeen)}</td>
                    <td className={cx(table.td, 'w-8 text-muted')}><ChevronRight className="size-4" /></td>
                  </tr>
                  )),
                ])}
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

const SERVER_TABS = ['overview', 'worlds', 'activity', 'tools', 'settings'] as const;
type ServerTab = typeof SERVER_TABS[number];

export function ServerPage() {
  const { t, lang } = useI18n();
  const ago = useRelativeTime();
  const navigate = useNavigate();
  const params = useParams();
  const id = params.id ?? '';
  const { projects, reload: reloadProjects } = useProjects();
  const [server, reload, loadError] = useLoad(() => api.server(id), [id]);
  useLiveSignal('servers', reload);
  useEvery(reload, 30_000);
  const [activity, reloadActivity] = useLoad(() => (server ? api.activity({ server: server.name, limit: 20 }) : Promise.resolve([])), [server?.name]);
  useLiveDone(reloadActivity, server?.name);
  const working = useAiWorking(server?.name);
  const [name, setName] = useState('');
  const [renamed, setRenamed] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [removing, setRemoving] = useState(false);
  useEffect(() => setName(server?.name ?? ''), [server?.name]);

  if (loadError) return <ErrorText>{loadError instanceof ApiError && loadError.status === 404 ? t('common.notFound') : t('common.error')}</ErrorText>;
  if (!server) return <Spinner />;

  const hasWorlds = server.toolList.some((tool) => tool.name === 'list_world_backups');
  const tabs = SERVER_TABS.filter((x) => x !== 'worlds' || hasWorlds);
  const tab: ServerTab = tabs.includes(params.tab as ServerTab) ? params.tab as ServerTab : 'overview';
  const base = `/dashboard/servers/${server.id}`;

  const save = () => {
    setBusy(true);
    setError('');
    setRenamed(false);
    api.renameServer(server.id, name.trim()).then(() => {
      setBusy(false);
      setRenamed(true);
      reload();
      // The plugin reconnects under the new name within a second or two.
      for (const ms of [1500, 4000, 8000]) setTimeout(reload, ms);
    }, (e) => {
      setBusy(false);
      setError(e instanceof ApiError && e.status === 409 ? t('server.nameTaken') : e instanceof ApiError && e.status === 400 ? t('server.renameHint') : t('common.error'));
    });
  };
  const remove = () => {
    setBusy(true);
    api.removeServer(server.id).then(() => {
      reloadProjects();
      navigate('/dashboard');
    }, () => setBusy(false));
  };
  const move = (projectId: string) => {
    setError('');
    api.moveServer(server.id, projectId).then(() => {
      reload();
      reloadProjects();
    }, () => setError(t('common.error')));
  };

  const facts: [string, ReactNode][] = [
    [t('server.status'), <span className="flex items-center gap-2"><Status online={server.online} label={server.online ? t('server.online') : t('server.offline')} />
      {!server.online && server.lastSeen && <span className="text-muted">· {ago(server.lastSeen)}</span>}</span>],
    [t('project.field'), projects?.find((p) => p.id === server.projectId)?.name ?? '—'],
    [t('server.version'), server.version || '—'],
    [t('server.plugin'), server.plugin ? `CraftMCP ${server.plugin}` : '—'],
    [t('server.paired'), new Date(server.createdAt).toLocaleDateString(lang)],
    [t('server.id'), <code className="font-mono text-xs">{server.id}</code>],
  ];

  return (
    <>
      <nav className="mb-3 flex items-center gap-1.5 text-[13px] text-muted">
        <Link to="/dashboard" className="hover:text-fg">{t('dash.servers')}</Link>
        <ChevronRight className="size-3.5" />
        <span className="text-fg">{server.name}</span>
      </nav>

      <PageTitle
        title={<span className="flex items-center gap-3"><ServerBadge online={server.online} size={36} />{server.name}</span>}
        action={working && (
          <Link to={`${base}/activity`} className="inline-flex items-center gap-2 rounded-full border border-line bg-card px-3 py-1.5 text-[13px] hover:border-line-strong">
            <span className="size-3 animate-spin rounded-full border-2 border-line border-t-fg" />{working === 'ai' ? t('server.working') : t('server.workingDashboard')}
          </Link>
        )}
      />

      <nav className="-mt-2 mb-8 flex gap-1 overflow-x-auto overflow-y-hidden border-b border-line text-[13px] [scrollbar-width:none]" aria-label={server.name}>
        {tabs.map((x) => (
          <Link
            key={x} to={x === 'overview' ? base : `${base}/${x}`}
            aria-current={tab === x ? 'page' : undefined}
            className={cx('relative shrink-0 px-3 pt-1 pb-2.5 whitespace-nowrap',
              tab === x ? 'font-medium text-fg after:absolute after:inset-x-2 after:bottom-0 after:h-0.5 after:rounded-full after:bg-fg' : 'text-muted hover:text-fg')}
          >{t(`server.tab.${x}`)}</Link>
        ))}
      </nav>

      {tab === 'overview' && (
        <>
          <UpdateCard server={server} />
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
          <Section title={t('mode.title')} description={t('mode.lead')}>
            <ModePicker server={server} onChange={() => reload()} />
          </Section>
        </>
      )}

      {tab === 'worlds' && (server.online
        ? <WorldBackups serverId={server.id} serverName={server.name} />
        : <Card><Empty>{t('server.worldsOffline')}</Empty></Card>)}

      {tab === 'activity' && (
        <>
          <LivePanel server={server.name} />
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
        </>
      )}

      {tab === 'tools' && (
        <>
          <p className="mb-3 text-[13px] text-muted">
            {!server.online ? t('server.allowedOffline')
              : server.mode ? <>{t('server.toolsLead')} <Link to={base} className="text-accent hover:underline">{t(`mode.${server.mode}`)}</Link></>
              : <span className="inline-flex flex-wrap items-center gap-1.5">{t('server.allowed')}: {server.allowed.map((l) => <LevelBadge key={l} level={l} />)}</span>}
          </p>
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
                      const state = toolState(server, tool.level);
                      return (
                        <tr key={tool.name} className={table.row}>
                          <td className={cx(table.td, 'whitespace-nowrap')}><code className="font-mono text-[12.5px] font-medium">{tool.name}</code></td>
                          <td className={cx(table.td, 'hidden max-w-[420px] text-muted md:table-cell')}><span className="line-clamp-1">{tool.description}</span></td>
                          <td className={table.td}><LevelBadge level={tool.level} /></td>
                          <td className={cx(table.td, 'whitespace-nowrap', state === 'run' ? 'text-fg' : state === 'approve' ? 'text-warn' : 'text-muted')}>
                            {state === 'run' ? t('server.toolAllowed') : state === 'approve' ? t('server.toolApproval') : t('server.toolBlocked')}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </>
      )}

      {tab === 'settings' && (
        <div className="max-w-2xl space-y-6">
          <Card className="px-5 py-5">
            <form onSubmit={(e) => { e.preventDefault(); save(); }}>
              <label className="text-[13px] font-medium" htmlFor="server-name">{t('server.nameField')}</label>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <Input id="server-name" value={name} onChange={(e) => { setName(e.target.value); setRenamed(false); }} maxLength={32} className="w-72" />
                <Button type="submit" variant="primary" busy={busy} disabled={!name.trim() || name.trim() === server.name}>{t('server.save')}</Button>
                {renamed && <span className="inline-flex items-center gap-1 text-[13px] text-ok"><Check className="size-3.5" />{t('server.saved')}</span>}
              </div>
              <p className="mt-2 text-xs text-muted">{t('server.renameHint')}</p>
            </form>
          </Card>
          <Card className="px-5 py-5">
            <label className="text-[13px] font-medium" htmlFor="server-project">{t('project.field')}</label>
            <div className="mt-2">
              <Select id="server-project" value={server.projectId} onChange={(e) => move(e.target.value)} className="w-72 max-w-full">
                {projects?.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </Select>
            </div>
          </Card>
          {error && <ErrorText>{error}</ErrorText>}
          <Section title={t('server.danger')}>
            <Card className="flex flex-wrap items-center justify-between gap-4 px-5 py-4">
              <p className="max-w-xl text-[13px] text-muted">{t('server.removeBody')}</p>
              <Button variant="danger-outline" onClick={() => setRemoving(true)}>{t('server.remove')}</Button>
            </Card>
          </Section>
        </div>
      )}

      <Dialog
        open={removing} onClose={() => setRemoving(false)} onConfirm={remove} busy={busy}
        title={t('server.removeConfirm', { name: server.name })} confirmLabel={t('server.remove')}
      >
        {t('server.removeBody')}
      </Dialog>
    </>
  );
}

/** What a file change would do: removed lines in red, added in green, the rest for context. */
function DiffView({ text }: { text: string }) {
  const { t } = useI18n();
  const lines = text.split('\n');
  const added = lines.filter((l) => l.startsWith('+')).length;
  const removed = lines.filter((l) => l.startsWith('-')).length;
  return (
    <div className="mt-3 overflow-hidden rounded-md border border-line">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 border-b border-line bg-subtle px-3 py-1.5 text-xs">
        <span className="font-medium text-fg">{t('approvals.changes')} <span className="ml-1 font-mono text-ok">+{added}</span> <span className="font-mono text-danger">−{removed}</span></span>
        <span className="text-muted">{t('approvals.secretsHidden')}</span>
      </div>
      <pre className="max-h-96 overflow-auto py-1 font-mono text-[12px] leading-[1.6]">
        {lines.map((l, i) => (
          <div key={i} className={cx('px-3 whitespace-pre',
            l.startsWith('@@') ? 'mt-1 bg-subtle text-muted first:mt-0'
              : l.startsWith('+') ? 'bg-ok/[0.08] text-fg'
                : l.startsWith('-') ? 'bg-danger/[0.08] text-fg' : 'text-muted')}>
            {l.startsWith('@@') || l.startsWith('…') ? l : <><span className={cx('mr-2 inline-block w-2 select-none', l.startsWith('+') ? 'text-ok' : l.startsWith('-') ? 'text-danger' : '')}>{l[0] === ' ' ? '' : l[0]}</span>{l.slice(1)}</>}
          </div>
        ))}
      </pre>
    </div>
  );
}

function ApprovalCard({ a, now }: { a: Approval; now: number }) {
  const { t } = useI18n();
  const { reload } = useApprovals();
  const [busy, setBusy] = useState<'yes' | 'no' | null>(null);
  const [note, setNote] = useState('');
  const left = Math.max(0, Math.ceil((a.expiresAt - now) / 1000));
  const total = Math.max(1, a.expiresAt - a.openedAt);
  const share = Math.max(0, Math.min(1, (a.expiresAt - now) / total));
  const answer = (approve: boolean) => {
    setBusy(approve ? 'yes' : 'no');
    api.answerApproval(a.server, a.id, approve).then(() => {
      setNote(t('approvals.sent'));
      setTimeout(reload, 800);
    }, (e) => {
      setBusy(null);
      setNote(e instanceof ApiError && e.status === 404 ? t('approvals.gone') : t('common.error'));
      setTimeout(reload, 1500);
    });
  };
  return (
    <Card className="overflow-hidden">
      <div className="flex gap-4 px-5 py-4">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-md border border-warn/25 bg-warn-soft text-warn"><ShieldAlert className="size-4" /></span>
        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-muted">
            <span className="inline-flex items-center gap-1.5 font-medium text-fg"><ServerIcon className="size-3.5" />{a.server}</span>
            <span>·</span>
            <span className="inline-flex items-center gap-1.5"><AppIcon name={a.client} size={18} />{t('approvals.wants', { client: a.client })}</span>
          </p>
          <code className="mt-2.5 block rounded-md border border-line bg-subtle px-3 py-2 font-mono text-[13px] break-all text-fg">{a.summary}</code>
          {a.preview && <DiffView text={a.preview} />}
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line bg-subtle px-5 py-3">
        <p className="text-[13px] text-muted tabular-nums">{note || t('approvals.left', { n: left })} <span className="ml-1 font-mono text-xs">#{a.id}</span></p>
        <div className="flex gap-2">
          <Button size="sm" onClick={() => answer(false)} busy={busy === 'no'} disabled={!!busy || left === 0}>{t('approvals.deny')}</Button>
          <Button size="sm" variant="primary" onClick={() => answer(true)} busy={busy === 'yes'} disabled={!!busy || left === 0}>{t('approvals.approve')}</Button>
        </div>
      </div>
      <div className="h-0.5 bg-line"><div className="h-full bg-warn transition-[width] duration-1000 ease-linear" style={{ width: `${share * 100}%` }} /></div>
    </Card>
  );
}

export function ApprovalsPage() {
  const { t } = useI18n();
  const { approvals, reload } = useApprovals();
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    reload();
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  const live = approvals?.filter((a) => a.expiresAt > now - 2000);
  return (
    <>
      <PageTitle title={t('dash.approvals')} description={t('approvals.lead')} />
      {!live ? <Spinner /> : live.length === 0 ? (
        <Card>
          <div className="px-5 py-14 text-center">
            <span className="mx-auto flex size-11 items-center justify-center rounded-lg border border-line bg-subtle text-muted"><ShieldAlert className="size-5" /></span>
            <p className="mt-4 text-[15px] font-semibold">{t('approvals.none')}</p>
            <p className="mx-auto mt-1 max-w-md text-[13px] text-muted">{t('approvals.noneBody')}</p>
            <Link to="/dashboard/settings/notifications" className={cx(buttonClass('secondary', 'sm'), 'mt-5')}><Bell className="size-3.5" />{t('approvals.notifySettings')}</Link>
          </div>
        </Card>
      ) : (
        <div className="space-y-4">{live.map((a) => <ApprovalCard key={`${a.server}/${a.id}`} a={a} now={now} />)}</div>
      )}
    </>
  );
}

export function ActivityPage() {
  const { t } = useI18n();
  const [params, setParams] = useSearchParams();
  const server = params.get('server') ?? '';
  const { current } = useProjects();
  const project = current || undefined;
  const [servers] = useLoad(api.servers);
  const [rows, setRows] = useState<Activity[] | null>(null);
  const [more, setMore] = useState(false);
  const [busy, setBusy] = useState(false);
  const PAGE = 50;

  useEffect(() => {
    setRows(null);
    api.activity({ server: server || undefined, project, limit: PAGE }).then((r) => {
      setRows(r);
      setMore(r.length === PAGE);
    }, () => setRows([]));
  }, [server, current]);
  // What the AI just did appears at the top without reloading.
  useLiveDone(() => {
    api.activity({ server: server || undefined, project, limit: PAGE }).then((r) => setRows((list) => {
      if (!list) return r;
      const known = new Set(list.map((a) => a.id));
      return [...r.filter((a) => !known.has(a.id)), ...list];
    }), () => {});
  }, server || undefined);

  const loadMore = () => {
    if (!rows?.length) return;
    setBusy(true);
    api.activity({ server: server || undefined, project, limit: PAGE, before: rows[rows.length - 1].id }).then((r) => {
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
            {servers?.filter((s) => !current || s.projectId === current).map((s) => <option key={s.id} value={s.name}>{s.name}</option>)}
          </Select>
        }
      />
      <div className="mb-6"><LivePanel server={server || undefined} /></div>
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
  const { projects } = useProjects();
  const [editing, setEditing] = useState<App | null>(null);
  const [access, setAccess] = useState<string[] | null>(null);
  const names = (ids: string[]) => ids.map((id) => projects?.find((p) => p.id === id)?.name).filter(Boolean).join(', ');
  const saveAccess = () => {
    if (!editing || (access && access.length === 0)) return;
    setBusy(true);
    api.setAccess(editing.clientId, access).then(() => {
      setBusy(false);
      setEditing(null);
      reload();
    }, () => setBusy(false));
  };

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
      <McpUrlCard className="mb-6" />
      <Card>
        {!apps ? <div className="px-5"><Spinner /></div>
          : apps.length === 0 ? <Empty>{t('apps.none')}</Empty>
          : (
            <div className={table.wrap}>
              <table className={table.table}>
                <thead>
                  <tr>
                    <th className={table.th}>{t('apps.app')}</th>
                    <th className={table.th}>{t('access.title')}</th>
                    <th className={cx(table.th, 'hidden md:table-cell')}>{t('apps.connected')}</th>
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
                      <td className={table.td}>
                        <span className="flex items-center gap-2">
                          <span className={cx('max-w-[220px] truncate', !a.projects && 'text-muted')}>{a.projects ? names(a.projects) || '—' : t('access.all')}</span>
                          <button onClick={() => { setAccess(a.projects); setEditing(a); }} className="text-xs text-accent hover:underline">{t('access.edit')}</button>
                        </span>
                      </td>
                      <td className={cx(table.td, 'hidden whitespace-nowrap text-muted md:table-cell')}>{new Date(a.createdAt).toLocaleDateString(lang)}</td>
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
      <Dialog
        open={!!editing} onClose={() => setEditing(null)} onConfirm={saveAccess} busy={busy} confirmVariant="primary"
        title={t('access.dialog', { name: editing?.name ?? '' })} confirmLabel={t('server.save')}
      >
        {projects && <div className="mt-3"><ProjectPicker projects={projects} value={access} onChange={setAccess} /></div>}
      </Dialog>
    </>
  );
}

export function ProjectsPage() {
  const { t, lang } = useI18n();
  const [params, setParams] = useSearchParams();
  const { projects, reload, current, setCurrent } = useProjects();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [renaming, setRenaming] = useState<Project | null>(null);
  const [deleting, setDeleting] = useState<Project | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const creating = params.get('new') === '1';

  const fail = (e: unknown) => {
    setBusy(false);
    setError(e instanceof ApiError && e.status === 409 ? t('project.nameTaken') : t('common.error'));
  };
  const close = () => {
    setParams({});
    setRenaming(null);
    setError('');
  };
  const save = () => {
    if (!name.trim()) return;
    setBusy(true);
    setError('');
    (renaming ? api.renameProject(renaming.id, name.trim()) : api.createProject(name.trim())).then((p) => {
      setBusy(false);
      close();
      reload();
      if (!renaming) {
        setCurrent(p.id);
        navigate('/dashboard');
      }
    }, fail);
  };
  const remove = () => {
    if (!deleting) return;
    setBusy(true);
    api.removeProject(deleting.id).then(() => {
      setBusy(false);
      if (current === deleting.id) setCurrent('');
      setDeleting(null);
      reload();
    }, (e) => {
      setBusy(false);
      setDeleting(null);
      setError(e instanceof ApiError && e.status === 409 ? t('project.notEmpty') : t('common.error'));
    });
  };

  return (
    <>
      <PageTitle
        title={t('dash.projects')} description={t('project.lead')}
        action={<Button variant="primary" onClick={() => { setName(''); setError(''); setParams({ new: '1' }); }}>{t('project.new')}</Button>}
      />
      {error && !creating && !renaming && <div className="mb-4"><ErrorText>{error}</ErrorText></div>}
      <Card>
        {!projects ? <div className="px-5"><Spinner /></div>
          : projects.length === 0 ? <Empty>{t('project.none')}</Empty>
          : (
            <div className={table.wrap}>
              <table className={table.table}>
                <thead>
                  <tr>
                    <th className={table.th}>{t('project.name')}</th>
                    <th className={table.th}>{t('project.servers')}</th>
                    <th className={cx(table.th, 'hidden md:table-cell')}>{t('project.created')}</th>
                    <th className={table.th} />
                  </tr>
                </thead>
                <tbody>
                  {projects.map((p) => (
                    <tr key={p.id} className={table.row}>
                      <td className={table.td}>
                        <button onClick={() => { setCurrent(p.id); navigate('/dashboard'); }} className="flex items-center gap-2.5 font-medium hover:underline">
                          <span className="flex size-7 items-center justify-center rounded-md border border-line bg-subtle text-muted"><FolderClosed className="size-3.5" /></span>
                          {p.name}
                        </button>
                      </td>
                      <td className={cx(table.td, 'text-muted tabular-nums')}>{p.servers}</td>
                      <td className={cx(table.td, 'hidden whitespace-nowrap text-muted md:table-cell')}>{new Date(p.createdAt).toLocaleDateString(lang)}</td>
                      <td className={cx(table.td, 'text-right whitespace-nowrap')}>
                        <span className="inline-flex gap-2">
                          <Button size="sm" onClick={() => { setName(p.name); setError(''); setRenaming(p); }}>{t('project.rename')}</Button>
                          <Button size="sm" variant="danger-outline" disabled={p.servers > 0} title={p.servers > 0 ? t('project.notEmpty') : undefined} onClick={() => setDeleting(p)}>{t('project.delete')}</Button>
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
      </Card>

      <Dialog
        open={creating || !!renaming} onClose={close} onConfirm={save} busy={busy} confirmVariant="primary"
        title={renaming ? t('project.rename') : t('project.new')} confirmLabel={renaming ? t('server.save') : t('project.create')}
      >
        <form onSubmit={(e) => { e.preventDefault(); save(); }} className="mt-3">
          <label className="block text-[13px] font-medium text-fg">
            {t('project.name')}
            <Input autoFocus value={name} onChange={(e) => setName(e.target.value)} maxLength={40} className="mt-1.5" />
          </label>
          <p className="mt-1.5 text-xs">{t('project.nameHint')}</p>
          {error && <div className="mt-2"><ErrorText>{error}</ErrorText></div>}
        </form>
      </Dialog>
      <Dialog
        open={!!deleting} onClose={() => setDeleting(null)} onConfirm={remove} busy={busy}
        title={t('project.deleteConfirm', { name: deleting?.name ?? '' })} confirmLabel={t('project.delete')}
      >
        {t('project.deleteBody')}
      </Dialog>
    </>
  );
}

/** A settings card: what it is, the control, and a footer with a hint and the action (like Vercel's). */
function SettingCard({ id, title, description, children, hint, action, danger }: {
  id?: string; title: string; description?: ReactNode; children?: ReactNode; hint?: ReactNode; action?: ReactNode; danger?: boolean;
}) {
  return (
    <section id={id} className={cx('scroll-mt-8 overflow-hidden rounded-lg border bg-card', danger ? 'border-danger/35' : 'border-line')}>
      <div className="px-5 pt-5 pb-5 sm:px-6">
        <h2 className="text-[15px] font-semibold">{title}</h2>
        {description && <p className="mt-1 max-w-2xl text-[13px] text-muted">{description}</p>}
        {children && <div className="mt-4">{children}</div>}
      </div>
      {(hint || action) && (
        <div className={cx('flex min-h-14 flex-wrap items-center justify-between gap-3 border-t px-5 py-3 sm:px-6',
          danger ? 'border-danger/25 bg-danger/[0.03]' : 'border-line bg-subtle')}>
          <p className="text-[13px] text-muted">{hint}</p>
          {action}
        </div>
      )}
    </section>
  );
}

function browserOf(ua: string, unknown: string) {
  const browser = /Edg\//.test(ua) ? 'Edge' : /OPR\//.test(ua) ? 'Opera' : /Firefox\//.test(ua) ? 'Firefox'
    : /Chrome\//.test(ua) ? 'Chrome' : /Safari\//.test(ua) ? 'Safari' : '';
  const os = /iPhone/.test(ua) ? 'iPhone' : /iPad/.test(ua) ? 'iPad' : /Android/.test(ua) ? 'Android'
    : /Mac OS X/.test(ua) ? 'macOS' : /Windows/.test(ua) ? 'Windows' : /CrOS/.test(ua) ? 'ChromeOS' : /Linux/.test(ua) ? 'Linux' : '';
  return { label: [browser, os].filter(Boolean).join(' · ') || unknown, mobile: /iPhone|Android|Mobile/.test(ua) };
}

function DiscordMark() {
  return (
    <svg viewBox="0 0 24 24" className="size-4" aria-hidden="true">
      <path fill="currentColor" d="M20.3 4.4A19.8 19.8 0 0 0 15.4 3l-.6 1.3a18.4 18.4 0 0 0-5.6 0L8.6 3a19.7 19.7 0 0 0-4.9 1.5C.6 9.1-.3 13.6.1 18a19.9 19.9 0 0 0 6 3l1.3-2a13 13 0 0 1-2-1l.5-.4a14.2 14.2 0 0 0 12.2 0l.5.4c-.6.4-1.3.7-2 1l1.3 2a19.8 19.8 0 0 0 6-3c.5-5.1-.8-9.6-3.6-13.6ZM8 15.3c-1.2 0-2.2-1.1-2.2-2.4S6.8 10.5 8 10.5s2.2 1.1 2.2 2.4-1 2.4-2.2 2.4Zm8 0c-1.2 0-2.2-1.1-2.2-2.4s1-2.4 2.2-2.4 2.2 1.1 2.2 2.4-1 2.4-2.2 2.4Z" />
    </svg>
  );
}

/** One line in a list inside a settings card: an icon, what it is, and its controls. */
function ItemRow({ icon, title, detail, children }: { icon: ReactNode; title: ReactNode; detail?: ReactNode; children?: ReactNode }) {
  return (
    <li className="flex flex-wrap items-center gap-3 px-4 py-3">
      <span className="flex size-9 shrink-0 items-center justify-center rounded-md border border-line bg-subtle text-muted">{icon}</span>
      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-center gap-2 text-[13px] font-medium">{title}</p>
        {detail && <p className="truncate text-xs text-muted">{detail}</p>}
      </div>
      {children && <div className="flex items-center gap-2">{children}</div>}
    </li>
  );
}

const WEBHOOK = /^https:\/\/(?:(?:ptb|canary)\.)?discord(?:app)?\.com\/api\/webhooks\/\d{5,25}\/[\w-]{20,100}$/;

function Switch({ checked, onChange, label, disabled }: { checked: boolean; onChange: (v: boolean) => void; label: string; disabled?: boolean }) {
  return (
    <button
      type="button" role="switch" aria-checked={checked} aria-label={label} disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cx('relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors disabled:cursor-not-allowed disabled:opacity-35',
        checked ? 'bg-fg' : 'bg-black/25')}
    >
      <span className={cx('size-4 rounded-full bg-white shadow-sm transition-transform', checked ? 'translate-x-[18px]' : 'translate-x-0.5')} />
    </button>
  );
}

type NotifyPatch = Parameters<typeof api.saveNotifications>[0];

/** Where notifications go, and which ones go where. Every change is saved right away. */
function NotificationSettings() {
  const { t, lang } = useI18n();
  const { me } = useMe();
  const [n, setN] = useState<Notifications>();
  const [editing, setEditing] = useState(false);
  const [webhook, setWebhook] = useState('');
  const [busy, setBusy] = useState<string | null>(null);
  const [note, setNote] = useState<{ text: string; bad?: boolean } | null>(null);
  useEffect(() => {
    api.notifications().then(setN, () => setNote({ text: t('common.error'), bad: true }));
  }, []);
  if (!n) return <Spinner />;

  const save = (patch: NotifyPatch, key: string, after?: () => void) => {
    setBusy(key);
    setNote(null);
    api.saveNotifications({ lang, ...patch }).then((x) => {
      setBusy(null);
      setN(x);
      after?.();
      setNote({ text: t('settings.saved') });
    }, (e) => {
      setBusy(null);
      setNote({ text: e instanceof ApiError && e.status === 400 ? t('notify.webhookInvalid') : t('common.error'), bad: true });
    });
  };
  const test = (channel: 'discord' | 'email') => {
    setBusy(`test-${channel}`);
    setNote(null);
    api.testNotification(channel).then(() => {
      setBusy(null);
      setNote({ text: t('notify.testSent', { where: channel === 'discord' ? 'Discord' : me.email }) });
    }, (e) => {
      setBusy(null);
      setNote({ text: t('notify.testFailed', { error: e instanceof Error ? e.message : '' }), bad: true });
    });
  };
  const badHook = webhook.trim() !== '' && !WEBHOOK.test(webhook.trim());
  const status = note ? <span className={note.bad ? 'text-danger' : 'text-ok'}>{note.text}</span> : null;
  const events: { key: 'approvals' | 'offline'; title: string; detail: string }[] = [
    { key: 'approvals', title: t('notify.approvals'), detail: t('notify.approvalsLead') },
    { key: 'offline', title: t('notify.offline'), detail: t('notify.offlineLead') },
  ];

  return (
    <div className="space-y-6">
      <SettingCard title={t('notify.where')} description={t('notify.lead')} hint={status ?? t('notify.hint')}>
        <ul className="divide-y divide-line rounded-md border border-line">
          <li className="px-4 py-3.5">
            <div className="flex flex-wrap items-center gap-3">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-md border border-line bg-subtle text-muted"><DiscordMark /></span>
              <div className="min-w-0 flex-1">
                <p className="text-[13px] font-medium">{t('notify.discord')}</p>
                <p className="truncate text-xs text-muted">
                  {editing ? t('notify.webhook') : n.discordWebhook ? <span className="font-mono">{n.discordWebhookHint}</span> : t('notify.discordNone')}
                </p>
              </div>
              {!editing && (
                <div className="flex gap-2">
                  {n.discordWebhook && <Button size="sm" onClick={() => test('discord')} busy={busy === 'test-discord'}>{t('notify.test')}</Button>}
                  <Button size="sm" onClick={() => { setWebhook(''); setEditing(true); }}>{n.discordWebhook ? t('notify.webhookChange') : t('notify.webhookAdd')}</Button>
                </div>
              )}
            </div>
            {editing && (
              <form
                className="mt-3 space-y-2 sm:pl-12"
                onSubmit={(e) => { e.preventDefault(); if (webhook.trim() && !badHook) save({ discordWebhook: webhook.trim() }, 'hook', () => setEditing(false)); }}
              >
                <p className="text-xs text-muted">{t('notify.discordLead')}</p>
                <Input autoFocus value={webhook} onChange={(e) => setWebhook(e.target.value)} placeholder="https://discord.com/api/webhooks/…" aria-label={t('notify.webhook')} className="font-mono text-xs" />
                {badHook && <p className="text-xs text-danger">{t('notify.webhookInvalid')}</p>}
                <div className="flex flex-wrap gap-2">
                  <Button type="submit" size="sm" variant="primary" busy={busy === 'hook'} disabled={!webhook.trim() || badHook}>{t('settings.save')}</Button>
                  <Button size="sm" onClick={() => setEditing(false)}>{t('server.cancel')}</Button>
                  {n.discordWebhook && (
                    <Button size="sm" variant="danger-outline" className="ml-auto" busy={busy === 'unhook'}
                      onClick={() => save({ discordWebhook: null }, 'unhook', () => setEditing(false))}>{t('notify.webhookRemove')}</Button>
                  )}
                </div>
              </form>
            )}
          </li>
          <li className="flex flex-wrap items-center gap-3 px-4 py-3.5">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-md border border-line bg-subtle text-muted"><Mail className="size-4" /></span>
            <div className="min-w-0 flex-1">
              <p className="text-[13px] font-medium">{t('notify.email')}</p>
              <p className="truncate text-xs text-muted">{me.email}</p>
            </div>
            <Button size="sm" onClick={() => test('email')} busy={busy === 'test-email'}>{t('notify.test')}</Button>
          </li>
        </ul>
      </SettingCard>

      <SettingCard title={t('notify.what')} description={t('notify.whatLead')}>
        <div className="overflow-hidden rounded-md border border-line">
          <div className="grid grid-cols-[1fr_72px_72px] items-center border-b border-line bg-subtle px-4 py-2 text-xs text-muted">
            <span />
            <span className="text-center">Discord</span>
            <span className="text-center">{t('notify.email')}</span>
          </div>
          {events.map((ev) => (
            <div key={ev.key} className="grid grid-cols-[1fr_72px_72px] items-center gap-y-1 border-b border-line px-4 py-3.5 last:border-b-0">
              <div className="min-w-0 pr-3">
                <p className="text-[13px] font-medium">{ev.title}</p>
                <p className="text-xs text-muted">{ev.detail}</p>
              </div>
              <span className="flex justify-center">
                <Switch
                  checked={n.discordWebhook && n.discord[ev.key]} disabled={!n.discordWebhook || !!busy}
                  label={`Discord: ${ev.title}`} onChange={(v) => save({ discord: { ...n.discord, [ev.key]: v } }, `d-${ev.key}`)}
                />
              </span>
              <span className="flex justify-center">
                <Switch
                  checked={n.email[ev.key]} disabled={!!busy}
                  label={`${t('notify.email')}: ${ev.title}`} onChange={(v) => save({ email: { ...n.email, [ev.key]: v } }, `e-${ev.key}`)}
                />
              </span>
            </div>
          ))}
        </div>
        {!n.discordWebhook && <p className="mt-2.5 text-xs text-muted">{t('notify.discordFirst')}</p>}
      </SettingCard>
    </div>
  );
}

/** Three steps: a code to the current address, the new address, a code to the new address. */
function EmailChangeDialog({ open, onClose, onDone }: { open: boolean; onClose: () => void; onDone: (email: string) => void }) {
  const { t } = useI18n();
  const { me, reload } = useMe();
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    if (open) {
      setStep(1); setCurrent(''); setNext(''); setCode(''); setError('');
    }
  }, [open]);
  const fail = (e: unknown) => {
    setBusy(false);
    setError(e instanceof ApiError && e.status === 400 ? t('email.badCode') : t('common.error'));
  };
  const go = (e?: React.FormEvent) => {
    e?.preventDefault();
    setError('');
    if (step === 1) {
      setBusy(true);
      api.auth.sendCurrentCode(me.email).then(() => { setBusy(false); setStep(2); }, fail);
    } else if (step === 2) {
      if (next.trim().toLowerCase() === me.email.toLowerCase()) {
        setError(t('email.same'));
        return;
      }
      setBusy(true);
      api.auth.requestEmailChange(next.trim(), current).then(() => { setBusy(false); setStep(3); }, fail);
    } else {
      setBusy(true);
      api.auth.changeEmail(next.trim(), code).then(() => {
        setBusy(false);
        reload();
        onDone(next.trim().toLowerCase());
      }, fail);
    }
  };
  const label = step === 1 ? t('email.send') : step === 2 ? t('email.next') : t('email.finish');
  const ready = step === 1 || (step === 2 ? current.length === 6 && /.+@.+\..+/.test(next) : code.length === 6);
  return (
    <Dialog open={open} onClose={onClose} title={t('email.title')} onConfirm={() => go()} confirmDisabled={!ready} confirmLabel={label} confirmVariant="primary" busy={busy}>
      <form onSubmit={go} className="space-y-4 pt-1">
        <ol className="flex gap-1.5" aria-hidden>
          {[1, 2, 3].map((n) => <li key={n} className={cx('h-1 flex-1 rounded-full', n <= step ? 'bg-fg' : 'bg-line')} />)}
        </ol>
        {step === 1 && <p>{t('email.step1', { email: me.email })}</p>}
        {step === 2 && (
          <>
            <label className="block text-[13px] font-medium text-fg">
              {t('email.currentCode', { email: me.email })}
              <Input autoFocus value={current} onChange={(e) => setCurrent(e.target.value.replace(/\D/g, ''))} inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required className="mt-1.5 text-center font-mono text-base tracking-[0.4em]" />
            </label>
            <label className="block text-[13px] font-medium text-fg">
              {t('email.newAddress')}
              <Input type="email" autoComplete="email" value={next} onChange={(e) => setNext(e.target.value)} required className="mt-1.5" />
            </label>
          </>
        )}
        {step === 3 && (
          <>
            <p>{t('email.step3', { email: next.trim() })}</p>
            <label className="block text-[13px] font-medium text-fg">
              {t('email.newCode')}
              <Input autoFocus value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required className="mt-1.5 text-center font-mono text-base tracking-[0.4em]" />
            </label>
          </>
        )}
        {error && <p className="text-[13px] text-danger">{error}{step > 1 && <> · <button type="button" className="underline" onClick={() => { setStep(1); setError(''); setCurrent(''); setCode(''); }}>{t('email.back')}</button></>}</p>}
        <button type="submit" hidden />
      </form>
    </Dialog>
  );
}

/** Passkeys of this account: add one from this browser, rename or remove them. */
function PasskeyCard() {
  const { t } = useI18n();
  const ago = useRelativeTime();
  const [list, reload] = useLoad(api.auth.passkeys);
  const [busy, setBusy] = useState<string | null>(null);
  const [note, setNote] = useState<{ text: string; bad?: boolean } | null>(null);
  const [removing, setRemoving] = useState<Passkey | null>(null);
  const supported = browserSupportsWebAuthn();
  const add = async () => {
    setBusy('add');
    setNote(null);
    try {
      const optionsJSON = await api.auth.passkeyRegisterOptions();
      const response = await startRegistration({ optionsJSON: optionsJSON as never });
      await api.auth.passkeyRegister(response, browserOf(navigator.userAgent, t('settings.unknownDevice')).label);
      setNote({ text: t('passkey.added') });
      reload();
    } catch (e) {
      const name = e instanceof Error ? e.name : '';
      if (name !== 'NotAllowedError' && name !== 'AbortError') {
        setNote({ text: name === 'InvalidStateError' ? t('passkey.already') : t('common.error'), bad: true });
      }
    }
    setBusy(null);
  };
  const remove = () => {
    if (!removing) return;
    setBusy(removing.id);
    api.auth.deletePasskey(removing.id).then(() => {
      setBusy(null);
      setRemoving(null);
      reload();
    }, () => {
      setBusy(null);
      setNote({ text: t('common.error'), bad: true });
    });
  };
  return (
    <SettingCard
      title={t('passkey.title')} description={t('passkey.lead')}
      hint={note ? <span className={note.bad ? 'text-danger' : 'text-ok'}>{note.text}</span> : supported ? t('passkey.hint') : t('passkey.unsupported')}
      action={<Button size="sm" variant="primary" onClick={add} busy={busy === 'add'} disabled={!supported}><Plus className="size-3.5" />{t('passkey.add')}</Button>}
    >
      {!list ? <Spinner /> : list.length === 0 ? (
        <p className="rounded-md border border-dashed border-line px-4 py-5 text-center text-[13px] text-muted">{t('passkey.none')}</p>
      ) : (
        <ul className="divide-y divide-line rounded-md border border-line">
          {list.map((k) => (
            <ItemRow key={k.id} icon={<KeyRound className="size-4" />} title={k.name || t('passkey.unnamed')}
              detail={[t('passkey.created', { when: ago(k.createdAt) }), k.backedUp ? t('passkey.synced') : null].filter(Boolean).join(' · ')}>
              <Button size="sm" onClick={() => setRemoving(k)}>{t('passkey.remove')}</Button>
            </ItemRow>
          ))}
        </ul>
      )}
      <Dialog
        open={!!removing} onClose={() => setRemoving(null)} onConfirm={remove} busy={!!removing && busy === removing.id}
        title={t('passkey.removeTitle')} confirmLabel={t('passkey.remove')}
      >
        <p>{t('passkey.removeBody', { name: removing?.name || t('passkey.unnamed') })}</p>
      </Dialog>
    </SettingCard>
  );
}

const SETTINGS_TABS = ['general', 'notifications', 'security', 'account'] as const;
type SettingsTab = typeof SETTINGS_TABS[number];

export function SettingsPage() {
  const { t, lang, setLang } = useI18n();
  const ago = useRelativeTime();
  const { me, reload } = useMe();
  const navigate = useNavigate();
  const params = useParams();
  const tab: SettingsTab = SETTINGS_TABS.includes(params.tab as SettingsTab) ? params.tab as SettingsTab : 'general';
  const [sessions, reloadSessions] = useLoad(api.sessions);
  const [emailDialog, setEmailDialog] = useState(false);
  const [emailChanged, setEmailChanged] = useState('');
  const [name, setName] = useState(me.name);
  const [saved, setSaved] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [typed, setTyped] = useState('');
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState('');

  // Old links to sections of the single page (such as #notify) open the matching tab.
  useEffect(() => {
    const old: Record<string, SettingsTab> = { notify: 'notifications', signin: 'security', sessions: 'security', data: 'account', delete: 'account' };
    const to = old[window.location.hash.slice(1)];
    if (to) navigate(`/dashboard/settings/${to}`, { replace: true });
  }, []);
  useEffect(() => setError(''), [tab]);

  const failed = () => {
    setBusy(null);
    setError(t('common.error'));
  };
  const saveName = () => {
    setBusy('name');
    setSaved(false);
    api.auth.updateName(name.trim()).then(() => {
      setBusy(null);
      setSaved(true);
      reload();
    }, failed);
  };
  const connect = (provider: Social) => {
    setBusy(provider);
    api.auth.linkSocial(provider, '/dashboard/settings/security').then((r) => window.location.assign(r.url), failed);
  };
  const disconnect = (provider: Social) => {
    setBusy(provider);
    api.auth.unlink(provider).then(() => {
      setBusy(null);
      reload();
    }, failed);
  };
  const signOutSession = (id: string) => {
    setBusy(id);
    api.signOutSession(id).then(() => {
      setBusy(null);
      reloadSessions();
    }, failed);
  };
  const signOutOthers = () => {
    setBusy('others');
    api.signOutOthers().then(() => {
      setBusy(null);
      reloadSessions();
    }, failed);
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
  const nameChanged = name.trim() !== me.name && name.trim().length > 0;

  return (
    <>
      <PageTitle title={t('settings.title')} description={t('settings.lead')} />
      <nav className="-mt-2 mb-8 flex max-w-3xl gap-1 overflow-x-auto overflow-y-hidden border-b border-line text-[13px] [scrollbar-width:none]" aria-label={t('settings.title')}>
        {SETTINGS_TABS.map((id) => (
          <Link
            key={id} to={id === 'general' ? '/dashboard/settings' : `/dashboard/settings/${id}`}
            aria-current={tab === id ? 'page' : undefined}
            className={cx('relative shrink-0 px-3 pt-1 pb-2.5 whitespace-nowrap',
              tab === id ? 'font-medium text-fg after:absolute after:inset-x-2 after:bottom-0 after:h-0.5 after:rounded-full after:bg-fg' : 'text-muted hover:text-fg')}
          >{t(`settings.tab.${id}`)}</Link>
        ))}
      </nav>
      {error && <div className="mb-6"><ErrorText>{error}</ErrorText></div>}

      <div className="max-w-3xl space-y-6">
        {tab === 'general' && (
          <>
            <SettingCard
              title={t('settings.name')} description={t('settings.nameLead')}
              hint={saved && !nameChanged ? <span className="text-ok">{t('settings.saved')}</span> : t('settings.nameHint')}
              action={<Button variant="primary" size="sm" onClick={saveName} busy={busy === 'name'} disabled={!nameChanged}>{t('settings.save')}</Button>}
            >
              <form onSubmit={(e) => { e.preventDefault(); if (nameChanged) saveName(); }} className="flex max-w-md items-center gap-3">
                <Avatar name={name || me.email} image={me.image} size={36} />
                <Input value={name} onChange={(e) => { setName(e.target.value); setSaved(false); }} maxLength={32} placeholder={me.email.split('@')[0]} aria-label={t('settings.name')} />
              </form>
            </SettingCard>

            <SettingCard
              title={t('settings.email')} description={t('settings.emailLead')}
              hint={emailChanged ? <span className="text-ok">{t('email.done', { email: emailChanged })}</span> : t('settings.emailHint')}
              action={<Button size="sm" onClick={() => setEmailDialog(true)}>{t('email.change')}</Button>}
            >
              <div className="flex max-w-md items-center gap-2 rounded-md border border-line bg-subtle px-3 py-2 text-sm">
                <Mail className="size-4 text-muted" />
                <span className="min-w-0 flex-1 truncate">{me.email}</span>
                <Badge><Check className="size-3" />{t('settings.verified')}</Badge>
              </div>
              <EmailChangeDialog open={emailDialog} onClose={() => setEmailDialog(false)} onDone={(email) => { setEmailDialog(false); setEmailChanged(email); }} />
            </SettingCard>

            <SettingCard
              title={t('settings.language')} description={t('settings.languageLead')} hint={t('settings.languageHint')}
              action={(
                <Select value={lang} onChange={(e) => setLang(e.target.value as Lang)} aria-label={t('settings.language')}>
                  {LANGS.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
                </Select>
              )}
            />
          </>
        )}

        {tab === 'notifications' && <NotificationSettings />}

        {tab === 'security' && (
          <>
            <PasskeyCard />
            <SettingCard title={t('settings.methods')} description={t('settings.methodsLead')} hint={t('settings.methodsHint')}>
              <ul className="divide-y divide-line rounded-md border border-line">
                <ItemRow icon={<Mail className="size-4" />} title={t('settings.emailCode')} detail={me.email}>
                  <Badge>{t('settings.enabled')}</Badge>
                </ItemRow>
                {me.social.map((p) => (
                  <ItemRow key={p} icon={<SocialIcon provider={p} />} title={SOCIAL_NAMES[p]} detail={t('settings.socialLead', { provider: SOCIAL_NAMES[p] })}>
                    {me.providers.includes(p) ? (
                      <>
                        <Badge>{t('settings.connected')}</Badge>
                        <Button size="sm" onClick={() => disconnect(p)} busy={busy === p}>{t('settings.disconnect')}</Button>
                      </>
                    ) : <Button size="sm" onClick={() => connect(p)} busy={busy === p}>{t('settings.connect')}</Button>}
                  </ItemRow>
                ))}
              </ul>
            </SettingCard>

            <SettingCard
              title={t('settings.sessions')} description={t('settings.sessionsLead')} hint={t('settings.sessionsHint')}
              action={(
                <Button size="sm" onClick={signOutOthers} busy={busy === 'others'} disabled={!sessions || sessions.length < 2}>
                  {t('settings.signOutOthers')}
                </Button>
              )}
            >
              {!sessions ? <Spinner /> : (
                <ul className="divide-y divide-line rounded-md border border-line">
                  {sessions.map((x) => {
                    const device = browserOf(x.userAgent, t('settings.unknownDevice'));
                    return (
                      <ItemRow
                        key={x.id}
                        icon={device.mobile ? <Smartphone className="size-4" /> : <Monitor className="size-4" />}
                        title={<>{device.label}{x.current && <Badge>{t('settings.thisDevice')}</Badge>}</>}
                        detail={[x.ip, t('settings.lastActive', { when: ago(x.lastActive) })].filter(Boolean).join(' · ')}
                      >
                        {!x.current && <Button size="sm" onClick={() => signOutSession(x.id)} busy={busy === x.id}>{t('settings.signOut')}</Button>}
                      </ItemRow>
                    );
                  })}
                </ul>
              )}
            </SettingCard>
          </>
        )}

        {tab === 'account' && (
          <>
            <SettingCard
              title={t('settings.export')} description={t('settings.exportLead')} hint={t('settings.exportHint')}
              action={<a href="/api/v1/export" download className={buttonClass('secondary', 'sm')}><Download className="size-3.5" />{t('settings.download')}</a>}
            />
            <SettingCard
              danger title={t('settings.delete')} description={t('settings.deleteBody')} hint={t('settings.deleteHint')}
              action={<Button size="sm" variant="danger" onClick={() => { setTyped(''); setDeleting(true); }}>{t('settings.delete')}</Button>}
            />
          </>
        )}
      </div>

      <Dialog
        open={deleting} onClose={() => setDeleting(false)} busy={busy === 'delete'}
        onConfirm={() => { if (confirmed) deleteAccount(); }} confirmDisabled={!confirmed}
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
