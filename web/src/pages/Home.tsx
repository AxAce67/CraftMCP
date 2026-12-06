import { Fragment, useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import { ArrowRight, Check, FileArchive, Folder, Lock, X } from 'lucide-react';
import { useI18n } from '../i18n';
import { brands, type BrandName } from '../components/brands';
import { buttonClass, cx, LevelBadge, Logo, Rich, Status } from '../components/ui';

const wrap = 'mx-auto max-w-[1120px] px-5 sm:px-8';
const lift = 'shadow-[0_1px_2px_rgba(0,0,0,0.04),0_24px_48px_-28px_rgba(0,0,0,0.25)]';

function Mark({ name, className = 'size-5' }: { name: BrandName; className?: string }) {
  const b = brands[name];
  return (
    <svg viewBox={b.viewBox} className={cx('shrink-0', className)} aria-hidden="true">
      {b.paths.map((d, i) => <path key={i} d={d} fill="currentColor" fillRule={b.evenOdd ? 'evenodd' : undefined} clipRule={b.evenOdd ? 'evenodd' : undefined} />)}
    </svg>
  );
}

const clients: [BrandName, string][] = [
  ['claude', 'Claude'], ['openai', 'ChatGPT'], ['gemini', 'Gemini'], ['cursor', 'Cursor'], ['vscode', 'VS Code'],
  ['copilot', 'GitHub Copilot'], ['windsurf', 'Windsurf'], ['codex', 'Codex'], ['cline', 'Cline'],
];

/** The AI clients, drifting slowly from right to left. */
function ClientMarquee() {
  const { t } = useI18n();
  return (
    <section className="border-y border-line py-10">
      <p className="px-5 text-center text-[13px] text-muted">{t('home.clientsLead')}</p>
      <div className="marquee-wrap fade-x mx-auto mt-7 max-w-[1280px] overflow-hidden">
        <div className="marquee flex w-max">
          {[0, 1].map((copy) => (
            <div key={copy} aria-hidden={copy === 1} className="flex shrink-0 items-center gap-14 pr-14">
              {clients.map(([b, name]) => (
                <span key={name} className="flex items-center gap-2.5 text-[17px] font-semibold tracking-[-0.01em] whitespace-nowrap text-fg/75">
                  <Mark name={b} className="size-[22px]" />
                  {name}
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>
    </section>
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

/** A grey stage with faint dots, so the product pieces sit on something. */
function Stage({ children }: { children: ReactNode }) {
  return (
    <div className="relative rounded-xl border border-line bg-subtle p-5 sm:p-9">
      <div aria-hidden className="bg-dots absolute inset-0 rounded-xl [mask-image:radial-gradient(ellipse_at_center,#000_25%,transparent_80%)]" />
      <div className="relative">{children}</div>
    </div>
  );
}

/** One tool call, as the plugin answers it. */
function ToolPanel({ tool, target, ms, children }: { tool: string; target: string; ms: number; children: ReactNode }) {
  return (
    <div className={cx('overflow-hidden rounded-lg border border-line-strong bg-card', lift)}>
      <div className="flex h-10 items-center gap-2.5 border-b border-line px-4">
        <span className="rounded border border-line bg-subtle px-1.5 py-0.5 font-mono text-[11px] font-medium">{tool}</span>
        <span className="truncate font-mono text-[11px] text-muted">{target}</span>
        <span className="ml-auto flex shrink-0 items-center gap-1 font-mono text-[11px] text-ok"><Check className="size-3" />{ms} ms</span>
      </div>
      {children}
    </div>
  );
}

function StatusVisual() {
  const { t } = useI18n();
  const stats = [['TPS', '14.2', 'text-warn'], ['MSPT', '70.4 ms', 'text-warn'], ['Memory', '5.1 / 8 GB', ''], ['Players', '23', '']];
  return (
    <Stage>
      <ToolPanel tool="server_status" target="survival" ms={41}>
        <div className="grid grid-cols-2 sm:grid-cols-4">
          {stats.map(([k, v, tone]) => (
            <div key={k} className="border-line px-4 py-3 not-last:border-r max-sm:nth-2:border-r-0 max-sm:nth-[-n+2]:border-b">
              <p className="text-[11px] text-muted">{k}</p>
              <p className={cx('mt-0.5 font-mono text-[15px] font-medium tabular-nums', tone)}>{v}</p>
            </div>
          ))}
        </div>
      </ToolPanel>
      <div className="mt-3 sm:ml-10">
        <ToolPanel tool="read_logs" target="level=WARN" ms={18}>
          <div className="px-4 py-3 font-mono text-[11.5px] leading-[1.75]">
            <p className="text-danger">[09:41:12 ERROR] [ClearLag] Could not load config.yml</p>
            <p className="pl-4 text-danger/75">while scanning a simple key, line 14, column 3</p>
            <p className="text-warn">[09:41:30 WARN] Can't keep up! Is the server overloaded?</p>
          </div>
        </ToolPanel>
      </div>
      <div className={cx('relative mt-3 flex gap-3 rounded-lg border border-line-strong bg-card p-3.5 sm:mr-14', lift)}>
        <span className="flex size-7 shrink-0 items-center justify-center rounded-md bg-[#f6ece6] text-[#c96442]"><Mark name="claude" className="size-4" /></span>
        <p className="text-[13px] leading-relaxed">{t('home.x.status.note')}</p>
      </div>
    </Stage>
  );
}

function DiffVisual() {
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
    <Stage>
      <div className="relative">
        <span className={cx('absolute -top-3 right-4 z-10 flex items-center gap-1.5 rounded-md border border-line-strong bg-card px-2 py-1 text-[11px] font-medium', lift)}>
          <Check className="size-3 text-ok" />{t('home.x.files.note')}
        </span>
        <ToolPanel tool="write_file" target="plugins/ClearLag/config.yml" ms={63}>
          <div className="py-2 font-mono text-[12px] leading-[1.8]">
            {lines.map(([sign, text], i) => (
              <div key={i} className={cx('flex px-4', sign === '+' && 'bg-[#eaf6ee] text-[#17663a]', sign === '-' && 'bg-[#fcefee] text-[#a3322b]')}>
                <span className="w-6 shrink-0 text-right pr-3 text-muted/70 select-none">{i + 12}</span>
                <span className="w-4 shrink-0 opacity-60 select-none">{sign}</span>
                <span className="whitespace-pre">{text}</span>
              </div>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 border-t border-line bg-subtle px-4 py-2.5 text-xs text-muted">
            <span className="size-1.5 rounded-full bg-ok" />
            {t('home.x.backup')}
            <code className="font-mono text-fg/80">config.yml.2026-12-06T09-42.bak</code>
          </div>
        </ToolPanel>
      </div>
      <p className="mt-3 text-right font-mono text-[11px] text-muted">↩ {t('home.x.files.undo')}</p>
    </Stage>
  );
}

/** A small blocky landscape drawn for this page, behind the game chat. */
function Landscape() {
  return (
    <svg viewBox="0 0 160 100" preserveAspectRatio="xMidYMax slice" shapeRendering="crispEdges" className="absolute inset-0 size-full" aria-hidden>
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#7fa9f0" /><stop offset="1" stopColor="#c4d9fb" /></linearGradient>
      </defs>
      <rect width="160" height="100" fill="url(#sky)" />
      <rect x="122" y="10" width="12" height="12" fill="#fff4bf" />
      <g fill="#fff" opacity="0.9">
        <rect x="16" y="14" width="26" height="5" /><rect x="22" y="10" width="12" height="4" />
        <rect x="70" y="22" width="30" height="5" /><rect x="78" y="18" width="14" height="4" />
      </g>
      <path d="M0 60h12v-4h14v-4h16v4h14v-6h18v4h20v-6h16v6h22v4h28v42H0z" fill="#8bbd73" />
      <path d="M0 70h20v-2h30v2h24v-3h28v3h22v-2h36v32H0z" fill="#5c9a37" />
      <rect y="74" width="160" height="26" fill="#83603f" />
      <g fill="#6d4f33"><rect x="10" y="80" width="3" height="3" /><rect x="44" y="86" width="3" height="3" /><rect x="90" y="79" width="3" height="3" /><rect x="128" y="88" width="3" height="3" /><rect x="66" y="93" width="3" height="3" /></g>
      <rect x="138" y="50" width="4" height="20" fill="#6b4a2b" />
      <rect x="130" y="36" width="20" height="16" fill="#3f7d2a" /><rect x="134" y="32" width="12" height="4" fill="#3f7d2a" />
    </svg>
  );
}

/** The in-game approval, drawn like the Minecraft chat. */
function ChatVisual() {
  const { t } = useI18n();
  const shadow = '[text-shadow:1px_1px_0_rgba(0,0,0,0.55)]';
  return (
    <div className={cx('relative aspect-[16/11] overflow-hidden rounded-xl border border-line-strong', lift)}>
      <Landscape />
      <div aria-hidden className="absolute top-1/2 left-1/2 size-3 -translate-1/2 text-white/80"><span className="absolute top-1/2 left-0 h-px w-full bg-current" /><span className="absolute top-0 left-1/2 h-full w-px bg-current" /></div>
      <div className={cx('absolute bottom-14 left-3 max-w-[calc(100%-24px)] space-y-px font-mono text-[12px] leading-[1.6] text-white sm:text-[12.5px]', shadow)}>
        <p className="bg-black/40 px-2 py-0.5"><span>&lt;Alex&gt;</span> {t('home.x.chat.say')}</p>
        <div className="bg-black/55 px-2 py-1">
          <p><span className="text-[#55ff55]">[CraftMCP]</span> {t('home.x.chat.request', { app: 'Claude' })}</p>
          <p className="text-[#ffff55]">/op Steve</p>
          <p>
            <span className="font-semibold text-[#55ff55] underline underline-offset-2">{t('home.x.chat.approve')}</span>{' '}
            <span className="font-semibold text-[#ff5555]">{t('home.x.chat.deny')}</span>
          </p>
        </div>
        <p className="bg-black/40 px-2 py-0.5"><span className="text-[#55ff55]">[CraftMCP]</span> <span className="text-[#dddddd]">{t('home.x.chat.done')}</span></p>
      </div>
      <div aria-hidden className="absolute bottom-3 left-1/2 flex -translate-x-1/2 gap-px rounded-[2px] border-2 border-black/40 bg-black/25">
        {Array.from({ length: 9 }, (_, i) => <span key={i} className={cx('size-6 border-2', i === 0 ? 'border-white/90' : 'border-[#8b8b8b]/60')} />)}
      </div>
    </div>
  );
}

function Showcase({ tools, title, body, visual, flip }: { tools: string; title: string; body: string; visual: ReactNode; flip?: boolean }) {
  return (
    <div className={cx('grid items-center gap-10 lg:gap-16', flip ? 'lg:grid-cols-[7fr_5fr]' : 'lg:grid-cols-[5fr_7fr]')}>
      <div className={cx(flip && 'lg:order-2')}>
        <p className="font-mono text-[12px] text-accent">{tools}</p>
        <h3 className="mt-3 text-[24px] leading-snug font-semibold tracking-[-0.02em]">{title}</h3>
        <p className="mt-3 text-[15px] leading-relaxed text-muted">{body}</p>
      </div>
      <div className={cx('min-w-0', flip && 'lg:order-1')}>{visual}</div>
    </div>
  );
}

/** A line between two boxes, with data moving along it. */
function Wire({ label, reverse }: { label: string; reverse?: boolean }) {
  const line = { stroke: 'var(--fg)', strokeOpacity: 0.4, strokeWidth: 1.5, vectorEffect: 'non-scaling-stroke' as const, className: reverse ? 'flow-rev' : 'flow' };
  return (
    <div className="flex flex-col items-center justify-center gap-2 md:px-1">
      <span className="rounded border border-line bg-card px-1.5 py-0.5 font-mono text-[10.5px] whitespace-nowrap text-muted">{label}</span>
      <svg viewBox="0 0 100 8" preserveAspectRatio="none" className="hidden h-2 w-full md:block" aria-hidden><line x1="0" y1="4" x2="100" y2="4" {...line} /></svg>
      <svg viewBox="0 0 8 100" preserveAspectRatio="none" className="h-8 w-2 md:hidden" aria-hidden><line x1="4" y1="0" x2="4" y2="100" {...line} /></svg>
    </div>
  );
}

/** AI client → CraftMCP ← your server. */
function Diagram() {
  const { t } = useI18n();
  const node = cx('rounded-lg border border-line-strong bg-card p-4', lift);
  return (
    <div className="relative overflow-hidden rounded-xl border border-line bg-card">
      <div aria-hidden className="bg-dots absolute inset-0" />
      <div className="relative grid items-center p-6 sm:p-10 md:grid-cols-[1fr_minmax(96px,140px)_1fr_minmax(96px,140px)_1fr]">
        <div className={node}>
          <p className="text-[13px] font-semibold">{t('home.how.ai')}</p>
          <p className="mt-0.5 text-xs text-muted">{t('home.how.ai.sub')}</p>
          <div className="mt-3 flex gap-1.5">
            {(['claude', 'openai', 'cursor', 'gemini', 'vscode'] as BrandName[]).map((b) => (
              <span key={b} className="flex size-8 items-center justify-center rounded-md border border-line bg-subtle text-fg/80"><Mark name={b} className="size-4" /></span>
            ))}
          </div>
        </div>
        <Wire label={t('home.how.mcp')} />
        <div className={cx('rounded-lg border border-fg bg-fg p-4 text-bg', lift)}>
          <div className="flex items-center gap-2.5">
            <span className="rounded-md bg-bg p-1 text-fg"><Logo size={22} /></span>
            <div>
              <p className="text-[13px] font-semibold">{t('home.how.relay')}</p>
              <p className="font-mono text-[11px] text-bg/65">{t('home.how.relay.sub')}</p>
            </div>
          </div>
          <div className="mt-3 flex flex-wrap gap-1.5 font-mono text-[10.5px] text-bg/75">
            <span className="rounded border border-bg/20 px-1.5 py-0.5">OAuth</span>
            <span className="rounded border border-bg/20 px-1.5 py-0.5">audit log</span>
            <span className="rounded border border-bg/20 px-1.5 py-0.5">levels</span>
          </div>
        </div>
        <Wire label={t('home.how.ws')} reverse />
        <div className={node}>
          <p className="text-[13px] font-semibold">{t('home.how.server')}</p>
          <p className="mt-0.5 text-xs text-muted">{t('home.how.server.sub')}</p>
          <div className="mt-3 space-y-1 font-mono text-[11.5px]">
            {['survival', 'lobby'].map((s) => <p key={s} className="flex items-center gap-2"><span className="size-1.5 rounded-full bg-ok" />{s}</p>)}
          </div>
          <p className="mt-3 flex items-center gap-1.5 border-t border-line pt-2.5 text-[11.5px] text-muted"><Lock className="size-3" />{t('home.how.noPorts')}</p>
        </div>
      </div>
    </div>
  );
}

function StepCard({ n, title, body, visual }: { n: number; title: string; body: string; visual: ReactNode }) {
  return (
    <li className="flex flex-col overflow-hidden rounded-lg border border-line bg-card">
      <div className="flex h-[136px] items-center border-b border-line bg-subtle px-5">{visual}</div>
      <div className="p-5">
        <h3 className="text-[14px] font-semibold"><span className="mr-1.5 text-muted">{n}.</span>{title}</h3>
        <p className="mt-1 text-[13px] text-muted"><Rich text={body} /></p>
      </div>
    </li>
  );
}

function Steps() {
  const { t } = useI18n();
  const mcpUrl = `${location.origin}/mcp`;
  const file = (icon: ReactNode, name: string, depth: number, on?: boolean) => (
    <p className={cx('flex items-center gap-1.5 rounded px-1.5 py-0.5', on && 'border border-line-strong bg-card font-medium text-fg shadow-sm')} style={{ marginLeft: depth * 14 }}>
      {icon}{name}
    </p>
  );
  return (
    <ol className="grid gap-4 md:grid-cols-3">
      <StepCard n={1} title={t('home.steps.1.title')} body={t('home.steps.1.body')} visual={
        <div className="w-full font-mono text-[12px] text-muted">
          {file(<Folder className="size-3.5" />, 'server', 0)}
          {file(<Folder className="size-3.5" />, 'plugins', 1)}
          {file(<FileArchive className="size-3.5" />, 'CraftMCP.jar', 2, true)}
          {file(<FileArchive className="size-3.5" />, 'EssentialsX.jar', 2)}
        </div>
      } />
      <StepCard n={2} title={t('home.steps.2.title')} body={t('home.steps.2.body')} visual={
        <div className="w-full rounded-md bg-[#161616] px-3 py-2.5 font-mono text-[11.5px] leading-[1.7] text-[#e8e8e8]">
          <p><span className="text-[#888]">&gt;</span> craftmcp pair</p>
          <p className="truncate"><span className="text-[#55ff55]">[CraftMCP]</span> {t('home.steps.2.reply')}</p>
          <p className="truncate text-[#7fb0ff] underline underline-offset-2">{location.host}/pair?code=K7P4QX</p>
        </div>
      } />
      <StepCard n={3} title={t('home.steps.3.title')} body={t('home.steps.3.body')} visual={
        <div className="w-full">
          <code className="block truncate rounded-md border border-line-strong bg-card px-2.5 py-2 font-mono text-[12px]">{mcpUrl}</code>
          <div className="mt-3 flex gap-2.5 text-fg/60">
            {(['claude', 'openai', 'gemini', 'cursor', 'vscode', 'copilot'] as BrandName[]).map((b) => <Mark key={b} name={b} className="size-4" />)}
          </div>
        </div>
      } />
    </ol>
  );
}

type Level = 'read' | 'modify' | 'command' | 'dangerous';
const LEVELS: Level[] = ['read', 'modify', 'command', 'dangerous'];
const TOOLS: [string, Level][] = [
  ['server_status', 'read'], ['read_logs', 'read'], ['list_players', 'read'], ['read_file', 'read'],
  ['write_file', 'modify'], ['restore_backup', 'modify'], ['run_command', 'command'], ['run_command  op / stop / ban', 'dangerous'],
];

/** Try the levels: switch them on and off and see what the AI may use. */
function LevelPlayground() {
  const { t } = useI18n();
  const [on, setOn] = useState<Record<Level, boolean>>({ read: true, modify: true, command: false, dangerous: false });
  const allowed = LEVELS.filter((l) => on[l]);
  const available = (l: Level) => on[l] && (l !== 'dangerous' || on.command);
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="space-y-2">
        {LEVELS.map((l, i) => (
          <button
            key={l}
            onClick={() => setOn((s) => ({ ...s, [l]: !s[l] }))}
            aria-pressed={on[l]}
            className={cx('flex w-full items-center gap-4 rounded-lg border px-4 py-3.5 text-left transition-colors',
              on[l] ? cx('border-line-strong bg-card', lift) : 'border-line bg-subtle hover:bg-card')}
          >
            <span className={cx('relative h-5 w-9 shrink-0 rounded-full transition-colors', on[l] ? 'bg-fg' : 'bg-line-strong')}>
              <span className={cx('absolute top-0.5 size-4 rounded-full bg-white shadow-sm transition-all', on[l] ? 'left-[18px]' : 'left-0.5')} />
            </span>
            <span className="min-w-0 flex-1">
              <LevelBadge level={l} />
              <span className={cx('mt-1 block text-[13px]', on[l] ? 'text-fg' : 'text-muted')}>{t(`home.levels.${l}`)}</span>
            </span>
            <span className="flex shrink-0 gap-0.5" aria-hidden>
              {[0, 1, 2, 3].map((k) => (
                <span key={k} className={cx('h-3.5 w-1 rounded-full', k <= i ? (i === 3 ? 'bg-danger' : i === 2 ? 'bg-warn' : 'bg-fg/50') : 'bg-line')} />
              ))}
            </span>
          </button>
        ))}
        <p className="pt-1 text-xs text-muted">{t('home.levels.try')}</p>
      </div>
      <div className={cx('self-start overflow-hidden rounded-lg border border-line-strong bg-card', lift)}>
        <div className="flex h-10 items-center border-b border-line px-4 font-mono text-[11px] text-muted">plugins/CraftMCP/config.yml</div>
        <pre className="border-b border-line bg-subtle px-4 py-3 font-mono text-[12.5px]">
          <span className="text-accent">allowed-levels</span>: [{allowed.join(', ')}]
        </pre>
        <p className="px-4 pt-3 pb-1 text-[11px] font-medium text-muted">{t('home.levels.tools')}</p>
        <ul className="px-4 pb-3">
          {TOOLS.map(([name, l]) => {
            const ok = available(l);
            return (
              <li key={name} className="flex items-center justify-between gap-3 border-b border-line py-1.5 font-mono text-[12px] last:border-0">
                <span className={cx('whitespace-pre', ok ? 'text-fg' : 'text-muted/70 line-through')}>{name}</span>
                <span className={cx('flex items-center gap-1 font-sans text-[11.5px] whitespace-nowrap', !ok ? 'text-muted' : l === 'dangerous' ? 'text-warn' : 'text-ok')}>
                  {ok ? <Check className="size-3" /> : <X className="size-3" />}
                  {!ok ? t('home.levels.toolOff') : l === 'dangerous' ? t('home.levels.toolApprove') : t('home.levels.toolOn')}
                </span>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}

function SafetyGrid() {
  const { t } = useI18n();
  const mini = 'mt-4 rounded-md border border-line bg-subtle px-3 py-2 font-mono text-[11px] leading-[1.7]';
  const cells: { k: 'scope' | 'secrets' | 'audit' | 'revoke'; visual: ReactNode }[] = [
    { k: 'scope', visual: (
      <div className={mini}>
        <p className="flex items-center gap-1.5 truncate"><Check className="size-3 shrink-0 text-ok" />plugins/ClearLag/config.yml</p>
        <p className="flex items-center gap-1.5 truncate text-muted"><X className="size-3 shrink-0 text-danger" />world/region/r.0.0.mca <span className="text-danger">{t('home.s.scope.denied')}</span></p>
      </div>
    ) },
    { k: 'secrets', visual: (
      <div className={mini}>
        <p><span className="text-accent">password</span>: <span className="tracking-widest text-muted">••••••••</span></p>
        <p><span className="text-accent">webhook</span>: <span className="tracking-widest text-muted">••••••••</span></p>
      </div>
    ) },
    { k: 'audit', visual: (
      <div className={mini}>
        <p className="truncate"><span className="text-muted">09:42</span> Claude <span className="text-accent">write_file</span></p>
        <p className="truncate"><span className="text-muted">09:41</span> Claude <span className="text-accent">read_logs</span></p>
      </div>
    ) },
    { k: 'revoke', visual: (
      <div className={cx(mini, 'flex items-center justify-between font-sans')}>
        <span className="flex items-center gap-2 text-[12px]"><Mark name="claude" className="size-3.5 text-[#c96442]" />Claude</span>
        <span className="rounded border border-line-strong bg-card px-2 py-0.5 text-[11px] font-medium text-danger">{t('home.s.revoke.btn')}</span>
      </div>
    ) },
  ];
  return (
    <div className="grid gap-px overflow-hidden rounded-lg border border-line bg-line sm:grid-cols-2 lg:grid-cols-4">
      {cells.map(({ k, visual }) => (
        <div key={k} className="flex flex-col bg-card p-5">
          <p className="text-[13px] font-semibold">{t(`home.s.${k}.title`)}</p>
          <p className="mt-1 text-[13px] text-muted">{t(`home.s.${k}`)}</p>
          <div className="mt-auto">{visual}</div>
        </div>
      ))}
    </div>
  );
}

function Heading({ title, lead, center }: { title: string; lead?: string; center?: boolean }) {
  return (
    <div className={cx('max-w-2xl', center && 'mx-auto text-center')}>
      <h2 className="text-[30px] leading-tight font-semibold tracking-[-0.025em]">{title}</h2>
      {lead && <p className="mt-3 text-[15px] leading-relaxed text-muted"><Rich text={lead} /></p>}
    </div>
  );
}

function Lines({ text }: { text: string }) {
  return <>{text.split('\n').map((line, i) => <Fragment key={i}>{i > 0 && <br className="hidden sm:block" />}{line}</Fragment>)}</>;
}

export default function Home() {
  const { t } = useI18n();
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

      <ClientMarquee />

      <section>
        <div className={cx(wrap, 'space-y-28 py-24')}>
          <Showcase tools="server_status · read_logs" title={t('home.x.status.title')} body={t('home.x.status.body')} visual={<StatusVisual />} />
          <Showcase flip tools="write_file · restore_backup" title={t('home.x.files.title')} body={t('home.x.files.body')} visual={<DiffVisual />} />
          <Showcase tools="run_command" title={t('home.x.approve.title')} body={t('home.x.approve.body')} visual={<ChatVisual />} />
        </div>
      </section>

      <section className="border-t border-line bg-subtle">
        <div className={cx(wrap, 'py-24')}>
          <Heading center title={t('home.how.title')} lead={t('home.how.lead')} />
          <div className="mt-12"><Diagram /></div>
          <div className="mt-4"><Steps /></div>
        </div>
      </section>

      <section className="border-t border-line">
        <div className={cx(wrap, 'py-24')}>
          <Heading title={t('home.levels.title')} lead={t('home.levels.lead')} />
          <div className="mt-10"><LevelPlayground /></div>
          <div className="mt-6"><SafetyGrid /></div>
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
