import { useEffect, useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router';
import { Link, useNavigate } from '../components/links';
import { ArrowLeftRight, Check, CheckCircle2, KeyRound, Server as ServerIcon } from 'lucide-react';
import { browserSupportsWebAuthn, startAuthentication } from '@simplewebauthn/browser';
import { api, ApiError, safeNext, type Me, type Project, type Social } from '../api';
import { useI18n } from '../i18n';
import { AuthShell, lastProject, rememberProject, useOnboardingGate } from '../components/layout';
import { ProjectPicker } from '../components/ProjectPicker';
import { AppIcon, Button, buttonClass, cx, ErrorText, Input, lift, Logo, Select, SOCIAL_NAMES, SocialIcon, Spinner } from '../components/ui';

const NEW = '__new';

/** Where to go after signing in: back into an OAuth authorization, or the page that sent people here. */
function useAfterSignIn(): string {
  const [params] = useSearchParams();
  if (params.has('client_id')) return `/api/auth/oauth2/authorize?${params.toString()}`;
  return safeNext(params.get('next'));
}

/** "By continuing you agree to the Terms and the Privacy Policy", with links. */
function Agreement() {
  const { t } = useI18n();
  const link = (to: string, label: string) => <Link key={to} to={to} className="text-fg underline underline-offset-2 hover:text-accent">{label}</Link>;
  return (
    <>
      {t('login.terms', { terms: '{terms}', privacy: '{privacy}' }).split(/(\{terms\}|\{privacy\})/).map((part) =>
        part === '{terms}' ? link('/terms', t('legal.terms')) : part === '{privacy}' ? link('/privacy', t('legal.privacy')) : part)}
    </>
  );
}

export function Login() {
  const { t } = useI18n();
  const next = useAfterSignIn();
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [social, setSocial] = useState<Social[]>(['discord']);
  const [params] = useSearchParams();
  const signup = params.has('signup');
  // Keep the OAuth or return parameters when switching between sign-in and sign-up.
  const other = (() => {
    const p = new URLSearchParams(params);
    if (signup) p.delete('signup'); else p.set('signup', '');
    const q = p.toString().replace(/signup=(&|$)/, 'signup$1');
    return `/login${q ? `?${q}` : ''}`;
  })();
  const passkeys = typeof window !== 'undefined' && browserSupportsWebAuthn();
  useEffect(() => {
    api.signInMethods().then((m) => setSocial(m.social), () => {});
  }, []);
  const go = () => {
    // Full navigation: the OAuth endpoint and the dashboard both need the new cookie.
    window.location.assign(next);
  };

  const fail = (e: unknown) => {
    setBusy(null);
    setError(e instanceof ApiError && e.message ? e.message : t('common.error'));
  };
  const withProvider = (provider: Social) => {
    setBusy(provider);
    setError('');
    api.auth.social(provider, next).then((r) => window.location.assign(r.url), fail);
  };
  const withPasskey = async () => {
    setBusy('passkey');
    setError('');
    try {
      const optionsJSON = await api.auth.passkeyAuthOptions();
      const response = await startAuthentication({ optionsJSON: optionsJSON as never });
      await api.auth.passkeySignIn(response);
      go();
    } catch (e) {
      setBusy(null);
      // Closing the browser's passkey window is not an error worth showing.
      if (e instanceof Error && (e.name === 'NotAllowedError' || e.name === 'AbortError')) return;
      setError(e instanceof ApiError ? t('login.passkeyFailed') : t('common.error'));
    }
  };
  const sendCode = (e: FormEvent) => {
    e.preventDefault();
    setBusy('email');
    setError('');
    api.auth.sendCode(email.trim()).then(() => {
      setSent(true);
      setBusy(null);
    }, fail);
  };
  const signIn = (e: FormEvent) => {
    e.preventDefault();
    setBusy('code');
    setError('');
    api.auth.signInWithCode(email.trim(), code.trim()).then(go, fail);
  };

  return (
    <AuthShell>
      <div>
        <h1 className="text-[22px] font-semibold tracking-[-0.01em]">{signup ? t('login.signupTitle') : t('login.title')}</h1>
        <p className="mt-1.5 text-[13px] text-muted">
          {signup ? t('login.signupLead') : t('login.lead')}{' '}
          <Link to={other} className="text-fg underline underline-offset-2 hover:text-accent">{signup ? t('login.toSignIn') : t('login.toSignUp')}</Link>
        </p>

        <div className="mt-8 space-y-4">
          {!sent && (
            <>
              <form onSubmit={sendCode} className="space-y-3">
                <label className="block text-[13px] font-medium">
                  {t('login.email')}
                  <Input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className="mt-1.5" />
                </label>
                <Button type="submit" variant="primary" size="lg" className="w-full" busy={busy === 'email'}>{signup ? t('login.sendSignupCode') : t('login.sendCode')}</Button>
              </form>
              {((passkeys && !signup) || social.length > 0) && (
                <div className="flex items-center gap-3 text-xs text-muted">
                  <span className="h-px flex-1 bg-line" /> {t('login.or')} <span className="h-px flex-1 bg-line" />
                </div>
              )}
              <div className="space-y-2">
                {passkeys && !signup && (
                  <Button size="lg" className="w-full" onClick={withPasskey} busy={busy === 'passkey'}>
                    <KeyRound className="size-4" /> {t('login.passkey')}
                  </Button>
                )}
                {social.map((p) => (
                  <Button key={p} size="lg" className="w-full" onClick={() => withProvider(p)} busy={busy === p}>
                    <SocialIcon provider={p} /> {t('login.with', { provider: SOCIAL_NAMES[p] })}
                  </Button>
                ))}
              </div>
            </>
          )}
          {sent && (
            <form onSubmit={signIn} className="space-y-3">
              <p className="text-sm text-muted">{t('login.codeSent', { email })}</p>
              <label className="block text-[13px] font-medium">
                {t('login.code')}
                <Input
                  autoFocus inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required
                  value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
                  className="mt-1.5 text-center font-mono text-lg tracking-[0.5em]"
                />
              </label>
              <Button type="submit" variant="primary" size="lg" className="w-full" busy={busy === 'code'}>{t('login.signIn')}</Button>
              <button type="button" onClick={() => { setSent(false); setCode(''); }} className="w-full text-[13px] text-muted hover:text-fg">
                {t('login.otherEmail')}
              </button>
            </form>
          )}
          <ErrorText>{error}</ErrorText>
        </div>
      </div>
      <p className="mt-8 border-t border-line pt-4 text-xs leading-relaxed text-muted"><Agreement /></p>
    </AuthShell>
  );
}

export function Pair() {
  useOnboardingGate();
  const { t } = useI18n();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const code = params.get('code') ?? '';
  const [entered, setEntered] = useState(code);
  const [info, setInfo] = useState<{ name: string; version: string } | null | undefined>(undefined);
  const [done, setDone] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [projects, setProjects] = useState<Project[]>();
  const [choice, setChoice] = useState('');
  const [newName, setNewName] = useState('');
  const [serverName, setServerName] = useState('');
  const nameOk = /^[A-Za-z0-9_.-]{1,32}$/.test(serverName.trim());

  useEffect(() => {
    if (info) setServerName(info.name);
  }, [info?.name]);

  useEffect(() => {
    if (!info) return;
    api.projects().then((list) => {
      setProjects(list);
      const last = lastProject();
      setChoice(list.some((p) => p.id === last) ? last : list[0]?.id ?? NEW);
      setNewName(list.length === 0 ? t('project.default') : '');
    }, () => setProjects([]));
  }, [!!info]);

  useEffect(() => {
    if (!code) {
      setInfo(null);
      return;
    }
    setInfo(undefined);
    api.pairInfo(code).then(setInfo, (e) => {
      if (e instanceof ApiError && e.status === 401) {
        navigate(`/login?next=${encodeURIComponent(`/pair?code=${code}`)}`, { replace: true });
      } else {
        setInfo(null);
      }
    });
  }, [code, navigate]);

  const connect = () => {
    setBusy(true);
    setError('');
    api.pair(code, choice === NEW ? { newProject: newName.trim() } : { projectId: choice }, serverName.trim()).then((r) => {
      rememberProject(r.projectId);
      setDone(r.name);
    }, (e) => {
      setBusy(false);
      setError(e instanceof ApiError && e.status === 404 ? t('pair.unknown')
        : e instanceof ApiError && e.message === 'invalid server name' ? t('server.renameHint')
          : e instanceof ApiError && e.status === 409 ? t('project.nameTaken') : t('common.error'));
    });
  };

  return (
    <AuthShell>
      <div>
        {done ? (
          <div className="text-center">
            <CheckCircle2 className="mx-auto size-9 text-ok" />
            <h1 className="mt-4 text-[22px] font-semibold tracking-[-0.01em]">{t('pair.done')}</h1>
            <p className="mt-2 text-sm text-muted">{t('pair.doneBody', { name: done })}</p>
            <Link to="/dashboard" className={`${buttonClass('primary', 'lg')} mt-6 w-full`}>{t('pair.toDashboard')}</Link>
          </div>
        ) : (
          <>
            <h1 className="text-[22px] font-semibold tracking-[-0.01em]">{t('pair.title')}</h1>
            {info === undefined && <Spinner />}
            {info === null && (
              <form className="mt-5 space-y-3" onSubmit={(e) => { e.preventDefault(); setParams({ code: entered.trim().toUpperCase() }); }}>
                {code && <ErrorText>{t('pair.unknown')}</ErrorText>}
                <label className="block text-[13px] font-medium">
                  {t('pair.enterCode')}
                  <Input
                    value={entered} onChange={(e) => setEntered(e.target.value.toUpperCase())} placeholder="ABCD-2345" required
                    className="mt-1.5 text-center font-mono text-lg tracking-[0.2em]"
                  />
                </label>
                <Button type="submit" variant="primary" size="lg" className="w-full">{t('pair.continue')}</Button>
              </form>
            )}
            {info && (
              <>
                <p className="mt-1.5 text-sm text-muted">{t('pair.lead')}</p>
                <div className={cx('mt-5 flex items-center gap-3 rounded-lg border border-line-strong bg-card p-3.5', lift)}>
                  <span className="flex size-9 items-center justify-center rounded-md border border-line bg-card text-muted"><ServerIcon className="size-4" /></span>
                  <div className="min-w-0">
                    <p className="flex items-center gap-2 truncate font-medium"><span className="size-1.5 rounded-full bg-ok" />{info.name}</p>
                    <p className="truncate text-xs text-muted">{info.version}</p>
                  </div>
                </div>
                <p className="mt-4 text-xs text-muted">{t('pair.code')}: <span className="font-mono text-fg">{code}</span></p>
                <label className="mt-5 block text-[13px] font-medium">
                  {t('pair.serverName')}
                  <Input
                    value={serverName} onChange={(e) => setServerName(e.target.value)} maxLength={32} spellCheck={false}
                    className="mt-1.5 font-mono" aria-invalid={!nameOk}
                  />
                  <span className={cx('mt-1.5 block text-xs font-normal', nameOk ? 'text-muted' : 'text-danger')}>{t('server.renameHint')}</span>
                </label>
                {projects && (
                  <div className="mt-5 space-y-2">
                    <label className="block text-[13px] font-medium">
                      {t('pair.project')}
                      <Select value={choice} onChange={(e) => setChoice(e.target.value)} className="mt-1.5 h-9 w-full text-sm">
                        {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                        <option value={NEW}>{t('pair.newProject')}</option>
                      </Select>
                    </label>
                    {choice === NEW && (
                      <Input
                        value={newName} onChange={(e) => setNewName(e.target.value)} maxLength={40}
                        placeholder={t('pair.newProjectName')} aria-label={t('pair.newProjectName')}
                      />
                    )}
                  </div>
                )}
                <div className="mt-5 space-y-3">
                  <ErrorText>{error}</ErrorText>
                  <Button
                    variant="primary" size="lg" className="w-full" onClick={connect} busy={busy}
                    disabled={!projects || !nameOk || (choice === NEW && !newName.trim())}
                  >{t('pair.connect')}</Button>
                </div>
              </>
            )}
          </>
        )}
      </div>
    </AuthShell>
  );
}

export function Consent() {
  useOnboardingGate();
  const { t } = useI18n();
  const [params] = useSearchParams();
  const clientId = params.get('client_id') ?? '';
  const [client, setClient] = useState<{ name: string; uri: string | null; icon: string | null } | null>(null);
  const [busy, setBusy] = useState<'allow' | 'deny' | null>(null);
  const [error, setError] = useState('');
  const [projects, setProjects] = useState<Project[]>([]);
  const [access, setAccess] = useState<string[] | null>(null);

  useEffect(() => {
    api.oauthClient(clientId).then(setClient, () => setClient({ name: clientId, uri: null, icon: null }));
    api.projects().then(setProjects, () => setProjects([]));
  }, [clientId]);

  const answer = (accept: boolean) => {
    setBusy(accept ? 'allow' : 'deny');
    setError('');
    // Which projects it may use is saved first, so the app never sees more than was chosen.
    const scoped = accept && projects.length > 0 ? api.setAccess(clientId, access) : Promise.resolve();
    scoped.then(() => api.auth.consent(accept, location.search.slice(1))).then((r) => {
      const to = r.url ?? r.redirect_uri ?? r.redirectURI;
      if (!to) throw new Error('no redirect');
      window.location.assign(to);
    }).catch(() => {
      setBusy(null);
      setError(t('common.error'));
    });
  };

  if (!client) return <AuthShell><Spinner /></AuthShell>;
  let host = '';
  try {
    host = client.uri ? new URL(client.uri).host : '';
  } catch {
    host = '';
  }
  return (
    <AuthShell>
      <div>
        <div className="flex items-center gap-3">
          <AppIcon name={client.name} icon={client.icon} size={44} />
          <span aria-hidden className="flex items-center gap-1 text-muted"><span className="h-px w-5 border-t border-dashed border-line-strong" /><ArrowLeftRight className="size-3.5" /><span className="h-px w-5 border-t border-dashed border-line-strong" /></span>
          <span className="flex size-11 items-center justify-center rounded border border-line bg-subtle"><Logo size={26} /></span>
        </div>
        <p className="mt-4 truncate text-[13px] text-muted"><span className="font-medium text-fg">{client.name}</span>{host && ` · ${host}`}</p>
        <h1 className="mt-6 text-[22px] font-semibold tracking-[-0.01em]">{t('consent.title')}</h1>
        <p className="mt-1.5 text-sm text-muted">{t('consent.wants', { name: client.name })}</p>
        <div className="mt-5 rounded-lg border border-line bg-subtle p-4 text-[13px]">
          <p className="font-medium">{t('consent.can')}</p>
          <ul className="mt-2 space-y-1.5 text-muted">
            <li className="flex gap-2"><Check className="mt-0.5 size-3.5 shrink-0 text-ok" />{t('consent.can.1')}</li>
            <li className="flex gap-2"><Check className="mt-0.5 size-3.5 shrink-0 text-ok" />{t('consent.can.2')}</li>
          </ul>
        </div>
        {projects.length > 1 && (
          <div className="mt-5">
            <p className="mb-2 text-[13px] font-medium">{t('access.title')}</p>
            <ProjectPicker projects={projects} value={access} onChange={setAccess} />
          </div>
        )}
        <p className="mt-4 text-xs text-muted">{t('consent.revoke')}</p>
        <div className="mt-6 space-y-3">
          <ErrorText>{error}</ErrorText>
          <div className="grid grid-cols-2 gap-3">
            <Button size="lg" onClick={() => answer(false)} busy={busy === 'deny'} disabled={!!busy}>{t('consent.deny')}</Button>
            <Button variant="primary" size="lg" onClick={() => answer(true)} busy={busy === 'allow'} disabled={!!busy || access?.length === 0}>{t('consent.allow')}</Button>
          </div>
        </div>
      </div>
    </AuthShell>
  );
}

export function NotFound() {
  const { t } = useI18n();
  return (
    <div className="mx-auto max-w-xl px-4 py-32 text-center">
      <p className="font-mono text-sm text-muted">404</p>
      <h1 className="mt-3 text-2xl font-semibold tracking-tight">{t('common.notFound')}</h1>
      <Link to="/" className={`${buttonClass('secondary')} mt-8`}>{t('common.home')}</Link>
    </div>
  );
}

/** The first-time setup: a name, the first project, and agreeing to the terms. Also shown when the terms change. */
export function Welcome() {
  const { t } = useI18n();
  const [params] = useSearchParams();
  const next = safeNext(params.get('next'));
  const navigate = useNavigate();
  const [me, setMe] = useState<Me>();
  const [hasProjects, setHasProjects] = useState(true);
  const [name, setName] = useState('');
  const [project, setProject] = useState('');
  const [agreed, setAgreed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    api.me().then((m) => {
      if (m.onboarded) {
        window.location.replace(next);
        return;
      }
      setMe(m);
      setName(m.name || m.email.split('@')[0]);
      api.projects().then((list) => {
        setHasProjects(list.length > 0);
        if (list.length === 0) setProject(t('project.default'));
      }, () => {});
    }, (e) => {
      if (e instanceof ApiError && e.status === 401) navigate(`/login?next=${encodeURIComponent(next)}`, { replace: true });
      else setError(t('common.error'));
    });
  }, []);

  const updated = !!me?.termsAcceptedAt;
  // Accounts back for new terms only agree to them; one without a project gets the default one quietly.
  const askProject = !updated && !hasProjects;
  const ready = agreed && name.trim().length > 0 && (!askProject || project.trim().length > 0);
  const start = async (e: FormEvent) => {
    e.preventDefault();
    if (!me || !ready) return;
    setBusy(true);
    setError('');
    try {
      if (name.trim() !== me.name) await api.auth.updateName(name.trim());
      const r = await api.onboarding({ acceptTerms: true, ...(hasProjects ? {} : { project: project.trim() || t('project.default') }) });
      if (r.project) rememberProject(r.project.id);
      window.location.assign(next);
    } catch {
      setBusy(false);
      setError(t('common.error'));
    }
  };
  const link = (to: string, label: string) => <Link key={to} to={to} target="_blank" className="text-fg underline underline-offset-2 hover:text-accent">{label}</Link>;

  return (
    <AuthShell>
      {!me ? (error ? <ErrorText>{error}</ErrorText> : <Spinner />) : (
        <form onSubmit={start}>
          <h1 className="text-[22px] font-semibold tracking-[-0.01em]">{updated ? t('welcome.updatedTitle') : t('welcome.title')}</h1>
          <p className="mt-1.5 text-[13px] text-muted">{updated ? t('welcome.updatedLead') : t('welcome.lead', { email: me.email })}</p>

          <div className="mt-8 space-y-5">
            {!updated && (
              <label className="block text-[13px] font-medium">
                {t('settings.name')}
                <Input value={name} onChange={(e) => setName(e.target.value)} maxLength={32} required className="mt-1.5" />
                <span className="mt-1.5 block text-xs font-normal text-muted">{t('welcome.nameHint')}</span>
              </label>
            )}
            {askProject && (
              <label className="block text-[13px] font-medium">
                {t('welcome.project')}
                <Input value={project} onChange={(e) => setProject(e.target.value)} maxLength={40} required className="mt-1.5" />
                <span className="mt-1.5 block text-xs font-normal text-muted">{t('welcome.projectHint')}</span>
              </label>
            )}
            <label className="flex cursor-pointer items-start gap-2.5 rounded-md border border-line bg-subtle px-3.5 py-3 text-[13px] leading-relaxed">
              <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} className="mt-[3px] size-3.5 shrink-0 accent-fg" />
              <span>
                {t('welcome.agree', { terms: '{terms}', privacy: '{privacy}' }).split(/(\{terms\}|\{privacy\})/).map((part) =>
                  part === '{terms}' ? link('/terms', t('legal.terms')) : part === '{privacy}' ? link('/privacy', t('legal.privacy')) : part)}
              </span>
            </label>
            <Button type="submit" variant="primary" size="lg" className="w-full" busy={busy} disabled={!ready}>
              {updated ? t('welcome.continue') : t('welcome.start')}
            </Button>
            <ErrorText>{error}</ErrorText>
          </div>
          <p className="mt-8 border-t border-line pt-4 text-xs text-muted">
            {t('welcome.notYou', { email: me.email })}{' '}
            <button type="button" className="text-fg underline underline-offset-2 hover:text-accent"
              onClick={() => api.auth.signOut().finally(() => window.location.assign('/login'))}>{t('welcome.signOut')}</button>
          </p>
        </form>
      )}
    </AuthShell>
  );
}
