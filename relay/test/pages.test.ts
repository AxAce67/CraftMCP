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
