// Checks the shape of the world: sizes, matching edges, warps that land on open ground.
import assert from 'node:assert';
import { MAPS, SOLID, FLIES, STONES } from '../js/maps.js';
let n = 0;
for (const [mid, m] of Object.entries(MAPS)) for (const [k, r] of Object.entries(m.rooms)) {
  const id = `${mid} ${k}`, [rx, ry] = k.split(',').map(Number); n++;
  assert.equal(r.tiles.length, 8, id + ' rows');
  r.tiles.forEach((t, i) => assert.equal(t.length, 10, `${id} row ${i}`));
  const open = c => !SOLID.has(c) || 'LXb%'.includes(c);
  for (const [dx, dy] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) {
    const o = m.rooms[`${rx + dx},${ry + dy}`];
    for (let i = 0; i < (dx ? 8 : 10); i++) {
      const a = dx ? r.tiles[i][dx > 0 ? 9 : 0] : r.tiles[dy > 0 ? 7 : 0][i];
      const b = o && (dx ? o.tiles[i][dx > 0 ? 0 : 9] : o.tiles[dy > 0 ? 0 : 7][i]);
      assert(a !== 'O', `${id} has a pit on its edge`);
      if (open(a)) assert(o && open(b), `${id} side ${dx},${dy} opening ${i} leads nowhere`);
    }
  }
  for (const [at, w] of Object.entries(r.warps || {})) {
    const [x, y] = at.split(',');
    assert('DZUMd'.includes(r.tiles[y][x]), `${id} warp ${at} is on '${r.tiles[y][x]}'`);
    assert(!SOLID.has(MAPS[w[0]].rooms[`${w[1]},${w[2]}`].tiles[w[4]][w[3]]), `${id} warp ${at} lands in a wall`);
  }
  for (const at of Object.keys(r.signs || {})) { const [x, y] = at.split(','); assert.equal(r.tiles[y][x], 'n', `${id} sign`); }
  for (const [t, x, y] of [...r.ents, ...r.items]) assert(!SOLID.has(r.tiles[y][x]) && r.tiles[y][x] !== 'O', `${id} ${t} at ${x},${y} is stuck`);
}
// With every spell in hand, can each room and item be reached on foot from the start?
const seen = new Set(), q = [['world', 1, 2, 5, 4]];
const add = (...a) => { const k = a.join(); if (!seen.has(k)) { seen.add(k); q.push(a); } };
while (q.length) {
  const [m, rx, ry, x, y] = q.pop(), r = MAPS[m].rooms[`${rx},${ry}`], w = r.warps?.[`${x},${y}`];
  if (w) add(...w.slice(0, 5));
  for (const [dx, dy] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) {
    let [ax, ay, nx, ny] = [rx, ry, x + dx, y + dy];
    if (nx < 0) { ax--; nx = 9; } if (nx > 9) { ax++; nx = 0; } if (ny < 0) { ay--; ny = 7; } if (ny > 7) { ay++; ny = 0; }
    const o = MAPS[m].rooms[`${ax},${ay}`], c = o?.tiles[ny][nx];
    if (c && (!SOLID.has(c) || '~bLX%pZ'.includes(c)) && !o.ents.some(([t, a, b]) => t === 'stone' && a === nx && b === ny)) add(m, ax, ay, nx, ny);
  }
}
let flies = 0;
for (const [m, d] of Object.entries(MAPS)) for (const [k, r] of Object.entries(d.rooms)) {
  assert([...seen].some(s => s.startsWith(`${m},${k},`)), `${m} ${k} cannot be reached`);
  for (const [t, x, y] of r.items) { assert(seen.has(`${m},${k},${x},${y}`), `${t} in ${m} ${k} cannot be reached`); flies += t === 'firefly'; }
}
assert.equal(flies, FLIES);
for (const [k, at] of Object.entries(STONES)) { assert(MAPS.world.rooms[k].ents.some(e => e[0] === 'stone'), k); assert(seen.has(`world,${k},${at}`), `waystone ${k} arrival`); }
console.log(`maps ok: ${n} rooms`);
