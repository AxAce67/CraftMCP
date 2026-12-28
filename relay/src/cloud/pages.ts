import fs from 'node:fs';
import { isLang, LANGS, type Lang } from './lang.js';

// The language of a page whose address names none.
const DEFAULT: Lang = 'en';

// What the website's build writes for its own address, which it does not know (web/src/origin.ts).
const BUILD_ORIGIN = 'https://origin.invalid';

/** Title, description and content of each public page, in each language. The website's build writes it (web/pages.ts). */
export type PageTexts = Partial<Record<Lang, Record<string, { title: string; description: string; body?: string }>>>;

export const attr = (v: string) => v.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

export function readPages(file: string): PageTexts {
  return fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) as PageTexts : {};
}

const PRIVATE = /^\/(login|pair|consent|welcome|dashboard(\/.*)?)$/;

/** The page's own path and the language in front of it: "/ja/docs" is /docs in Japanese. */
function split(address: string): { lang?: Lang; path: string } {
  const [, first, rest] = /^\/([^/]*)(.*)$/.exec(address) ?? [];
  return isLang(first) ? { lang: first, path: rest || '/' } : { path: address };
}

const address = (origin: string, path: string, lang: Lang) => `${origin}/${lang}${path === '/' ? '' : path}`;

/** Puts into the HTML what search engines and link previews read about the page at this address. */
export function describePage(html: string, texts: PageTexts, origin: string, at: string) {
  const { lang: asked, path } = split(at);
  const lang = asked ?? DEFAULT;
  const page = texts[lang]?.[path];
  if (!page) {
    return {
      html: html.replace('</title>', '</title>\n    <meta name="robots" content="noindex" />'),
      status: PRIVATE.test(at) || !texts[DEFAULT] ? 200 : 404,
    };
  }
  const url = address(origin, path, lang);
  const [title, description] = [attr(page.title), attr(page.description)];
  // An address without a language only leads on to the one with it.
  const content = asked ? (page.body ?? '').replaceAll(BUILD_ORIGIN, origin) : '';
  const links = [
    `<link rel="canonical" href="${url}" />`,
    ...LANGS.map((l) => `<link rel="alternate" hreflang="${l}" href="${address(origin, path, l)}" />`),
    `<link rel="alternate" hreflang="x-default" href="${address(origin, path, 'en')}" />`,
  ].join('\n    ');
  const described = html
    .replace('<html lang="en">', () => `<html lang="${lang}">`)
    .replace(/<title>.*?<\/title>/, () => `<title>${title}</title>\n    ${links}`)
    .replace(/(<meta (?:name="description"|property="og:description") content=")[^"]*/g, (_, start: string) => start + description)
    .replace(/(<meta property="og:title" content=")[^"]*/, (_, start: string) => start + title)
    .replace(/(<meta property="og:url" content=")[^"]*/, (_, start: string) => start + url)
    .replace(/(<meta property="og:image" content=")[^"]*/, (_, start: string) => `${start}${origin}/og-${lang === 'ja' ? 'ja' : 'en'}.jpg`)
    .replace('<div id="root"></div>', () => `<div id="root">${content}</div>`);
  return { html: described, status: 200 };
}

export function sitemap(texts: PageTexts, origin: string): string {
  const entries = Object.keys(texts[DEFAULT] ?? {}).flatMap((path) => {
    const alternates = [...LANGS.map((l) => [l, l] as const), ['x-default', 'en'] as const]
      .map(([name, l]) => `<xhtml:link rel="alternate" hreflang="${name}" href="${address(origin, path, l)}"/>`).join('');
    return LANGS.map((l) => `<url><loc>${address(origin, path, l)}</loc>${alternates}</url>`);
  });
  return '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n'
    + `${entries.join('\n')}\n</urlset>\n`;
}

/** The jar links under /download/ count downloads, so search engines stay out of them. */
export const robots = (origin: string) => `User-agent: *\nDisallow: /download/\n\nSitemap: ${origin}/sitemap.xml\n`;
