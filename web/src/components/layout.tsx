import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router';
import { Activity, AppWindow, BookOpen, LayoutGrid, LogOut, Menu, Settings, X } from 'lucide-react';
import { api, ApiError, type Me } from '../api';
import { useI18n } from '../i18n';
import { Avatar, buttonClass, cx, GithubIcon, Spinner, Wordmark } from './ui';

export const GITHUB = 'https://github.com/AxAce67/CraftMCP';
export const STATUS = 'https://status.aki.sh';

function LanguageToggle() {
  const { lang, setLang, t } = useI18n();
  return (
    <button onClick={() => setLang(lang === 'ja' ? 'en' : 'ja')} className="text-sm text-muted transition hover:text-fg">
      {t('nav.language')}
    </button>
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
  return (
    <header className="sticky top-0 z-20 border-b border-line/70 bg-bg/80 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link to="/"><Wordmark /></Link>
        <nav className="flex items-center gap-5">
          <Link to="/docs" className="hidden text-sm text-muted transition hover:text-fg sm:block">{t('nav.docs')}</Link>
          <a href={GITHUB} className="hidden text-sm text-muted transition hover:text-fg sm:block">{t('nav.github')}</a>
          <LanguageToggle />
          {signedIn
            ? <Link to="/dashboard" className={buttonClass('secondary')}>{t('nav.dashboard')}</Link>
            : <Link to="/login" className={buttonClass('secondary')}>{t('nav.signIn')}</Link>}
        </nav>
      </div>
    </header>
  );
}

export function SiteFooter() {
  const { t } = useI18n();
  return (
    <footer className="border-t border-line">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 text-sm sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div>
          <Wordmark />
          <p className="mt-2 text-muted">{t('footer.tagline')}</p>
        </div>
        <div className="flex flex-wrap gap-x-6 gap-y-2 text-muted">
          <Link to="/docs" className="hover:text-fg">{t('nav.docs')}</Link>
          <a href={GITHUB} className="hover:text-fg">{t('footer.source')}</a>
          <a href={STATUS} className="hover:text-fg">{t('footer.status')}</a>
          <span>© {new Date().getFullYear()} AxAce67 · MIT</span>
        </div>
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

/** Sign-in, pairing and consent: one centred card. */
export function AuthShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col bg-subtle">
      <div className="flex items-center justify-between px-5 py-4 sm:px-8">
        <Link to="/"><Wordmark /></Link>
        <LanguageToggle />
      </div>
      <main className="flex flex-1 items-start justify-center px-4 pt-[8vh] pb-16">
        <div className="w-full max-w-[420px]">{children}</div>
      </main>
    </div>
  );
}

const MeContext = createContext<{ me: Me; reload: () => void } | null>(null);

export function useMe() {
  const c = useContext(MeContext);
  if (!c) throw new Error('useMe outside the dashboard');
  return c;
}

export function DashboardLayout() {
  const { t } = useI18n();
  const navigate = useNavigate();
  const location = useLocation();
  const [me, setMe] = useState<Me | null>(null);
  const [menu, setMenu] = useState(false);

  const load = () => api.me().then(setMe, (e) => {
    if (e instanceof ApiError && e.status === 401) {
      navigate(`/login?next=${encodeURIComponent(location.pathname + location.search)}`, { replace: true });
    }
  });
  useEffect(() => {
    load();
  }, []);
  useEffect(() => setMenu(false), [location.pathname]);

  if (!me) return <div className="mx-auto max-w-5xl px-6"><Spinner /></div>;

  const items = [
    { to: '/dashboard', end: true, icon: LayoutGrid, label: t('dash.overview') },
    { to: '/dashboard/activity', icon: Activity, label: t('dash.activity') },
    { to: '/dashboard/apps', icon: AppWindow, label: t('dash.apps') },
    { to: '/dashboard/settings', icon: Settings, label: t('dash.settings') },
  ];
  const signOut = async () => {
    await api.auth.signOut().catch(() => {});
    navigate('/');
  };

  const nav = (
    <nav className="flex flex-col gap-0.5">
      {items.map(({ to, end, icon: Icon, label }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          className={({ isActive }) => cx('flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm transition',
            isActive ? 'bg-card font-medium text-fg shadow-[0_0_0_1px_var(--line)]' : 'text-muted hover:bg-card/60 hover:text-fg')}
        >
          <Icon className="size-4" />
          {label}
        </NavLink>
      ))}
      <div className="my-3 border-t border-line" />
      <Link to="/docs" className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-muted transition hover:text-fg">
        <BookOpen className="size-4" /> {t('nav.docs')}
      </Link>
      <a href={GITHUB} className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-muted transition hover:text-fg">
        <GithubIcon /> {t('nav.github')}
      </a>
    </nav>
  );

  const account = (
    <div className="flex items-center gap-2.5 rounded-lg px-2 py-2">
      <Avatar name={me.name || me.email} image={me.image} />
      <div className="min-w-0 flex-1">
        <p className="truncate text-[13px] font-medium">{me.name || me.email.split('@')[0]}</p>
        <p className="truncate text-xs text-muted">{me.email}</p>
      </div>
      <button onClick={signOut} title={t('dash.signOut')} className="rounded-md p-1.5 text-muted transition hover:bg-card hover:text-fg">
        <LogOut className="size-4" />
      </button>
    </div>
  );

  return (
    <MeContext.Provider value={{ me, reload: load }}>
      <div className="min-h-dvh bg-subtle lg:grid lg:grid-cols-[248px_1fr]">
        <aside className="sticky top-0 hidden h-dvh flex-col justify-between border-r border-line px-3 py-4 lg:flex">
          <div>
            <Link to="/" className="mb-6 block px-3"><Wordmark /></Link>
            {nav}
          </div>
          <div className="space-y-2">
            <div className="px-3"><LanguageToggle /></div>
            {account}
          </div>
        </aside>
        <div className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-line bg-subtle/90 px-4 backdrop-blur lg:hidden">
          <Link to="/"><Wordmark /></Link>
          <button onClick={() => setMenu(!menu)} className="rounded-md p-2 text-muted hover:text-fg" aria-label="Menu">
            {menu ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
        {menu && (
          <div className="border-b border-line bg-subtle px-3 py-3 lg:hidden">
            {nav}
            <div className="mt-3 px-3"><LanguageToggle /></div>
            {account}
          </div>
        )}
        <main className="min-w-0 px-4 py-8 sm:px-8 lg:py-10">
          <div className="mx-auto max-w-5xl"><Outlet /></div>
        </main>
      </div>
    </MeContext.Provider>
  );
}

export function PageTitle({ title, description, action }: { title: ReactNode; description?: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        {description && <p className="mt-1.5 max-w-2xl text-sm text-muted">{description}</p>}
      </div>
      {action}
    </div>
  );
}
