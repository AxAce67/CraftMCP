import { useEffect, useRef, useState } from 'react';
import { Archive, Cloud, History, ShieldAlert } from 'lucide-react';
import { api, ApiError, type LiveEvent, type LiveSignal } from '../api';
import { useI18n } from '../i18n';
import { useApprovals } from './layout';
import { AppIcon, Button, buttonClass, Card, cx, Dialog, Spinner } from './ui';

type Row = LiveEvent & { started: number };

type LiveListener = { event: (e: LiveEvent) => void; state: (connected: boolean) => void; signal?: (what: LiveSignal['what']) => void };
const listeners = new Set<LiveListener>();
let source: EventSource | null = null;
let liveConnected = false;
let closeTimer: ReturnType<typeof setTimeout> | undefined;
/** The latest calls, newest first, so a part of the page that starts listening later sees them too. */
let recent: Row[] = [];

function remember(list: Row[], e: LiveEvent): Row[] {
  const before = list.find((r) => r.id === e.id);
  const row: Row = { ...e, started: e.kind === 'start' ? e.at : before?.started ?? e.at - e.ms };
  return [row, ...list.filter((r) => r.id !== e.id)];
}

/** One stream of the AI's tool calls for the whole page, however many parts of it listen. */
function listen(l: LiveListener): () => void {
  clearTimeout(closeTimer);
  listeners.add(l);
  if (!source) {
    source = new EventSource('/api/v1/live');
    source.onopen = () => {
      liveConnected = true;
      listeners.forEach((x) => x.state(true));
    };
    source.onerror = () => {
      liveConnected = false;
      listeners.forEach((x) => x.state(false));
    };
    source.onmessage = (m) => {
      let e: LiveEvent | LiveSignal;
      try {
        e = JSON.parse(m.data);
      } catch {
        return;
      }
      if (e.kind === 'signal') {
        const what = e.what;
        listeners.forEach((x) => x.signal?.(what));
        return;
      }
      const call = e;
      recent = remember(recent, call).slice(0, 50);
      listeners.forEach((x) => x.event(call));
    };
  }
  l.state(liveConnected);
  return () => {
    listeners.delete(l);
    // Moving between pages should not drop and reopen the stream.
    if (listeners.size === 0) {
      closeTimer = setTimeout(() => {
        if (listeners.size > 0 || !source) return;
        source.close();
        source = null;
        liveConnected = false;
        recent = [];
      }, 5000);
    }
  };
}

/** The AI's tool calls as they happen, for the whole account or one server. */
export function useLive(server?: string): { rows: Row[]; connected: boolean } {
  const [rows, setRows] = useState<Row[]>([]);
  const [connected, setConnected] = useState(false);
  useEffect(() => {
    const mine = (r: LiveEvent) => !server || r.server === server;
    setRows(recent.filter(mine).slice(0, 8));
    return listen({
      state: setConnected,
      event: (e) => {
        if (mine(e)) setRows((list) => remember(list, e).slice(0, 8));
      },
    });
  }, [server]);
  return { rows, connected };
}

/** Calls `done` shortly after the AI finishes something (on one server, if given), to show it without reloading. */
export function useLiveDone(done: () => void, server?: string) {
  const latest = useRef(done);
  latest.current = done;
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const off = listen({
      state: () => {},
      event: (e) => {
        if (e.kind !== 'end' || (server && e.server !== server)) return;
        clearTimeout(timer);
        timer = setTimeout(() => latest.current(), 400);
      },
    });
    return () => {
      clearTimeout(timer);
      off();
    };
  }, [server]);
}

/**
 * Calls `changed` when the relay says the servers or the approvals changed, and when the stream reconnects, since
 * something may have changed while it was away. This is what keeps the dashboard current without reloading.
 */
export function useLiveSignal(what: LiveSignal['what'], changed: () => void) {
  const latest = useRef(changed);
  latest.current = changed;
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    let wasConnected: boolean | null = null;
    const soon = () => {
      clearTimeout(timer);
      timer = setTimeout(() => latest.current(), 250);
    };
    const off = listen({
      event: () => {},
      state: (connected) => {
        if (connected && wasConnected === false) soon();
        wasConnected = connected;
      },
      signal: (w) => {
        if (w === what) soon();
      },
    });
    return () => {
      clearTimeout(timer);
      off();
    };
  }, [what]);
}

/** What is running right now (on one server, if given): something the AI asked for, only what was started on the dashboard, or nothing. */
export function useAiWorking(server?: string): 'ai' | 'dashboard' | null {
  const { rows } = useLive(server);
  const running = rows.filter((r) => r.kind === 'start');
  if (running.length === 0) return null;
  // Calls made from the dashboard (world backups and restores) are named so by the relay.
  return running.some((r) => r.client !== 'Dashboard') ? 'ai' : 'dashboard';
}

function elapsed(ms: number) {
  return ms < 1000 ? `${ms} ms` : ms < 60_000 ? `${(ms / 1000).toFixed(1)} s` : `${Math.floor(ms / 60_000)} min ${Math.floor(ms / 1000) % 60} s`;
}

