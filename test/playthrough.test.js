// A bot finishes the whole quest using only button presses, to prove the game can be completed.
// It cannot be hurt (god mode), so this tests the route and the rules, not the difficulty.
import assert from 'node:assert';
import { Game, DIRS } from '../js/game.js';
import { SOLID } from '../js/maps.js';
import { missing } from '../js/lang.js';

let seed = Number(process.env.SEED || 1);
Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
let store = null, ticks = 0;
const g = new Game({ save: d => { store = JSON.stringify(d); }, load: () => store && JSON.parse(store) });
g.god = true;
const where = () => `${g.room?.id} p=${g.p?.x.toFixed()},${g.p?.y.toFixed()} mode=${g.mode} t=${ticks}`;
const tick = (held = {}, ...press) => { if (++ticks > 400000) throw Error('stuck: ' + where()); g.step(held, new Set(press)); };
const settle = () => { for (let i = 0; i < 4000 && (g.dialog || g.mode === 'scroll' || g.mode === 'warp' || g.p?.fall); i++) tick({}, ...(g.dialog && i % 2 ? [g.dialog.ask ? 'b' : 'a'] : [])); };
const pos = () => [Math.floor((g.p.x + 8) / 16), Math.floor((g.p.y + 11) / 16)];

function path(to) {
  const [sx, sy] = pos(), prev = { [`${sx},${sy}`]: null }, q = [[sx, sy]];
  while (q.length) {
    const [x, y] = q.shift();
    if (x === to[0] && y === to[1]) { const out = []; let k = `${x},${y}`; while (k) { out.unshift(k.split(',').map(Number)); k = prev[k]; } return out; }
    for (const [dx, dy] of Object.values(DIRS)) {
      const nx = x + dx, ny = y + dy, k = `${nx},${ny}`, c = g.room.tiles[ny]?.[nx];
      if (!c || k in prev || SOLID.has(c) || c === 'O') continue;
      if (g.room.def.warps?.[k] && !(nx === to[0] && ny === to[1])) continue;
      if (g.room.ents.some(e => !e.hostile && Math.round(e.x / 16) === nx && Math.round(e.y / 16) === ny)) continue;
      prev[k] = `${x},${y}`; q.push([nx, ny]);
    }
  }
  return null;
}
function steer(tx, ty) {
  const dx = tx * 16 - g.p.x, dy = ty * 16 - 3 - g.p.y, h = {};
  if (Math.abs(dx) > 1.2) h[dx > 0 ? 'right' : 'left'] = 1; else if (Math.abs(dy) > 1.2) h[dy > 0 ? 'down' : 'up'] = 1; else return false;
  tick(h); return true;
}
function go(x, y) {
  const room = g.room;
  for (let i = 0; i < 4000; i++) {
    settle();
    if (g.room !== room || g.mode === 'end') return;
    const r = path([x, y]);
    assert(r, `no path to ${x},${y} in ${where()}`);
    const [cx, cy] = r[0], n = r[1];
    if (!n) { if (!steer(x, y)) return; continue; }
    // line up on the current tile before turning
    const horiz = n[0] !== cx;
    if (horiz ? Math.abs(cy * 16 - 3 - g.p.y) > 2 : Math.abs(cx * 16 - g.p.x) > 2) { steer(horiz ? n[0] - (n[0] - cx) : cx, cy); if (g.room !== room) return; continue; }
    steer(...n);
  }
  throw Error('go timed out: ' + where());
}
function exit(dir) {
  const [dx, dy] = DIRS[dir], room = g.room;
  const edge = dx ? [3, 4].map(y => [dx > 0 ? 9 : 0, y]) : [4, 5].map(x => [x, dy > 0 ? 7 : 0]);
  const e = edge.find(q => path(q)); assert(e, `no way ${dir} from ${where()}`);
  go(...e);
  for (let i = 0; i < 100 && g.room === room; i++) tick({ [dir]: 1 });
  assert(g.room !== room, `did not leave ${dir}: ${where()}`);
  settle();
}
function talk(x, y, dir) { go(x, y); face(dir); tick({}, 'a'); assert(g.dialog, 'nobody answers ' + where()); }
function unlock(dir) { for (let i = 0; i < 60 && g.room.tiles.flat().includes('L'); i++) tick({ [dir]: 1 }); }
function face(dir) { settle(); for (let i = 0; i < 3 && g.p.dir !== dir; i++) tick({ [dir]: 1 }); assert.equal(g.p.dir, dir); }
// Bolts can hit a passing enemy instead, so try again if no water froze.
function cast(spell, dir) {
  const ice = () => g.room.tiles.flat().filter(c => c === 'I').length, was = ice(), [x, y] = pos();
  castOnce(spell, dir);
  for (let i = 0; spell === 'frost' && ice() === was && i < 6; i++) { go(x, y); castOnce(spell, dir); }
}
function castOnce(spell, dir) {
  settle(); while (g.p.cast || g.p.atk || g.s.mp < 2) tick();
  while (g.s.spells[g.s.spell] !== spell) { tick({}, 'select'); tick(); settle(); }
  face(dir); tick({}, 'b'); for (let i = 0; i < 45; i++) { tick(); settle(); }
}
function fight() {
  for (let i = 0; i < 30000; i++) {
    settle();
    const foes = g.room.ents.filter(e => e.hostile); if (!foes.length) { settle(); return; }
    const king = foes.find(e => e.type === 'king');
    const e = king || foes.sort((a, b) => Math.hypot(a.x - g.p.x, a.y - g.p.y) - Math.hypot(b.x - g.p.x, b.y - g.p.y))[0];
    const dx = e.x + e.w / 2 - g.p.x - 8, dy = e.y + e.h / 2 - g.p.y - 8, h = {};
    const main = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up';
    const off = Math.min(Math.abs(dx), Math.abs(dy)), far = Math.max(Math.abs(dx), Math.abs(dy));
    if (king?.veil && off < 8 && g.s.mp >= 2 && !g.p.cast) {
      const want = king.veil === 'ice' ? 'ember' : 'frost';
      if (g.s.spells[g.s.spell] !== want) { tick({}, 'select'); continue; }
      if (g.p.dir !== main) { tick({ [main]: 1 }); continue; }
      tick({}, 'b'); continue;
    }
    if (far < 24 + (e.w - 16) / 2 && off < 14 && !g.p.atk) { if (g.p.dir !== main) tick({ [main]: 1 }); tick({}, 'a'); continue; }
    if (far > 18) h[main] = 1;
    if (off > 4) { if (main === 'left' || main === 'right') h[dy > 0 ? 'down' : 'up'] = 1; else h[dx > 0 ? 'right' : 'left'] = 1; }
    // hop out of dead ends now and then
    if (i % 400 > 340) tick({ [Object.keys(DIRS)[(i / 400 | 0) % 4]]: 1 }); else tick(h);
  }
  throw Error('fight never ended: ' + where());
}
const at = id => assert.equal(g.room.id, id, where());
const has = sp => assert(g.s.spells.includes(sp), 'missing ' + sp);

