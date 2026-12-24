// Checks the shape of the world: sizes, matching edges, warps that land on open ground.
import assert from 'node:assert';
import { MAPS, SOLID } from '../js/maps.js';
let n = 0;
for (const [mid, m] of Object.entries(MAPS)) for (const [k, r] of Object.entries(m.rooms)) {
  const id = `${mid} ${k}`, [rx, ry] = k.split(',').map(Number); n++;
  assert.equal(r.tiles.length, 8, id + ' rows');
  r.tiles.forEach((t, i) => assert.equal(t.length, 10, `${id} row ${i}`));
  const open = c => !SOLID.has(c) || 'LXb'.includes(c);
  for (const [dx, dy] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) {
    const o = m.rooms[`${rx + dx},${ry + dy}`];
    for (let i = 0; i < (dx ? 8 : 10); i++) {
      const a = dx ? r.tiles[i][dx > 0 ? 9 : 0] : r.tiles[dy > 0 ? 7 : 0][i];
      const b = o && (dx ? o.tiles[i][dx > 0 ? 0 : 9] : o.tiles[dy > 0 ? 0 : 7][i]);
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
console.log(`maps ok: ${n} rooms`);
