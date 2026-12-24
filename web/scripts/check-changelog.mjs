// Every version in CHANGELOG.md needs a section in each translated changelog (web/src/changelog/<lang>.md).
// "Unreleased" does not: it is translated when it gets its version number.
import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../..', import.meta.url));
const versions = (file) => [...readFileSync(file, 'utf8').matchAll(/^## (\S+)/gm)].map((m) => m[1]);
const want = versions(`${root}/CHANGELOG.md`).filter((v) => v !== 'Unreleased');
const dir = `${root}/web/src/changelog`;
let ok = true;
for (const f of readdirSync(dir).filter((f) => f.endsWith('.md'))) {
  const have = new Set(versions(`${dir}/${f}`));
  const missing = want.filter((v) => !have.has(v));
  if (missing.length) { ok = false; console.error(`web/src/changelog/${f}: no section for ${missing.join(', ')}`); }
}
if (!ok) process.exit(1);
console.log(`changelog translations cover ${want.join(', ')}`);