tick({}, 'start'); settle(); at('world:1,2');
go(3, 2); settle(); at('home:0,0'); go(5, 3); face('up'); tick({}, 'a'); assert(g.dialog, 'elder is silent'); settle();
go(5, 6); settle(); at('world:1,2');
exit('left'); exit('down'); at('world:0,3'); go(5, 5); settle(); at('crypt:0,1');
exit('right'); fight(); go(6, 4); assert.equal(g.s.keys.crypt, 1); exit('left');
go(4, 1); unlock('up');
exit('up'); fight(); exit('right'); fight(); go(5, 3); settle(); has('ember');
exit('left'); exit('down'); go(5, 6); settle(); at('world:0,3');
console.log('ember rune at', (g.s.time / 60).toFixed(), 's');

exit('up'); exit('right'); exit('up'); at('world:1,1'); go(4, 2); cast('ember', 'up'); exit('up'); go(2, 6); settle(); assert.equal(g.s.maxmp, 12); exit('down');
exit('down'); exit('right'); exit('right'); at('world:3,2'); go(4, 2); cast('ember', 'up'); exit('up'); go(4, 2); settle(); at('frost:0,1');
go(2, 4); cast('ember', 'down'); go(7, 4); cast('ember', 'down'); exit('right');
go(4, 2); cast('ember', 'up'); exit('up');
for (const [x, y, d] of [[1, 2, 'up'], [8, 2, 'up'], [1, 5, 'down'], [8, 5, 'down']]) { go(x, y); cast('ember', d); }
exit('left'); fight(); go(4, 3); settle(); has('frost');
exit('right'); exit('down'); exit('left'); go(5, 6); settle(); at('world:3,1');
console.log('frost rune at', (g.s.time / 60).toFixed(), 's');

