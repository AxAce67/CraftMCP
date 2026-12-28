import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

import en, { type Dictionary, type Key } from './locales/en';
import ja from './locales/ja';

/** The languages of the site, in the order of the language menu. */
export const LANGS = [
  { id: 'ja', name: '日本語', code: 'JA' },
  { id: 'en', name: 'English', code: 'EN' },
  { id: 'zh-CN', name: '简体中文', code: 'CN' },
  { id: 'zh-TW', name: '繁體中文', code: 'TW' },
  { id: 'ko', name: '한국어', code: 'KO' },
  { id: 'es', name: 'Español', code: 'ES' },
  { id: 'fr', name: 'Français', code: 'FR' },
  { id: 'pt', name: 'Português', code: 'PT' },
] as const;

export type Lang = (typeof LANGS)[number]['id'];

export function isLang(v: unknown): v is Lang {
  return LANGS.some((l) => l.id === v);
}

/** The closest language of the site for a browser language such as "pt-BR" or "zh-Hant-HK". */
export function matchLang(tag: string): Lang | null {
  const t = tag.toLowerCase();
  if (t.startsWith('zh')) return /-(tw|hk|mo|hant)\b/.test(t) ? 'zh-TW' : 'zh-CN';
  const base = t.split('-')[0];
  return LANGS.find((l) => l.id === base)?.id ?? null;
}

// English and Japanese are built in; the others are loaded when chosen.
const loaded: Partial<Record<Lang, Dictionary>> = { en, ja };
const loaders: Record<Exclude<Lang, 'en' | 'ja'>, () => Promise<{ default: Dictionary }>> = {
  'zh-CN': () => import('./locales/zh-CN'),
  'zh-TW': () => import('./locales/zh-TW'),
  ko: () => import('./locales/ko'),
  es: () => import('./locales/es'),
  fr: () => import('./locales/fr'),
  pt: () => import('./locales/pt'),
};

/** Loads a language's text (call before showing it). */
export async function loadLang(l: Lang): Promise<void> {
  if (loaded[l]) return;
  loaded[l] = (await loaders[l as keyof typeof loaders]()).default;
}

/** "/ja/docs" is the page /docs in Japanese. */
export function splitLang(pathname: string): { lang?: Lang; path: string } {
  const [, first, rest] = /^\/([^/]*)(.*)$/.exec(pathname) ?? [];
  return isLang(first) ? { lang: first, path: rest || '/' } : { path: pathname };
}

export function initialLang(): Lang {
  const { lang } = splitLang(location.pathname);
  if (lang) return lang;
  try {
    const saved = localStorage.getItem('lang');
    if (isLang(saved)) return saved;
  } catch {
    // storage may be unavailable
  }
  for (const tag of navigator.languages?.length ? navigator.languages : [navigator.language]) {
    const l = matchLang(tag);
    if (l) return l;
  }
  return 'en';
}

/** "{n} server|{n} servers": the first for one, the second for every other number, as the language counts. */
export function counted(text: string, lang: Lang, n: string | number | undefined): string {
  const forms = text.split('|');
  if (forms.length < 2) return text;
  return new Intl.PluralRules(lang).select(Number(n)) === 'one' ? forms[0] : forms[1];
}

interface I18n {
  lang: Lang;
  /** Shows a language and remembers it. */
  setLang: (l: Lang) => void;
  /** Shows a language only for now, such as the one in the address. */
  follow: (l: Lang) => void;
  t: (key: Key, vars?: Record<string, string | number>) => string;
}

const Context = createContext<I18n | null>(null);

export function I18nProvider({ initial, children }: { initial: () => Lang; children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(() => (loaded[initial()] ? initial() : 'en'));
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);
  const follow = (l: Lang) => void loadLang(l).then(() => setLangState(l), () => undefined);
  const setLang = (l: Lang) => {
    follow(l);
    try {
      localStorage.setItem('lang', l);
    } catch {
      // not remembered, that is fine
    }
  };
  const t = (key: Key, vars?: Record<string, string | number>) =>
    counted((loaded[lang] ?? en)[key], lang, vars?.n).replace(/\{(\w+)\}/g, (_, v: string) => String(vars?.[v] ?? ''));
  return <Context.Provider value={{ lang, setLang, follow, t }}>{children}</Context.Provider>;
}

export function useI18n(): I18n {
  const c = useContext(Context);
  if (!c) throw new Error('useI18n outside I18nProvider');
  return c;
}

/** The browser tab's title while a page is open. */
export function useTitle(title: string | undefined) {
  useEffect(() => {
    if (!title) return undefined;
    document.title = title;
    return () => { document.title = 'CraftMCP'; };
  }, [title]);
}

/** "3 minutes ago" in the current language. */
export function useRelativeTime() {
  const { lang } = useI18n();
  // Draw again now and then, so "5 seconds ago" keeps up without reloading.
  const [, tick] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => tick((n) => n + 1), 15_000);
    return () => clearInterval(timer);
  }, []);
  const rtf = new Intl.RelativeTimeFormat(lang, { numeric: 'auto' });
  return (date: string | Date | null) => {
    if (!date) return '—';
    const s = (new Date(date).getTime() - Date.now()) / 1000;
    const abs = Math.abs(s);
    if (abs < 45) return rtf.format(Math.round(s), 'second');
    if (abs < 2700) return rtf.format(Math.round(s / 60), 'minute');
    if (abs < 79200) return rtf.format(Math.round(s / 3600), 'hour');
    if (abs < 2592000) return rtf.format(Math.round(s / 86400), 'day');
    return new Date(date).toLocaleDateString(lang);
  };
}