/** A small card listing what the AI is doing right now and what it just did. */
export function LivePanel({ server }: { server?: string }) {
  const { t } = useI18n();
  const { rows, connected } = useLive(server);
  const [now, setNow] = useState(Date.now());
  const running = rows.some((r) => r.kind === 'start');
  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(timer);
  }, [running]);
  return (
    <Card className="overflow-hidden">
      <div className="flex items-center gap-2.5 border-b border-line px-5 py-3">
        <span className="relative flex size-2">
          {connected && <span className="absolute inset-0 animate-ping rounded-full bg-ok/60" />}
          <span className={cx('relative size-2 rounded-full', connected ? 'bg-ok' : 'bg-line-strong')} />
        </span>
        <p className="text-[13px] font-medium">{t('live.title')}</p>
        <p className="ml-auto text-xs text-muted">{connected ? t('live.on') : t('live.off')}</p>
      </div>
      {rows.length === 0 ? (
        <p className="px-5 py-6 text-center text-[13px] text-muted">{t('live.empty')}</p>
      ) : (
        <ul className="divide-y divide-line">
          {rows.map((r) => (
            <li key={r.id} className={cx('flex items-center gap-3 px-5 py-2.5 text-[13px] transition-opacity', r.kind === 'end' && 'opacity-70')}>
              {r.kind === 'start'
                ? <span className="size-3.5 shrink-0 animate-spin rounded-full border-2 border-line border-t-fg" aria-label={t('live.running')} />
                : <span className={cx('mx-[3px] size-2 shrink-0 rounded-full', r.ok ? 'bg-ok' : 'bg-danger')} />}
              {!server && <span className="max-w-[140px] shrink-0 truncate font-medium">{r.server}</span>}
              <code className="min-w-0 truncate font-mono text-[12.5px]">{r.tool}</code>
              <span className="ml-auto flex shrink-0 items-center gap-2 text-muted">
                <AppIcon name={r.client} size={18} />
                <span className="hidden max-w-[140px] truncate sm:inline">{r.client}</span>
                <span className="w-16 text-right tabular-nums">{r.kind === 'start' ? elapsed(Math.max(0, now - r.started)) : elapsed(r.ms)}</span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

interface Backup { file: string; world: string; size: string; at: string; remote?: boolean }

/** Reads the text of list_world_backups. */
function parseBackups(text: string) {
  const backups: Backup[] = [];
  let remote = false;
  for (const line of text.split('\n')) {
    if (line.startsWith('Only in ')) remote = true;
    else if (line.startsWith('Free disk space:')) remote = false;
    const m = /^(\S+?)-(\d{8}-\d{6})\.zip\s+(\S+ [KMGT]?B)\s+(\d{4}-\d\d-\d\d \d\d:\d\d) UTC$/.exec(line.trim());
    if (m) backups.push({ file: `${m[1]}-${m[2]}.zip`, world: m[1], size: m[3], at: `${m[4].replace(' ', 'T')}:00Z`, remote });
  }
  backups.sort((a, b) => b.file.slice(-19).localeCompare(a.file.slice(-19)) || a.world.localeCompare(b.world));
  const storage = /^Copies are also kept in (\S+)$/m.exec(text)?.[1] ?? '';
  const free = /Free disk space: (.+)$/m.exec(text)?.[1] ?? '';
  const pending = /Waiting for the next start \(restore_world\):\n([\s\S]*?)(?:\n\n|$)/.exec(text)?.[1]?.trim() ?? '';
  const last = /Last restore, at the start of ([\s\S]*)$/.exec(text)?.[1]?.trim() ?? '';
  return { backups, free, pending, last, storage };
}

/** World backups of one server: back up now, put a world back (at the next start), cancel a planned restore. */
export function WorldBackups({ serverId, serverName }: { serverId: string; serverName: string }) {
  const { t, lang } = useI18n();
  const { approvals, reload: reloadApprovals } = useApprovals();
  const [data, setData] = useState<ReturnType<typeof parseBackups>>();
  const [busy, setBusy] = useState<string>('');
  const [note, setNote] = useState<{ text: string; detail?: string; bad?: boolean }>();
  const [restoring, setRestoring] = useState<Backup | null>(null);
  const load = () => {
    api.worlds(serverId, 'list_world_backups').then((r) => setData(parseBackups(r.text)), (e) =>
      setNote({ text: e instanceof ApiError && e.status === 400 ? t('worlds.unsupported') : t('common.error'), bad: true }));
  };
  useEffect(load, [serverId]);
  const run = (key: 'backup' | 'restore' | 'cancel', tool: 'backup_world' | 'restore_world' | 'cancel_world_restore', args: Record<string, string> = {}) => {
    setBusy(key);
    setNote(undefined);
    // the approval appears on the server a moment later; don't wait for the next poll
    if (key === 'restore') [1000, 2500].forEach((ms) => setTimeout(reloadApprovals, ms));
    api.worlds(serverId, tool, args).then((r) => {
      setNote(r.ok ? { text: t(`worlds.done.${key}`), detail: r.text }
        : r.text.startsWith('An admin did not approve') ? { text: t('worlds.denied'), bad: true }
        : (r.text.includes("mode, where the AI may only look") || r.text.includes('allowed-levels')) ? { text: t('worlds.notAllowed'), detail: r.text, bad: true }
        : { text: r.text, bad: true });
      load();
    }, () => setNote({ text: t('common.error'), bad: true })).finally(() => setBusy(''));
  };
  const waiting = busy === 'restore' ? approvals?.find((a) => a.server === serverName && a.summary.startsWith('restore_world')) : undefined;
  const [answering, setAnswering] = useState(false);
  const answer = (approve: boolean) => {
    if (!waiting) return;
    setAnswering(true);
    api.answerApproval(waiting.server, waiting.id, approve).finally(() => {
      setAnswering(false);
      reloadApprovals();
    });
  };

  return (
    <div className="space-y-3">
      {data?.pending && (
        <div className="flex flex-wrap items-start gap-3 rounded-lg border border-warn/30 bg-warn-soft px-4 py-3 text-[13px]">
          <History className="mt-0.5 size-4 shrink-0 text-warn" />
          <div className="min-w-0 flex-1">
            <p className="font-medium">{t('worlds.pending')}</p>
            <p className="mt-0.5 break-words text-muted">{data.pending}</p>
            <p className="mt-1 text-muted">{t('worlds.pendingHint')}</p>
          </div>
          <Button size="sm" busy={busy === 'cancel'} onClick={() => run('cancel', 'cancel_world_restore')}>{t('worlds.cancel')}</Button>
        </div>
      )}
      {waiting && (
        <div className="flex flex-wrap items-center gap-3 rounded-lg border border-warn/30 bg-warn-soft px-4 py-3 text-[13px]">
          <ShieldAlert className="size-4 shrink-0 text-warn" />
          <span className="min-w-0 flex-1">{t('worlds.waiting')}</span>
          <Button size="sm" disabled={answering} onClick={() => answer(false)}>{t('approvals.deny')}</Button>
          <Button size="sm" variant="primary" disabled={answering} onClick={() => answer(true)}>{t('approvals.approve')}</Button>
        </div>
      )}
      {note && (
        <div className={cx('rounded-lg border px-4 py-3 text-[13px]', note.bad ? 'border-danger/30 text-danger' : 'border-line bg-subtle')}>
          <p className="whitespace-pre-wrap">{note.text}</p>
          {note.detail && (
            <details className="mt-1.5 text-xs text-muted">
              <summary className="cursor-pointer select-none">{t('worlds.details')}</summary>
              <p className="mt-1.5 font-mono whitespace-pre-wrap">{note.detail}</p>
            </details>
          )}
        </div>
      )}
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-3">
          <p className="text-[13px] text-muted">
            {data?.free ? t('worlds.free', { size: data.free }) : '\u00a0'}
            {data?.storage && <span className="ml-3 inline-flex items-center gap-1"><Cloud className="size-3.5" />{t('worlds.storage', { where: data.storage })}</span>}
          </p>
          <Button size="sm" variant="primary" busy={busy === 'backup'} disabled={!!busy} onClick={() => run('backup', 'backup_world')}>
            <Archive className="size-3.5" />{t('worlds.backupNow')}
          </Button>
        </div>
        {!data ? <div className="px-5"><Spinner /></div> : data.backups.length === 0 ? (
          <p className="px-5 py-10 text-center text-[13px] text-muted">{t('worlds.none')}</p>
        ) : (
          <ul className="divide-y divide-line">
            {data.backups.map((b) => (
              <li key={b.file} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-5 py-3 text-[13px]">
                <span className="font-medium">{b.world}</span>
                <span className="text-muted tabular-nums">{new Date(b.at).toLocaleString(lang, { dateStyle: 'medium', timeStyle: 'short' })}</span>
                <span className="text-muted tabular-nums">{b.size}</span>
                {b.remote && <span className="inline-flex items-center gap-1 rounded border border-line px-1.5 py-0.5 text-xs text-muted"><Cloud className="size-3" />{t('worlds.remote')}</span>}
                <button onClick={() => setRestoring(b)} disabled={!!busy} className={cx(buttonClass('secondary', 'sm'), 'ml-auto')}>{t('worlds.restore')}</button>
              </li>
            ))}
          </ul>
        )}
      </Card>
      {data?.last && <p className="text-xs text-muted whitespace-pre-wrap">{t('worlds.last')} {data.last}</p>}
      <Dialog
        open={!!restoring} onClose={() => setRestoring(null)} confirmLabel={t('worlds.restore')}
        title={t('worlds.restoreTitle', { world: restoring?.world ?? '' })}
        onConfirm={() => {
          const b = restoring!;
          setRestoring(null);
          run('restore', 'restore_world', { backup: b.file });
        }}
      >
        <p>{t('worlds.restoreBody', { date: restoring ? new Date(restoring.at).toLocaleString(lang, { dateStyle: 'medium', timeStyle: 'short' }) : '' })}</p>
      </Dialog>
    </div>
  );
}
