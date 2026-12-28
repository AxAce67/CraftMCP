import { expect, it } from 'vitest';
import { describePage } from '../src/cloud/pages.js';

it('a shared link shows the picture in Japanese for Japanese pages and in English for the others', () => {
  const page = { '/': { title: 'CraftMCP', description: 'x' } };
  const html = '<html lang="en"><title>CraftMCP</title><meta property="og:image" content="https://craftmcp.aki.sh/og-en.jpg" />';
  const picture = (at: string) => /og:image" content="([^"]*)/.exec(describePage(html, { en: page, ja: page, fr: page }, 'https://example.com', at).html)?.[1];
  expect(picture('/ja')).toBe('https://example.com/og-ja.jpg');
  expect(picture('/en')).toBe('https://example.com/og-en.jpg');
  expect(picture('/fr')).toBe('https://example.com/og-en.jpg');
});

it('puts the content of the page in the HTML at the address with its language only', () => {
  const page = { '/docs': { title: 'Docs', description: 'x', body: '<h1>Docs</h1> https://origin.invalid/mcp $& ' } };
  const html = '<html lang="en"><title>CraftMCP</title><div id="root"></div>';
  const at = (address: string) => describePage(html, { en: page, ja: page }, 'https://example.com', address).html;
  expect(at('/ja/docs')).toContain('<div id="root"><h1>Docs</h1> https://example.com/mcp $& </div>');
  expect(at('/docs')).toContain('<div id="root"></div>');
  expect(at('/ja/no-such-page')).toContain('<div id="root"></div>');
});
