// A mistyped sprite row would skew the picture, so check every one is a clean rectangle.
import assert from 'node:assert';
import { SPRITES, FONT_LEN } from '../js/art.js';
const bad = [];
for (const [k, rows] of Object.entries(SPRITES)) {
  const w = rows[0].length;
  rows.forEach((r, i) => { if (r.length !== w || /[^abc#.]/.test(r)) bad.push(`${k} row ${i}: ${r.length}, want ${w}`); });
  if (w >= 16 && rows.length !== w) bad.push(`${k} is ${w}x${rows.length}`);
}
assert.deepEqual(bad, []);
assert.equal(FONT_LEN, 95);
console.log(`art ok: ${Object.keys(SPRITES).length} sprites`);