exit('down'); exit('left'); exit('left'); exit('down'); exit('right'); at('world:2,3'); go(5, 3); cast('frost', 'right'); exit('right'); go(6, 4); settle(); assert.equal(g.s.maxhp, 8);
exit('left'); go(8, 3); cast('frost', 'left'); exit('left'); exit('up'); exit('up'); exit('left'); at('world:0,1');
go(6, 3); cast('frost', 'up'); exit('up'); go(4, 1); settle(); at('gale:1,1');
go(4, 3); cast('frost', 'up'); exit('up'); go(4, 5); cast('frost', 'up'); go(4, 2); settle(); assert.equal(g.s.keys.gale, 1);
exit('down'); go(4, 0); if (g.room.tiles[1][4] === '~') cast('frost', 'down');
go(1, 3); unlock('left'); exit('left');
for (const [x, y, d] of [[8, 2, 'up'], [8, 5, 'down']]) { go(x, y); cast('ember', d); }
go(4, 3); cast('frost', 'left');
for (const [x, y, d] of [[1, 2, 'up'], [1, 5, 'down']]) { go(x, y); cast('ember', d); }
go(4, 3); cast('frost', 'up');
exit('up'); fight(); go(5, 3); settle(); has('gale');
exit('down'); go(4, 1); cast('frost', 'down'); exit('right'); go(5, 6); settle(); at('world:0,0');
console.log('gale rune at', (g.s.time / 60).toFixed(), 's');

