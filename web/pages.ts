import type { Plugin } from 'vite';
import en from './src/locales/en';
import es from './src/locales/es';
import fr from './src/locales/fr';
import ja from './src/locales/ja';
import ko from './src/locales/ko';
import pt from './src/locales/pt';
import zhCN from './src/locales/zh-CN';
import zhTW from './src/locales/zh-TW';
import legalEn from './src/legal/en';
import legalEs from './src/legal/es';
import legalFr from './src/legal/fr';
import legalJa from './src/legal/ja';
import legalKo from './src/legal/ko';
import legalPt from './src/legal/pt';
import legalZhCN from './src/legal/zh-CN';
import legalZhTW from './src/legal/zh-TW';

const LANGS = {
  ja: [ja, legalJa], en: [en, legalEn], 'zh-CN': [zhCN, legalZhCN], 'zh-TW': [zhTW, legalZhTW],
  ko: [ko, legalKo], es: [es, legalEs], fr: [fr, legalFr], pt: [pt, legalPt],
} as const;

/** The first page of the docs is /docs itself. */
const FIRST = 'getting-started';

const plain = (md: string) => md.replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/[`*]/g, '').replace(/\s+/g, ' ').trim();

/** Whole sentences, as many as a search result shows. */
function short(text: string): string {
  const max = /[\u3040-\u30ff\u4e00-\u9fff]/.test(text) ? 110 : 165;
  let out = '';
  for (const [sentence] of text.matchAll(/.+?(?:[。！？]|[.!?](?=\s|$)|$)\s*/g)) {
    if (out && (out + sentence).trim().length > max) break;
    out += sentence;
  }
  return out.trim();
}

/** The first paragraph of a docs page that is plain text. */
function lead(source: string): string {
  const blocks = source.replace(/```[\s\S]*?```/g, '').split(/\n\s*\n/).map((b) => b.trim());
  return short(plain(blocks.find((b) => b && !/^(#|>|\||[-*] |\d+\. |:::)/.test(b)) ?? ''));
}

/** The problems a troubleshooting page answers, from its headings. */
function problems(source: string): string {
  const all = [...source.matchAll(/^## (.+?)(?:\s+\{#[\w-]+\})?$/gm)].map((m) => plain(m[1]));
  while (all.join(' / ').length > 165) all.pop();
  return all.join(' / ');
}

/** Writes pages.json: the title and description of every public page in every language, which the relay puts into the HTML. */
export function pages(): Plugin {
  let root = '';
  return {
    name: 'craftmcp-pages',
    apply: 'build',
    configResolved(config) { root = config.root; },
    async generateBundle() {
      const out: Record<string, Record<string, { title: string; description: string }>> = {};
      for (const [lang, [t, legal]] of Object.entries(LANGS)) {
        const join = lang === 'ja' || lang.startsWith('zh') ? '' : ' ';
        const list: (typeof out)[string] = {
          '/': { title: `CraftMCP: ${t['home.title'].replace('\n', join)}`, description: plain(t['home.lead']) },
        };
        const dir = `${root}/src/docs/${lang}`;
        for (const file of (await this.fs.readdir(dir)).sort()) {
          const slug = file.replace(/\.md$/, '');
          const source = await this.fs.readFile(`${dir}/${file}`, { encoding: 'utf8' });
          list[slug === FIRST ? '/docs' : `/docs/${slug}`] = {
            title: `${plain(/^#\s+(.*)$/m.exec(source)?.[1] ?? slug)} · CraftMCP`,
            description: slug === 'troubleshooting' ? problems(source) : lead(source),
          };
        }
        list['/download'] = { title: `${t['download.title']} · CraftMCP`, description: plain(t['download.lead']) };
        list['/status'] = { title: `${t['status.title']} · CraftMCP`, description: plain(t['status.lead']) };
        for (const key of ['terms', 'privacy'] as const) {
          list[`/${key}`] = { title: `${legal[key].title} · CraftMCP`, description: short(plain(legal[key].lead)) };
        }
        out[lang] = list;
      }
      this.emitFile({ type: 'asset', fileName: 'pages.json', source: JSON.stringify(out) });
    },
  };
}
