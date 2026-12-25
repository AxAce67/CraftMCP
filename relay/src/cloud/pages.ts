import fs from 'node:fs';
import { isLang, LANGS, type Lang } from './lang.js';

/** Title and description of each public page, in each language. The website's build writes it (web/pages.ts). */
export type PageTexts = Partial<Record<Lang, Record<string, { title: string; description: string }>>>;

export const attr = (v: string) => v.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

export function readPages(file: string): PageTexts {
  return fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) as PageTexts : {};
}

/** A page's address. Without a language it follows the browser; with one, it can be found in that language. */
const address = (origin: string, path: string, lang?: Lang) => origin + path + (lang ? `?lang=${lang}` : '');

/** What search engines and link previews read, put into the HTML of the page at this path. */
export function describePage(html: string, texts: PageTexts, origin: string, path: string, query: unknown): string {
  const lang = isLang(query) ? query : undefined;
  const page = texts[lang ?? 'en']?.[path];
  if (!page) return html.replace('</title>', '</title>\n    <meta name="robots" content="noindex" />');
  const url = address(origin, path, lang);
  const [title, description] = [attr(page.title), attr(page.description)];
  const links = [
    `<link rel="canonical" href="${url}" />`,
    ...LANGS.map((l) => `<link rel="alternate" hreflang="${l}" href="${address(origin, path, l)}" />`),
    `<link rel="alternate" hreflang="x-default" href="${address(origin, path)}" />`,
  ].join('\n    ');
  return html
    .replace('<html lang="en">', () => `<html lang="${lang ?? 'en'}">`)
    .replace(/<title>.*?<\/title>/, () => `<title>${title}</title>\n    ${links}`)
    .replace(/(<meta (?:name="description"|property="og:description") content=")[^"]*/g, (_, start: string) => start + description)
    .replace(/(<meta property="og:title" content=")[^"]*/, (_, start: string) => start + title)
    .replace(/(<meta property="og:url" content=")[^"]*/, (_, start: string) => start + url)
    .replace(/(<meta property="og:image" content=")[^"]*/, (_, start: string) => `${start}${origin}/og.png`);
}

export function sitemap(texts: PageTexts, origin: string): string {
  const entries = Object.keys(texts.en ?? {}).flatMap((path) => {
    const alternates = [...LANGS, undefined]
      .map((l) => `<xhtml:link rel="alternate" hreflang="${l ?? 'x-default'}" href="${address(origin, path, l)}"/>`).join('');
    return [undefined, ...LANGS].map((l) => `<url><loc>${address(origin, path, l)}</loc>${alternates}</url>`);
  });
  return '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n'
    + `${entries.join('\n')}\n</urlset>\n`;
}

/** The jar links under /download/ count downloads, so search engines stay out of them. */
export const robots = (origin: string) => `User-agent: *\nDisallow: /download/\n\nSitemap: ${origin}/sitemap.xml\n`;
