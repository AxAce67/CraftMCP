/** The languages of the website, emails and notifications (the same list as web/src/i18n.tsx). */
export const LANGS = ['ja', 'en', 'zh-CN', 'zh-TW', 'ko', 'es', 'fr', 'pt'] as const;

export type Lang = (typeof LANGS)[number];

export function isLang(v: unknown): v is Lang {
  return typeof v === 'string' && (LANGS as readonly string[]).includes(v);
}

/** The closest of our languages for a language tag such as "pt-BR" or "zh-Hant-HK", if any. */
export function matchLang(tag: string): Lang | null {
  const t = tag.trim().toLowerCase();
  if (t.startsWith('zh')) return /-(tw|hk|mo|hant)\b/.test(t) ? 'zh-TW' : 'zh-CN';
  const base = t.split(/[-_;]/)[0];
  return LANGS.find((l) => l === base) ?? null;
}

/** The language a request asks for: the site's language if it sent one, else the browser's preferences. */
export function requestLang(headers: Headers | undefined): Lang {
  const chosen = headers?.get('x-craftmcp-lang');
  if (isLang(chosen)) return chosen;
  for (const part of (headers?.get('accept-language') ?? '').split(',')) {
    const l = part.trim() && matchLang(part);
    if (l) return l;
  }
  return 'en';
}
