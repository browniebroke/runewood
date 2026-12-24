// Every line must be translated, drawable in the pixel font, and fit where it is shown.
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { LANGS, TEXT, t, setLang, pickLang, missing } from '../js/lang.js';
import { MAPS, TALK, ITEM_TEXT, FLIES, objective } from '../js/maps.js';
import { paginate } from '../js/game.js';
import { hasGlyph } from '../js/art.js';

assert.equal(pickLang(['fr-CA', 'en']), 'fr'); assert.equal(pickLang(['ja', 'DE-at', 'fr']), 'de');
assert.equal(pickLang(['en-GB', 'fr']), 'en'); assert.equal(pickLang(['ja']), 'en'); assert.equal(pickLang(undefined), 'en');

const bad = [], keys = new Set(TEXT.map(r => r[0]));
assert.equal(keys.size, TEXT.length, 'a line appears twice');
const holes = s => (s.match(/\{\w+\}/g) || []).sort().join();
for (const row of TEXT) {
  if (row.length !== LANGS.length || row.some(c => !c)) bad.push(`missing translation: ${row[0]}`);
  for (const c of row) {
    if (holes(c) !== holes(row[0])) bad.push(`placeholders differ: ${c}`);
    if (c !== c.normalize('NFC')) bad.push(`not NFC: ${c}`);
    for (const ch of c.replace(/\n/g, '')) if (!hasGlyph(ch)) bad.push(`no glyph for ${ch} in: ${c}`);
    for (const w of c.split(/\s/)) if (w.length > 24) bad.push(`word too long: ${w}`);
  }
}
// Collect every line the game can say, by trying each state that changes the answer.
const names = new Set(), used = new Set(Object.values(ITEM_TEXT)), goals = new Set(), all = ['ember', 'frost', 'gale', 'storm'];
for (const m of Object.values(MAPS)) for (const r of Object.values(m.rooms)) { names.add(r.name); Object.values(r.signs || {}).forEach(s => used.add(s)); }
for (let n = 0; n <= 4; n++) for (let flies = 0; flies <= FLIES; flies++) for (const met of [0, 1]) {
  const G = { s: { spells: all.slice(0, n), flies, flags: { metElder: met, flies4: met } }, heal() {}, waystone: () => [] };
  goals.add(objective(G));
  for (const say of Object.values(TALK)) { const r = say(G); (r.pages || r).forEach(p => used.add(Array.isArray(p) ? p[0] : p)); }
}
for (const f of ['game', 'render', 'main']) {
  const src = readFileSync(new URL(`../js/${f}.js`, import.meta.url), 'utf8').replace(/^\s*\/\/.*$/gm, '');
  for (const [, s] of src.matchAll(/\bt\('([^']+)'/g)) used.add(s);
  if (f === 'game') for (const [, s] of src.matchAll(/'((?:[A-Z]|\{)[^'\n]* [^'\n]*)'/g)) used.add(s);
}
for (const k of [...names, ...goals, ...used]) if (!keys.has(k)) bad.push(`not in the table: ${k}`);

const limit = { 'The Lantern & the King': 26, CONTINUE: 22, 'NEW GAME': 22, 'PRESS START': 26, MAP: 13, RUNES: 11, Elixir: 11, Yes: 6, No: 6, 'Your light fades...': 26, 'Press A to rise again': 26,
  'THE LIGHT RETURNS': 26, 'Runewood sleeps safe': 26, 'beneath its lantern.': 26, 'Thanks for playing': 26 };
for (const l of LANGS) {
  setLang(l);
  const fits = (s, n) => { if (s.length > n) bad.push(`${l}: "${s}" is ${s.length}, limit ${n}`); };
  for (const n of names) fits(t(n), 25);
  for (const [k, n] of Object.entries(limit)) fits(t(k), n);
  fits(t('Time {t}', { t: '59:59' }), 11); fits(t('Falls {n}', { n: 99 }), 11); fits(t('Flies {n}/{all}', { n: 8, all: 8 }), 11);
  for (const g of goals) if (paginate(t(g), 5).length > 1) bad.push(`${l}: goal over 5 lines: ${t(g)}`);
}
assert.deepEqual(bad, []); assert.equal(missing.size, 0);
console.log(`lang ok: ${TEXT.length} lines in ${LANGS.join(', ')}`);
