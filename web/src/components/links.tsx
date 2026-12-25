import { useCallback, useEffect } from 'react';
import {
  Link as RouterLink, Navigate, NavLink as RouterNavLink, Outlet, useLocation, useNavigate as useRouterNavigate, useParams,
  type LinkProps, type NavigateOptions, type NavLinkProps,
} from 'react-router';
import { isLang, splitLang, useI18n, type Lang } from '../i18n';
import { NotFound } from '../pages/Auth';

// The pages that exist at one address per language (/ja/docs). The others, such as the dashboard, have one address.
const PUBLIC = /^\/(docs(\/[a-z-]+)?|download|status|terms|privacy)?(?=[?#]|$)/;

function localize<T>(to: T, lang: Lang): T | string {
  return typeof to === 'string' && PUBLIC.test(to) ? `/${lang}${to.replace(/^\/(?=[?#]|$)/, '')}` : to;
}

/** Links and navigation as in react-router; an address such as "/docs" leads to the page in the language shown. */
export function Link({ to, ...props }: LinkProps) {
  const { lang } = useI18n();
  return <RouterLink to={localize(to, lang)} {...props} />;
}

export function NavLink({ to, ...props }: NavLinkProps) {
  const { lang } = useI18n();
  return <RouterNavLink to={localize(to, lang)} {...props} />;
}

export function useNavigate() {
  const { lang } = useI18n();
  const navigate = useRouterNavigate();
  // The same function until the language changes, so effects can depend on it.
  return useCallback((to: string, options?: NavigateOptions) => void navigate(localize(to, lang), options), [navigate, lang]);
}

/** Changes the language, and the address with it on a page that has one per language. */
export function useChooseLang() {
  const { setLang } = useI18n();
  const navigate = useRouterNavigate();
  const { pathname, search, hash } = useLocation();
  return (lang: Lang) => {
    setLang(lang);
    const at = splitLang(pathname);
    if (at.lang) void navigate(localize(at.path, lang) + search + hash, { replace: true, preventScrollReset: true });
  };
}

/** The pages under /ja, /en and so on: shows them in the language of the address. */
export function InAddressLang() {
  const { lang: asked } = useParams();
  const { follow } = useI18n();
  const known = isLang(asked) ? asked : undefined;
  useEffect(() => {
    if (known) follow(known);
    // Only when the address changes: choosing a language changes the text first and the address after it.
  }, [known]);
  return known ? <Outlet /> : <NotFound />;
}

/** /docs without a language, as in older links: on to the visitor's language. */
export function ToAddressLang() {
  const { lang } = useI18n();
  const { pathname, search, hash } = useLocation();
  return <Navigate to={localize(pathname, lang) + search + hash} replace />;
}
