// A file missing from the offline list would only be noticed on a plane.
import assert from 'node:assert';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
const root = new URL('../', import.meta.url), src = readFileSync(new URL('sw.js', root), 'utf8');
const listed = [...src.match(/FILES = \[([^\]]*)\]/)[1].matchAll(/'([^']+)'/g)].map(m => m[1]);
for (const f of listed) assert(existsSync(new URL(f, root)), `${f} is listed but does not exist`);
for (const d of ['js', 'css', 'icons']) for (const f of readdirSync(new URL(d, root))) assert(listed.includes(`${d}/${f}`), `${d}/${f} is not saved for offline play`);
console.log(`offline ok: ${listed.length} files`);
