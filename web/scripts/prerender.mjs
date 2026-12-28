// Adds the content of every public page to dist/pages.json, so the relay serves it in the HTML.
import fs from 'node:fs';
import { render } from '../dist-prerender/prerender.js';

const web = new URL('..', import.meta.url);
const file = new URL('dist/pages.json', web);
const texts = JSON.parse(fs.readFileSync(file, 'utf8'));
let count = 0;
for (const [lang, pages] of Object.entries(texts)) {
  for (const [path, page] of Object.entries(pages)) {
    page.body = await render(lang, path);
    if (!page.body.includes('<h1')) throw new Error(`${lang} ${path} was drawn without its content`);
    count++;
  }
}
fs.writeFileSync(file, JSON.stringify(texts));
fs.rmSync(new URL('dist-prerender', web), { recursive: true });
console.log(`prerendered ${count} pages, ${Math.round(fs.statSync(file).size / 1024)} KB`);