exit('down'); go(4, 1); cast('frost', 'down'); exit('right');
// east over the Long Drop to the desert
exit('down'); talk(8, 6, 'up'); settle(); assert(g.s.flags['stone:1,2']);
exit('right'); exit('right'); exit('right'); at('world:4,2'); go(1, 3); cast('gale', 'right'); exit('up'); exit('right'); at('world:5,1');
exit('left'); exit('up'); exit('right'); go(1, 3); cast('frost', 'right'); go(4, 3); settle(); assert.equal(g.s.flies, 1);
if (g.room.tiles[3][6] === '~') cast('frost', 'right');
exit('right'); go(8, 1); settle(); go(5, 2); settle(); at('vault:1,2');
exit('right'); go(2, 3); cast('gale', 'right'); go(5, 3); cast('gale', 'right'); go(8, 3); settle(); assert.equal(g.s.keys.vault, 1);
go(7, 3); cast('gale', 'left'); go(4, 3); cast('gale', 'left'); exit('left'); exit('left'); fight(); go(4, 3); settle(); exit('right');
go(4, 1); unlock('up'); exit('up'); go(4, 6); cast('frost', 'up');
for (const x of [1, 8]) { go(x, 3); cast('ember', 'up'); }
go(4, 2); cast('gale', 'up'); if (g.room.id === 'vault:1,1') exit('up'); at('vault:1,0'); fight(); go(5, 3); settle(); has('storm');
exit('down'); if (pos()[1] < 2) { go(4, 0); cast('gale', 'down'); } go(4, 4); cast('frost', 'down'); exit('down'); go(5, 6); settle(); at('world:6,0');
console.log('storm rune at', (g.s.time / 60).toFixed(), 's');
// the tour: grottos, fireflies, waystones
exit('left'); go(1, 4) ; exit('left'); exit('down'); exit('right'); at('world:5,1'); talk(3, 6, 'left'); settle();
exit('right'); go(5, 3); cast('storm', 'up'); go(5, 1); settle(); at('grotto:0,0'); go(5, 2); settle(); go(5, 6); settle(); at('world:6,1');
exit('down'); exit('down'); at('world:6,3'); exit('left'); exit('left'); fight(); go(1, 3); settle(); go(2, 4); settle(); exit('right');
go(4, 5); cast('gale', 'down'); if (g.room.id === 'world:5,3') exit('down'); at('world:5,4');
exit('right'); go(4, 3); cast('storm', 'up'); go(4, 1); settle(); at('grotto:2,0'); go(4, 2); settle(); go(5, 6); settle();
exit('down'); go(8, 1); settle(); exit('left'); at('world:5,5'); talk(7, 2, 'up'); settle();
exit('left'); assert(g.room.id === 'world:4,5'); exit('right'); exit('up'); exit('left'); exit('left'); exit('down'); exit('left'); at('world:2,5');
go(4, 6); cast('frost', 'up'); go(4, 5); cast('frost', 'up'); go(4, 2); settle();
if (!path([4, 6])) cast('frost', 'down'); exit('left'); exit('left'); at('world:0,5'); exit('up'); go(1, 1); settle(); exit('right'); at('world:1,4'); talk(7, 3, 'up'); settle();
exit('up'); exit('up'); at('world:1,2'); exit('left'); exit('down'); go(8, 1); settle(); assert.equal(g.s.flies, 8); exit('up'); exit('right');
talk(3, 5, 'left'); settle(); talk(3, 5, 'left'); settle(); assert(g.s.flags.flies8);
// waystones: hop to Dusthaven and back
const hop = name => { for (let i = 0; i < 3000 && g.dialog; i++) { const d = g.dialog, last = d.ask && d.n >= d.pages[d.i].length; if (last && !d.pages.join(' ').replace(/\n/g, ' ').includes(name) && d.sel === 0) tick({}, 'right'); else tick({}, ...(i % 2 ? ['a'] : [])); } settle(); };
talk(8, 6, 'up'); hop('Dusthaven'); at('world:5,1'); talk(3, 6, 'left'); hop('Runewood'); at('world:1,2');
console.log('everything found at', (g.s.time / 60).toFixed(), 's; hearts', g.s.maxhp / 2, 'magic', g.s.maxmp);
exit('up'); exit('right'); go(1, 3); cast('storm', 'up'); go(1, 1); settle(); at('grotto:4,0'); go(5, 2); settle(); go(5, 6); settle(); exit('up'); at('world:2,0');
go(5, 6); cast('gale', 'up'); assert(pos()[1] < 5, 'dash fell short ' + where());
exit('right'); go(4, 3); cast('gale', 'right'); go(7, 3); settle(); assert.equal(g.s.maxhp, 14);
go(6, 3); cast('gale', 'left'); exit('left'); go(4, 2); settle(); at('tower:0,3');
fight(); exit('up'); go(4, 6); cast('frost', 'up'); go(2, 3); cast('gale', 'up'); go(3, 1); cast('ember', 'right'); exit('up'); at('tower:0,1');
// saving and loading must land at the antechamber
{ const h = new Game({ load: () => JSON.parse(store) }); h.continueGame(); assert.equal(h.room.id, 'tower:0,1'); assert.equal(h.s.spells.length, 4); }
exit('up'); at('tower:0,0'); fight(); go(5, 3); settle();
assert.equal(g.mode, 'end', where());
console.log('quest complete at', (g.s.time / 60).toFixed(), 's');
assert.deepEqual([...missing], [], 'text shown without a translation');
