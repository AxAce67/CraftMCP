import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router';
import { Activity, BookOpen, Bot, Check, ChevronDown, Languages, ShieldAlert, ChevronsUpDown, FolderClosed, Menu, Plus, Server, Settings, Settings2, X } from 'lucide-react';
import { api, ApiError, type Approval, type Me, type Project } from '../api';
import { LANGS, useI18n } from '../i18n';
import { Avatar, buttonClass, cx, LevelBadge, lift, Logo, Mark, Spinner, Wordmark } from './ui';
import type { BrandName } from './brands';

export const GITHUB = 'https://github.com/AxAce67/CraftMCP';
export const STATUS = 'https://status.aki.sh';

/** The language menu: the current language's code, and a list of all of them. */
function LanguageMenu() {
  const { lang, setLang, t } = useI18n();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === 'Escape' : !box.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', close);
    return () => {
      document.removeEventListener('mousedown', close);
      document.removeEventListener('keydown', close);
    };
  }, [open]);
  const current = LANGS.find((l) => l.id === lang)!;
  return (
    <div ref={box} className="relative">
      <button onClick={() => setOpen(!open)} aria-haspopup="menu" aria-expanded={open} aria-label={t('nav.language')}
        className="flex h-8 items-center gap-1.5 rounded-md border border-line px-2.5 font-mono text-[12px] tracking-[0.04em] text-muted hover:border-fg/30 hover:text-fg">
        <Languages className="size-3.5" />{current.code}<ChevronDown className={cx('size-3.5 transition-transform', open && 'rotate-180')} />
      </button>
      {open && (
        <div role="menu" className="absolute right-0 z-50 mt-2 w-52 rounded-lg border border-line bg-bg p-1 shadow-[0_8px_30px_rgba(0,0,0,0.08)]">
          {LANGS.map((l) => (
            <button key={l.id} role="menuitemradio" aria-checked={l.id === lang} lang={l.id}
              onClick={() => { setLang(l.id); setOpen(false); }}
              className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-[14px] text-fg hover:bg-subtle">
              <span>{l.name}</span>
              <span className="font-mono text-[11px] tracking-[0.06em] text-muted">{l.code}</span>
              {l.id === lang && <Check className="ml-auto size-4 text-fg" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/** Whether someone is signed in, for the header of public pages. */
function useSignedIn(): boolean | null {
  const [signedIn, setSignedIn] = useState<boolean | null>(null);
  useEffect(() => {
    api.me().then(() => setSignedIn(true), () => setSignedIn(false));
  }, []);
  return signedIn;
}

export function SiteHeader() {
  const { t } = useI18n();
  const signedIn = useSignedIn();
  const link = ({ isActive }: { isActive: boolean }) => cx('text-[13px] hover:text-fg', isActive ? 'text-fg' : 'text-muted');
  return (
    <header className="sticky top-0 z-20 border-b border-line bg-bg/95 backdrop-blur-sm">
      <div className="mx-auto flex h-14 max-w-[1120px] items-center gap-8 px-5 sm:px-8">
        <Link to="/" className="flex items-center"><Wordmark /></Link>
        <nav className="hidden items-center gap-6 sm:flex">
          <NavLink to="/docs" className={link}>{t('nav.docs')}</NavLink>
          <a href={GITHUB} className="text-[13px] text-muted hover:text-fg">{t('nav.github')}</a>
        </nav>
        <div className="ml-auto flex items-center gap-4">
          <LanguageMenu />
          {signedIn === null ? (
            // Until we know, keep the space so the header does not jump.
            <span className={cx(buttonClass('primary'), 'invisible')} aria-hidden>{t('nav.dashboard')}</span>
          ) : signedIn ? (
            <Link to="/dashboard" className={buttonClass('primary')}>{t('nav.dashboard')}</Link>
          ) : (
            <>
              <Link to="/login" className="text-[13px] text-muted hover:text-fg">{t('nav.signIn')}</Link>
              <Link to="/login?signup" className={buttonClass('primary')}>{t('nav.signUp')}</Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}

const GITHUB_PATH = 'M12 .3a12 12 0 0 0-3.8 23.38c.6.12.83-.26.83-.57L9 21.07c-3.34.72-4.04-1.61-4.04-1.61-.55-1.39-1.34-1.76-1.34-1.76-1.08-.74.09-.73.09-.73 1.2.09 1.83 1.24 1.83 1.24 1.07 1.83 2.8 1.3 3.49 1 .1-.78.42-1.31.76-1.6-2.67-.31-5.47-1.34-5.47-5.93 0-1.31.47-2.38 1.24-3.22-.14-.3-.54-1.52.1-3.18 0 0 1-.32 3.3 1.23a11.5 11.5 0 0 1 6 0c2.28-1.55 3.29-1.23 3.29-1.23.64 1.66.24 2.88.12 3.18a4.65 4.65 0 0 1 1.23 3.22c0 4.61-2.8 5.62-5.48 5.92.42.36.81 1.1.81 2.22l-.01 3.29c0 .31.2.69.82.57A12 12 0 0 0 12 .3';

export function SiteFooter() {
  const { t } = useI18n();
  const columns: { title: string; links: { label: string; to: string; external?: boolean }[] }[] = [
    { title: t('footer.product'), links: [
      { label: t('nav.docs'), to: '/docs' },
      { label: t('nav.dashboard'), to: '/dashboard' },
      { label: t('footer.status'), to: STATUS, external: true },
    ] },
    { title: t('footer.resources'), links: [
      { label: t('footer.source'), to: GITHUB, external: true },
      { label: t('footer.issues'), to: `${GITHUB}/issues`, external: true },
    ] },
    { title: t('footer.legal'), links: [
      { label: t('footer.terms'), to: '/terms' },
      { label: t('footer.privacy'), to: '/privacy' },
    ] },
  ];
  const link = 'text-[13.5px] leading-6 text-muted transition-colors hover:text-fg';
  return (
    <footer className="relative overflow-hidden border-t border-line bg-subtle">
      <div className="mx-auto grid max-w-[1120px] gap-10 px-5 pt-16 sm:px-8 md:grid-cols-[1fr_auto]">
        <div>
          <div className="flex h-6 items-center"><Wordmark /></div>
          <p className="mt-4 max-w-xs text-[13.5px] leading-6 text-muted">{t('footer.tagline')}</p>
          <a href={GITHUB} aria-label="GitHub" className="mt-5 inline-flex size-9 items-center justify-center rounded-md border border-line bg-card text-muted transition-colors hover:border-line-strong hover:text-fg">
            <svg viewBox="0 0 24 24" className="size-4" fill="currentColor" aria-hidden><path d={GITHUB_PATH} /></svg>
          </a>
        </div>
        <div className="grid grid-cols-2 gap-10 sm:grid-cols-3 sm:gap-16">
          {columns.map((c) => (
            <div key={c.title}>
              <p className="flex h-6 items-center font-mono text-[11px] font-medium tracking-[0.08em] text-fg/50 uppercase">{c.title}</p>
              <ul className="mt-4 space-y-2">
                {c.links.map((l) => (
                  <li key={l.label}>
                    {l.external ? <a href={l.to} className={link}>{l.label}</a> : <Link to={l.to} className={link}>{l.label}</Link>}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
      <div className="mx-auto mt-14 flex max-w-[1120px] flex-wrap items-center justify-between gap-3 px-5 text-[12px] text-muted sm:px-8">
        <span>© {new Date().getFullYear()} AxAce67 · MIT License</span>
        <span>{t('footer.notAffiliated')}</span>
      </div>
      <div aria-hidden className="pointer-events-none mx-auto mt-8 max-w-[1120px] px-5 select-none sm:px-8">
        <img src="/brand/logo.svg" alt="" className="-mb-[3.5%] w-full opacity-[0.07]" draggable={false} />
      </div>
    </footer>
  );
}

export function PublicLayout() {
  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader />
      <main className="flex-1"><Outlet /></main>
      <SiteFooter />
    </div>
  );
}

/** The picture beside the sign-in form: a piece of the console and the AI clients. */
function AuthAside() {
  const { t } = useI18n();
  const rows = [
    { name: 'survival', version: 'Paper 1.21.11', levels: ['read', 'modify'] },
    { name: 'lobby', version: 'Purpur 1.21.11', levels: ['read', 'modify', 'command'] },
  ];
  const marks: BrandName[] = ['claude', 'openai', 'gemini', 'cursor', 'vscode', 'copilot'];
  return (
    <aside className="relative hidden overflow-hidden border-l border-line bg-subtle lg:flex lg:items-center lg:justify-center">
      <div aria-hidden className="bg-blocks absolute inset-0 [mask-image:radial-gradient(ellipse_at_center,#000_20%,transparent_75%)]" />
      <div className="relative w-full max-w-[420px] px-8">
        <h2 className="text-[22px] leading-snug font-semibold tracking-[-0.02em]">{t('footer.tagline')}</h2>
        <div className={cx('mt-6 overflow-hidden rounded-lg border border-line-strong bg-card', lift)}>
          {rows.map((r) => (
            <div key={r.name} className="flex items-center justify-between gap-3 border-b border-line px-4 py-3 last:border-b-0">
              <div className="min-w-0">
                <p className="flex items-center gap-2 text-[13px] font-medium"><span className="size-1.5 rounded-full bg-ok" />{r.name}</p>
                <p className="mt-0.5 pl-3.5 text-xs text-muted">{r.version}</p>
              </div>
              <span className="flex gap-1">{r.levels.map((l) => <LevelBadge key={l} level={l} />)}</span>
            </div>
          ))}
        </div>
        <div className="mt-6 flex items-center gap-3 text-fg/55">
          {marks.map((m) => <Mark key={m} name={m} className="size-[18px]" />)}
        </div>
      </div>
    </aside>
  );
}

/** Sign-in, pairing and consent: the form on the left, a picture on the right on wide screens. */
export function AuthShell({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[minmax(0,1fr)_minmax(0,46%)]">
      <div className="flex min-h-dvh flex-col">
        <div className="flex h-14 items-center justify-between px-5 sm:px-8">
          <Link to="/" className="flex items-center"><Wordmark /></Link>
          <LanguageMenu />
        </div>
        <main className="flex flex-1 items-center justify-center px-5 pb-20">
          <div className="w-full max-w-[380px]">{children}</div>
        </main>
      </div>
      <AuthAside />
    </div>
  );
}

/** Sends signed-in accounts that have not finished the first-time setup there, then back here. */
export function useOnboardingGate(me?: Me | null) {
  const navigate = useNavigate();
  useEffect(() => {
    const check = (m: Me) => {
      if (!m.onboarded) {
        const here = window.location.pathname + window.location.search;
        navigate(`/welcome?next=${encodeURIComponent(here)}`, { replace: true });
      }
    };
    if (me) check(me);
    else if (me === undefined) api.me().then(check, () => {});
  }, [me]);
}

const MeContext = createContext<{ me: Me; reload: () => void } | null>(null);

export function useMe() {
  const c = useContext(MeContext);
  if (!c) throw new Error('useMe outside the dashboard');
  return c;
}

interface Projects {
  projects: Project[] | undefined;
  /** The project the dashboard shows; '' for all of them. */
  current: string;
  setCurrent: (id: string) => void;
  reload: () => void;
}

const ProjectContext = createContext<Projects | null>(null);
const ApprovalContext = createContext<{ approvals: Approval[] | undefined; reload: () => void } | null>(null);

export function useApprovals() {
  const c = useContext(ApprovalContext);
  if (!c) throw new Error('useApprovals outside the dashboard');
  return c;
}

/** Waiting approvals, checked every few seconds while the page is visible. */
function useApprovalState() {
  const [approvals, setApprovals] = useState<Approval[]>();
  const reload = () => {
    api.approvals().then(setApprovals, () => {});
  };
  useEffect(() => {
    reload();
    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') reload();
    }, 4000);
    return () => clearInterval(timer);
  }, []);
  return { approvals, reload };
}
const CURRENT = 'craftmcp.project';

export function useProjects() {
  const c = useContext(ProjectContext);
  if (!c) throw new Error('useProjects outside the dashboard');
  return c;
}

/** The last project chosen on the dashboard, for the pairing page to suggest. */
export function lastProject(): string {
  try {
    return localStorage.getItem(CURRENT) ?? '';
  } catch {
    return '';
  }
}

export function rememberProject(id: string) {
  try {
    localStorage.setItem(CURRENT, id);
  } catch {
    // private mode: remembered for this visit only
  }
}

function useProjectState(): Projects {
  const [projects, setProjects] = useState<Project[]>();
  const [current, setCurrentState] = useState(lastProject);
  const setCurrent = (id: string) => {
    setCurrentState(id);
    rememberProject(id);
  };
  const reload = () => {
    api.projects().then(setProjects, () => setProjects([]));
  };
  useEffect(reload, []);
  // A project deleted elsewhere falls back to all of them.
  const valid = !projects || current === '' || projects.some((p) => p.id === current) ? current : '';
  return { projects, current: valid, setCurrent, reload };
}

function useClickOutside(open: boolean, close: () => void) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) close();
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [open]);
  return ref;
}

const menu = 'absolute z-30 mt-1 rounded-md border border-line bg-card py-1 shadow-[0_8px_24px_-8px_rgba(0,0,0,0.18)]';

function ProjectSwitcher() {
  const { t } = useI18n();
  const navigate = useNavigate();
  const { projects, current, setCurrent } = useProjects();
  const [open, setOpen] = useState(false);
  const ref = useClickOutside(open, () => setOpen(false));
  const chosen = projects?.find((p) => p.id === current);
  const item = 'flex w-full items-center gap-2 px-3 py-1.5 text-left text-[13px] hover:bg-subtle';
  const pick = (id: string) => {
    setCurrent(id);
    setOpen(false);
    navigate('/dashboard');
  };
  return (
    <div ref={ref} className="relative min-w-0">
      <button
        onClick={() => setOpen(!open)}
        className="flex w-full items-center gap-2 rounded-md border border-line bg-card px-2 py-1.5 text-left hover:border-line-strong"
      >
        <span className="flex size-6 shrink-0 items-center justify-center rounded border border-line bg-subtle text-muted"><FolderClosed className="size-3.5" /></span>
        <span className="min-w-0 flex-1">
          <span className="block text-[11px] leading-tight text-muted">{t('project.field')}</span>
          <span className="block truncate text-[13px] leading-tight font-medium">{chosen?.name ?? t('project.all')}</span>
        </span>
        <ChevronsUpDown className="size-3.5 shrink-0 text-muted" />
      </button>
      {open && (
        <div className={cx(menu, 'left-0 w-full min-w-56')}>
          <button onClick={() => pick('')} className={item}>
            <span className="flex-1 truncate">{t('project.all')}</span>
            {current === '' && <Check className="size-3.5 text-fg" />}
          </button>
          {projects && projects.length > 0 && (
          <div className="mt-1 max-h-72 overflow-y-auto border-t border-line pt-1">
            {projects.map((p) => (
              <button key={p.id} onClick={() => pick(p.id)} className={item}>
                <span className="flex-1 truncate">{p.name}</span>
                <span className="text-xs text-muted tabular-nums">{p.servers}</span>
                <Check className={cx('size-3.5', p.id === current ? 'text-fg' : 'invisible')} />
              </button>
            ))}
          </div>
          )}
          <div className="mt-1 border-t border-line pt-1">
            <Link to="/dashboard/projects?new=1" onClick={() => setOpen(false)} className={cx(item, 'text-muted hover:text-fg')}><Plus className="size-3.5" />{t('project.new')}</Link>
            <Link to="/dashboard/projects" onClick={() => setOpen(false)} className={cx(item, 'text-muted hover:text-fg')}><Settings2 className="size-3.5" />{t('project.manage')}</Link>
          </div>
        </div>
      )}
    </div>
  );
}

function AccountMenu({ me }: { me: Me }) {
  const { t } = useI18n();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const ref = useClickOutside(open, () => setOpen(false));
  const signOut = async () => {
    await api.auth.signOut().catch(() => {});
    navigate('/');
  };
  const item = 'block w-full px-3 py-1.5 text-left text-[13px] hover:bg-subtle';
  return (
    <div ref={ref} className="relative">
      <button onClick={() => setOpen(!open)} className="flex w-full items-center gap-2 rounded-md p-1.5 text-left hover:bg-subtle">
        <Avatar name={me.name || me.email} image={me.image} size={26} />
        <span className="min-w-0 flex-1 truncate text-[13px]">{me.email}</span>
        <ChevronsUpDown className="size-3.5 shrink-0 text-muted" />
      </button>
      {open && (
        <div className={cx(menu, 'bottom-full left-0 mb-1 w-full min-w-56')}>
          <div className="border-b border-line px-3 pt-1.5 pb-2">
            <p className="truncate text-[13px] font-medium">{me.name || me.email.split('@')[0]}</p>
            <p className="truncate text-xs text-muted">{me.email}</p>
          </div>
          <div className="py-1">
            <Link to="/dashboard/settings" onClick={() => setOpen(false)} className={item}>{t('dash.settings')}</Link>
            <Link to="/docs" onClick={() => setOpen(false)} className={item}>{t('nav.docs')}</Link>
          </div>
          <div className="border-t border-line pt-1">
            <button onClick={signOut} className={item}>{t('dash.signOut')}</button>
          </div>
        </div>
      )}
    </div>
  );
}

/** The console: a sidebar with the project and the sections, and the page. On small screens the sidebar is a drawer. */
export function DashboardLayout() {
  const { t } = useI18n();
  const navigate = useNavigate();
  const location = useLocation();
  const [me, setMe] = useState<Me | null>(null);
  const projects = useProjectState();
  const approvalState = useApprovalState();
  const waiting = approvalState.approvals?.length ?? 0;
  const [drawer, setDrawer] = useState(false);

  useOnboardingGate(me);
  const load = () => api.me().then(setMe, (e) => {
    if (e instanceof ApiError && e.status === 401) {
      navigate(`/login?next=${encodeURIComponent(location.pathname + location.search)}`, { replace: true });
    }
  });
  useEffect(() => {
    load();
  }, []);
  useEffect(() => setDrawer(false), [location.pathname]);

  if (!me) return <div className="mx-auto max-w-[1120px] px-8"><Spinner /></div>;

  const sections = [
    { to: '/dashboard', label: t('dash.servers'), icon: Server, active: location.pathname === '/dashboard' || location.pathname.startsWith('/dashboard/servers') },
    { to: '/dashboard/approvals', label: t('dash.approvals'), icon: ShieldAlert, count: waiting },
    { to: '/dashboard/activity', label: t('dash.activity'), icon: Activity },
    { to: '/dashboard/apps', label: t('dash.apps'), icon: Bot },
  ];
  const item = (on: boolean) => cx('flex items-center gap-2.5 rounded-md px-2 py-1.5 text-[13px] transition-colors',
    on ? 'bg-black/[0.055] font-medium text-fg' : 'text-muted hover:bg-black/[0.035] hover:text-fg');

  const sidebar = (
    <div className="flex h-full flex-col gap-4 px-3 py-4">
      <div className="flex items-center justify-between px-1.5">
        <Link to="/" className="flex items-center text-fg"><Wordmark height={19} /></Link>
        <button onClick={() => setDrawer(false)} className="rounded p-1 text-muted hover:bg-subtle lg:hidden" aria-label="close"><X className="size-4" /></button>
      </div>
      <ProjectSwitcher />
      <nav className="flex flex-col gap-0.5">
        {sections.map((s) => (
          <NavLink key={s.to} to={s.to} end className={({ isActive }) => item(s.active ?? isActive)}>
            <s.icon className="size-4 shrink-0" strokeWidth={1.75} /><span className="flex-1">{s.label}</span>
            {'count' in s && s.count ? (
              <span className="min-w-5 rounded-full bg-warn px-1.5 text-center text-[11px] leading-5 font-semibold text-white tabular-nums">{s.count}</span>
            ) : null}
          </NavLink>
        ))}
      </nav>
      <div className="mt-auto flex flex-col gap-0.5">
        <NavLink to="/dashboard/projects" className={({ isActive }) => item(isActive)}><FolderClosed className="size-4" strokeWidth={1.75} />{t('project.manage')}</NavLink>
        <Link to="/docs" className={item(false)}><BookOpen className="size-4" strokeWidth={1.75} />{t('nav.docs')}</Link>
        <NavLink to="/dashboard/settings" className={({ isActive }) => item(isActive)}><Settings className="size-4" strokeWidth={1.75} />{t('dash.settings')}</NavLink>
        <div className="mt-2 border-t border-line pt-2"><AccountMenu me={me} /></div>
      </div>
    </div>
  );

  return (
    <MeContext.Provider value={{ me, reload: load }}>
      <ProjectContext.Provider value={projects}>
      <ApprovalContext.Provider value={approvalState}>
        <div className="min-h-dvh lg:pl-[248px]">
          <aside className="fixed inset-y-0 left-0 hidden w-[248px] border-r border-line bg-subtle lg:block">{sidebar}</aside>
          {drawer && (
            <div className="fixed inset-0 z-40 lg:hidden">
              <div className="absolute inset-0 bg-black/30" onClick={() => setDrawer(false)} />
              <aside className="absolute inset-y-0 left-0 w-[272px] max-w-[85vw] border-r border-line bg-subtle">{sidebar}</aside>
            </div>
          )}
          <header className="sticky top-0 z-20 flex h-12 items-center gap-3 border-b border-line bg-bg/95 px-4 backdrop-blur lg:hidden">
            <button onClick={() => setDrawer(true)} className="-ml-1 rounded p-1.5 text-fg hover:bg-subtle" aria-label="menu"><Menu className="size-4" /></button>
            <Link to="/" className="text-fg"><Logo size={20} /></Link>
            <span className="truncate text-[13px] font-medium">{projects.projects?.find((p) => p.id === projects.current)?.name ?? t('project.all')}</span>
            {waiting > 0 && (
              <Link to="/dashboard/approvals" className="ml-auto flex items-center gap-1.5 rounded-full bg-warn px-2 py-0.5 text-xs font-semibold text-white">
                <ShieldAlert className="size-3.5" />{waiting}
              </Link>
            )}
          </header>
          <main className="mx-auto max-w-[1080px] px-5 py-8 sm:px-8 lg:py-10">
            <Outlet />
          </main>
        </div>
      </ApprovalContext.Provider>
      </ProjectContext.Provider>
    </MeContext.Provider>
  );
}

export function PageTitle({ title, description, action }: { title: ReactNode; description?: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
      <div className="min-w-0">
        <h1 className="text-[22px] leading-tight font-semibold tracking-[-0.01em]">{title}</h1>
        {description && <p className="mt-1.5 max-w-2xl text-[13px] text-muted">{description}</p>}
      </div>
      {action && <div className="flex items-center gap-2">{action}</div>}
    </div>
  );
}
