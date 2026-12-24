// Game rules. No DOM in here, so the test bot can play it in Node.
import { MAPS, SOLID, START, TALK, ITEM_TEXT, STONES, FLIES, objective } from './maps.js';

import { t } from './lang.js';

export const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
const OPP = { up: 'down', down: 'up', left: 'right', right: 'left' };
const HOSTILE = {
  slime: { hp: 2 }, bat: { hp: 1, fly: 1 }, skeleton: { hp: 3 }, wisp: { hp: 2, fly: 1 },
  knight: { hp: 5 }, mage: { hp: 4, fly: 1 }, bigslime: { hp: 8, size: 24 }, king: { hp: 18, size: 24, fly: 1 },
  crab: { hp: 2 }, toad: { hp: 3 }, scorpion: { hp: 3 }, golem: { hp: 12, size: 24 },
};
export const SPELL_COST = 2;
const hit = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
const rnd = n => Math.floor(Math.random() * n);

export class Game {
  constructor({ sfx = () => {}, music = () => {}, save = () => {}, load = () => null } = {}) {
    Object.assign(this, { sfx, music, saveFn: save, loadFn: load });
    this.t = 0; this.mode = 'title'; this.menu = 0; this.fx = []; this.shake = 0; this.flash = 0; this.fade = 0;
    this.hasSave = !!load();
    this.music('title');
  }

  // ---- lifecycle
  newGame() {
    this.s = { hp: 6, maxhp: 6, mp: 8, maxmp: 8, glims: 0, keys: {}, spells: [], spell: 0, elixir: 0, flies: 0, flags: {}, visited: {}, time: 0, deaths: 0 };
    this.setCheckpoint(START); this.enter(...START);
    this.say(['Wren wakes to a dark morning. The Great Lantern on the hill is out.', 'The Elder will know what to do. The house with the left door is theirs.']);
  }
  continueGame() {
    const d = this.loadFn();
    if (!d) return this.newGame();
    this.s = d.s; this.checkpoint = d.checkpoint;
    this.enter(...d.checkpoint);
  }
  save() { this.saveFn({ v: 2, s: this.s, checkpoint: this.checkpoint }); this.hasSave = true; }
  setCheckpoint(c) { this.checkpoint = c; }

  // ---- rooms
  enter(map, rx, ry, tx, ty, dir = 'up') {
    this.p = { x: tx * 16, y: ty * 16 - 3, dir, inv: 0, atk: 0, cast: 0, dash: 0, walk: 0, kx: 0, ky: 0, regen: 0 };
    this.setRoom(map, rx, ry);
    this.mode = 'play'; this.fade = 3;
  }
  setRoom(map, rx, ry) {
    const def = MAPS[map].rooms[`${rx},${ry}`], f = this.s.flags, id = `${map}:${rx},${ry}`;
    const base = def.base || MAPS[map].base;
    const tiles = def.tiles.map((row, y) => [...row].map((c, x) => {
      if ((c === 'b' || c === '%') && f[`${id}:${x},${y}`]) return base;
      if (c === 'L' && f[id + ':lock']) return base;
      if (c === 'X' && f[id + ':open']) return base;
      if (c === 'l' && f[id + ':open']) return 'i';
      if (c === 'Z' && this.s.spells.length === 4) return 'D';
      return c;
    }));
    this.room = { map, rx, ry, def, id, base, tiles, ents: [], shots: [], items: [], age: 0 };
    this.fx = [];
    this.safe = { x: this.p.x, y: this.p.y };
    for (const [type, x, y] of def.ents) {
      if (HOSTILE[type] && def.clear && f[id + ':clear']) continue;
      this.spawn(type, x * 16, y * 16);
    }
    this.placeItems();
    if (map === 'world') { this.s.visited[`${rx},${ry}`] = 1; this.s.last = ['world', rx, ry]; }
    if (def.checkpoint) this.setCheckpoint([map, rx, ry, 5, 6]);
    this.banner = { text: t(def.name), t: this.lastName === def.name ? 0 : 100 };
    this.lastName = def.name;
    this.music(def.music && !f[id + ':clear'] ? def.music : MAPS[map].music);
    this.save();
  }
  spawn(type, x, y) {
    const h = HOSTILE[type], z = h?.size || 16;
    const e = { type, x, y, w: z, h: z, hp: h?.hp || 0, max: h?.hp || 0, hostile: !!h, fly: h?.fly, t: rnd(60), inv: 0, ice: 0, vx: 0, vy: 0, kx: 0, ky: 0, dir: 'down' };
    if (type === 'king') Object.assign(e, { veil: 'ice', stun: 0, t: 0 });
    this.room.ents.push(e);
    return e;
  }
  placeItems() {
    const r = this.room, f = this.s.flags;
    r.def.items.forEach(([kind, x, y, need], i) => {
      const key = `${r.id}:item${i}`;
      if (f[key] || (need && !f[`${r.id}:${need}`]) || r.items.some(o => o.key === key)) return;
      r.items.push({ kind, key, x: x * 16, y: y * 16, t: 0 });
    });
  }
  tile(tx, ty) {
    if (tx < 0 || ty < 0 || tx > 9 || ty > 7) {
      // Look at the real tile next door, so nobody walks off the ice into a tree.
      const dx = tx < 0 ? -1 : tx > 9 ? 1 : 0, dy = ty < 0 ? -1 : ty > 7 ? 1 : 0, c = this.neighbour(dx, dy)?.tiles[ty - dy * 8][tx - dx * 10];
      return !c || (SOLID.has(c) && !'~bLX%'.includes(c)) ? '#' : ' ';
    }
    return this.room.tiles[ty][tx];
  }
  neighbour(dx, dy) { const { map, rx, ry } = this.room; return MAPS[map].rooms[`${rx + dx},${ry + dy}`]; }
  setTile(x, y, c) { this.room.tiles[y][x] = c; this.room.dirty = true; }
  each(ch, fn) { this.room.tiles.forEach((r, y) => r.forEach((c, x) => c === ch && fn(x, y))); }

  boxTiles(b) {
    const out = [];
    for (let y = Math.floor(b.y / 16); y <= Math.floor((b.y + b.h - 1) / 16); y++)
      for (let x = Math.floor(b.x / 16); x <= Math.floor((b.x + b.w - 1) / 16); x++) out.push([x, y, this.tile(x, y)]);
    return out;
  }
  feet(x = this.p.x, y = this.p.y) { return { x: x + 3, y: y + 7, w: 10, h: 8 }; }
  canStand(x, y, dashing) {
    const b = this.feet(x, y);
    if (this.boxTiles(b).some(([, , c]) => SOLID.has(c) && !(dashing && c === '~'))) return false;
    return !this.room.ents.some(e => !e.hostile && hit(b, { x: e.x + 2, y: e.y + 4, w: 12, h: 11 }));
  }

  // ---- dialogue
  // Pages are English keys, or [key, values]. They are translated here.
  say(pages, done, lines = 3) {
    this.dialog = { pages: pages.flatMap(p => paginate(t(p), lines)), i: 0, n: 0, done };
  }
  ask(text, yes, no) { this.say([text], null, 2); this.dialog.ask = yes; this.dialog.no = no; this.dialog.sel = 0; }
  heal() { this.s.hp = this.s.maxhp; this.s.mp = this.s.maxmp; this.sfx('heal'); }

  // ---- main tick. inp: {up,down,left,right,a,b} held; pressed: Set of names
  step(inp, pressed) {
    this.t++;
    if (this.shake) this.shake--;
    if (this.flash) this.flash--;
    if (this.fade && this.mode === 'play' && this.t % 4 === 0) this.fade--;
    this.fx = this.fx.filter(f => { f.x += f.vx || 0; f.y += f.vy || 0; return --f.t > 0; });
    if (this.dialog) return this.stepDialog(pressed);
    this['m_' + this.mode](inp, pressed);
  }
  stepDialog(pressed) {
    const d = this.dialog, page = d.pages[d.i], act = pressed.has('a') || pressed.has('b') || pressed.has('start');
    if (d.n < page.length) {
      d.n++;
      if (d.n % 3 === 0) this.sfx('blip');
      if (act) d.n = page.length;
      return;
    }
    if (d.ask && d.i === d.pages.length - 1) {
      if (['left', 'right', 'up', 'down'].some(k => pressed.has(k))) { d.sel ^= 1; this.sfx('blip'); }
      if (act) { this.dialog = null; if (d.sel === 0 && !pressed.has('b')) d.ask(); else if (!pressed.has('b')) d.no?.(); }
      return;
    }
    if (act) { d.n = 0; if (++d.i >= d.pages.length) { this.dialog = null; d.done?.(); } }
  }
  m_title(inp, pressed) {
    if (this.hasSave && (pressed.has('up') || pressed.has('down') || pressed.has('select'))) { this.menu ^= 1; this.sfx('blip'); }
    if (pressed.has('start') || pressed.has('a')) {
      this.sfx('open');
      if (this.hasSave && this.menu === 0) this.continueGame(); else this.newGame();
    }
  }
  m_pause(inp, pressed) {
    if (pressed.has('start') || pressed.has('b') || pressed.has('a')) { this.mode = 'play'; this.sfx('blip'); }
  }
  m_scroll() {
    const sc = this.scroll;
    if (++sc.t >= sc.len) { this.mode = 'play'; this.scroll = null; }
  }
  m_warp() {
    const w = this.warp;
    if (++w.t % 5 === 0) this.fade = Math.min(3, this.fade + 1);
    if (w.t >= 22) { this.enter(...w.to); this.setCheckpoint(w.to); this.save(); }
  }
  m_dead(inp, pressed) {
    if (++this.deadT > 60 && (pressed.has('a') || pressed.has('start'))) {
      this.s.hp = this.s.maxhp; this.s.mp = this.s.maxmp;
      this.enter(...this.checkpoint); this.save();
    }
  }
  m_end(inp, pressed) {
    if (++this.endT > 240 && (pressed.has('a') || pressed.has('start'))) { this.mode = 'title'; this.menu = 0; this.fade = 0; this.music('title'); }
  }

  m_play(inp, pressed) {
    const { p, s, room } = this;
    s.time++; room.age++;
    if (room.age === 12 && room.def.music === 'boss' && !s.flags.metKing) {
      s.flags.metKing = 1;
      return this.say(['HOLLOW KING: A candle dares walk into my dark?', 'My veil turns every blow. Ice, then fire, then ice. Break it if you can!']);
    }
    if (this.banner.t) this.banner.t--;
    if (p.inv) p.inv--;
    if (p.atk) p.atk--;
    if (p.cast) p.cast--;
    if (s.mp < s.maxmp && ++p.regen >= 50) { p.regen = 0; s.mp++; }

    if (p.fall) { if (--p.fall === 0) { this.p.x = this.safe.x; this.p.y = this.safe.y; this.hurt(1, null, true); } return this.stepWorld(); }
    if (pressed.has('start')) { this.mode = 'pause'; this.sfx('blip'); return; }
    if (pressed.has('select') && s.spells.length > 1) { s.spell = (s.spell + 1) % s.spells.length; this.sfx('blip'); }

    if (p.dash) this.stepDash();
    else {
      if (pressed.has('a') && !p.atk && !this.interact()) this.swing();
      if (this.dialog) return;
      if (pressed.has('b')) this.cast();
      this.walk(inp);
    }
    if (p.atk > 4) this.swingHits();
    if (this.mode !== 'play') return;
    this.checkGround();
    if (this.mode !== 'play') return;
    this.stepWorld();
  }

  // ---- player
  walk(inp) {
    const p = this.p;
    let dx = (inp.right ? 1 : 0) - (inp.left ? 1 : 0), dy = (inp.down ? 1 : 0) - (inp.up ? 1 : 0);
    if (Math.abs(p.kx) + Math.abs(p.ky) > .3) {
      if (this.canStand(p.x + p.kx, p.y)) p.x += p.kx;
      if (this.canStand(p.x, p.y + p.ky)) p.y += p.ky;
      p.kx *= .8; p.ky *= .8;
    }
    if (!dx && !dy) { p.walk = 0; return; }
    p.walk++;
    if (!p.atk) {
      const want = dx && dy ? (DIRS[p.dir][0] === dx || DIRS[p.dir][1] === dy ? p.dir : dx > 0 ? 'right' : 'left')
        : dx ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up';
      p.dir = want;
    }
    const mud = this.tile(Math.floor((p.x + 8) / 16), Math.floor((p.y + 11) / 16)) === 'm';
    const v = (p.atk ? .5 : mud ? .65 : 1.15) * (dx && dy ? .75 : 1);
    const mx = dx && this.canStand(p.x + dx * v, p.y), my = dy && this.canStand(p.x, p.y + dy * v);
    if (mx) p.x += dx * v;
    if (my && this.canStand(p.x, p.y + dy * v)) p.y += dy * v;
    // Slide round corners so that thumbs need not be pixel perfect.
    if (dx && !dy && !mx) this.nudge('y', dx, 0);
    if (dy && !dx && !my) { if (!this.unlock(dx, dy)) this.nudge('x', 0, dy); }
    if (dx && !mx) this.unlock(dx, 0);
  }
  nudge(axis, dx, dy) {
    const p = this.p;
    for (let i = 1; i <= 7; i++) for (const sgn of [-1, 1]) {
      const x = p.x + dx * 2 + (axis === 'x' ? sgn * i : 0), y = p.y + dy * 2 + (axis === 'y' ? sgn * i : 0);
      if (this.canStand(x, y)) {
        const nx = p.x + (axis === 'x' ? sgn : 0), ny = p.y + (axis === 'y' ? sgn : 0);
        if (this.canStand(nx, ny)) { p.x = nx; p.y = ny; }
        return;
      }
    }
  }
  unlock(dx, dy) {
    const { p, s, room } = this, b = this.feet(p.x + dx * 3, p.y + dy * 3);
    if (!s.keys[room.map] || !this.boxTiles(b).some(t => t[2] === 'L')) return false;
    s.keys[room.map]--; s.flags[room.id + ':lock'] = 1;
    this.each('L', (x, y) => { this.setTile(x, y, room.base); this.puff(x * 16, y * 16); });
    this.sfx('open'); this.save();
    return true;
  }
  ahead(d = 12) {
    const p = this.p, [dx, dy] = DIRS[p.dir];
    return { x: p.x + 8 + dx * d, y: p.y + 10 + dy * d };
  }
  interact() {
    const { room } = this, a = this.ahead(13), box = { x: a.x - 4, y: a.y - 4, w: 8, h: 8 };
    let npc = room.ents.find(e => !e.hostile && hit(box, { x: e.x, y: e.y, w: 16, h: 16 }));
    const tx = Math.floor(a.x / 16), ty = Math.floor(a.y / 16), c = this.tile(tx, ty), k = `${tx},${ty}`;
    if (c === 'c') {
      if (room.def.shop?.[k]) { this.buy(k); return true; }
      npc = room.ents.find(e => !e.hostile);
    }
    if (npc) { npc.dir = OPP[this.p.dir]; const talk = TALK[npc.type](this); if (talk) this.say(talk.pages || talk, talk.done); return true; }
    const text = room.def.signs?.[k]
      || (c === 'Z' && 'Four empty sockets glow on the door: a flame, a snowflake, a gust of wind, a bolt.')
      || (c === 'L' && 'It is locked.') || (c === '%' && 'The rock is cracked right through. A great shock might shatter it.') || (c === 'g' && 'The name has worn away.')
      || (c === 'k' && 'Shelves of very old, very dull books.');
    if (!text) return false;
    this.say([text]);
    return true;
  }
  soldKey(k) { return `sold:${this.room.map}:${k}`; }
  // Waystones: touch one to wake it, then hop between any you have woken.
  waystone() {
    const { room, s } = this, here = `${room.rx},${room.ry}`, known = k => s.flags['stone:' + k];
    const fresh = !known(here);
    s.flags['stone:' + here] = 1;
    const list = Object.keys(STONES).filter(k => k !== here && known(k));
    const offer = i => {
      if (i >= list.length) return this.say(['The waystone hums quietly.']);
      const [x, y] = list[i].split(',').map(Number);
      this.ask(['Travel to {place}?', { place: t(MAPS.world.rooms[list[i]].name) }], () => { this.mode = 'warp'; this.warp = { t: 0, to: ['world', x, y, ...STONES[list[i]], 'down'] }; this.sfx('gale'); }, () => offer(i + 1));
    };
    if (fresh) { this.sfx('secret'); this.save(); return { pages: [list.length ? 'The waystone wakes and calls to the others.' : 'The waystone wakes. Wake another, and you can travel between them.'], done: () => list.length && offer(0) }; }
    offer(0);
    return null;
  }
  buy(k) {
    const s = this.s, [kind, price] = this.room.def.shop[k], flag = this.soldKey(k), who = this.room.map === 'shop' ? 'PIP' : 'ZAZA';
    const names = { elixir: 'Phoenix elixir', mana: 'Mana vessel', 'heart+': 'Heart vessel' };
    if (s.flags[flag] || (kind === 'elixir' && s.elixir)) return this.say([kind === 'elixir' ? ['{who}: One elixir per wizard. House rule.', { who }] : ['{who}: All sold out of that one!', { who }]]);
    this.ask(['{item} for {price} glims?', { item: t(names[kind]), price }], () => {
      if (s.glims < price) return this.say([['{who}: Bit short on glims, friend. Try smashing some pots. Not mine.', { who }]]);
      s.glims -= price;
      if (kind !== 'elixir') s.flags[flag] = 1;
      this.gain(kind);
      this.save();
    });
  }
  swing() { this.p.atk = 14; this.p.hits = new Set(); this.sfx('swing'); }
  swingHits() {
    const { p, room } = this, a = this.ahead(13), wide = p.dir === 'up' || p.dir === 'down';
    const box = { x: a.x - (wide ? 11 : 8), y: a.y - (wide ? 8 : 11), w: wide ? 22 : 16, h: wide ? 16 : 22 };
    for (const e of room.ents) if (e.hostile && !p.hits.has(e) && hit(box, { x: e.x + 1, y: e.y + 1, w: e.w - 2, h: e.h - 2 })) {
      p.hits.add(e); this.damage(e, e.ice ? 2 : 1, 'sword', p.dir);
    }
    for (const o of room.shots) if (o.foe && hit(box, { x: o.x - 4, y: o.y - 4, w: 8, h: 8 })) {
      o.foe = false; o.kind = 'orb'; o.life = 90; o.vx *= -1.5; o.vy *= -1.5; this.sfx('clang');
    }
    for (const [x, y, c] of this.boxTiles({ x: a.x - 5, y: a.y - 5, w: 10, h: 10 })) if (c === '"' || c === 'p') this.smash(x, y, c);
  }
  smash(x, y, c) {
    this.setTile(x, y, this.room.base === 's' ? 's' : this.room.base);
    this.sfx(c === 'p' ? 'smash' : 'cut');
    this.puff(x * 16, y * 16, c === 'p' ? 'shard' : 'leaf');
    this.drop(x * 16, y * 16, c === 'p' ? .8 : .4);
  }
  cast() {
    const { p, s } = this, spell = s.spells[s.spell];
    if (!spell || p.cast) return;
    if (s.mp < SPELL_COST) { this.sfx('empty'); return; }
    s.mp -= SPELL_COST; p.regen = -20; p.cast = 18; this.sfx(spell);
    const [dx, dy] = DIRS[p.dir];
    if (spell === 'gale') { p.dash = 11; p.inv = Math.max(p.inv, 16); return; }
    this.room.shots.push({ kind: spell, x: p.x + 8 + dx * 6, y: p.y + 9 + dy * 6, vx: dx * 2.5, vy: dy * 2.5, life: spell === 'frost' ? 24 : 40, hits: new Set() });
    if (spell === 'storm') { const o = this.room.shots.at(-1); o.vx *= 2; o.vy *= 2; o.trail = []; }
  }
  stepDash() {
    const p = this.p, [dx, dy] = DIRS[p.dir];
    p.dash--;
    for (let i = 0; i < 4; i++) {
      if (!this.canStand(p.x + dx, p.y + dy, true)) { p.dash = 0; break; }
      p.x += dx; p.y += dy;
    }
    this.fx.push({ kind: 'wind', x: p.x, y: p.y, t: 10, dir: p.dir });
  }
  checkGround() {
    const { p, room } = this;
    if (p.x < -6 || p.x > 148 || p.y < -10 || p.y > 116) {
      const dx = p.x < -6 ? -1 : p.x > 148 ? 1 : 0, dy = dx ? 0 : p.y < -10 ? -1 : 1;
      if (this.neighbour(dx, dy)) return this.scrollTo(dx, dy);
    }
    if (p.dash) return;
    const cx = p.x + 8, cy = p.y + 11, tx = Math.floor(cx / 16), ty = Math.floor(cy / 16), c = this.tile(tx, ty);
    const w = room.def.warps?.[`${tx},${ty}`];
    if (w && c !== 'Z') { this.mode = 'warp'; this.warp = { t: 0, to: w }; this.sfx('stairs'); return; }
    if (c === 'O' || c === '~') { p.fall = 28; p.fx = c; p.x = tx * 16; p.y = ty * 16 - 3; this.sfx(c === 'O' ? 'fall' : 'splash'); }
  }
  scrollTo(dx, dy) {
    const old = this.room, p = this.p;
    p.dash = 0; p.kx = p.ky = 0;
    if (dx) p.x = dx < 0 ? 146 : -2; else p.y = dy < 0 ? 112 : -6;
    this.setRoom(old.map, old.rx + dx, old.ry + dy);
    for (const [x, y, c] of this.boxTiles(this.feet())) if (c === '~') this.setTile(x, y, 'I'); // came over the ice
    this.mode = 'scroll';
    this.scroll = { from: old, dx, dy, t: 0, len: dx ? 34 : 28 };
  }
  hurt(n, from, fell) {
    const { p, s } = this;
    if (!fell && (p.inv || p.dash || p.fall || this.god)) return;
    if (!this.god) s.hp -= n;
    p.inv = 60; this.shake = 8; this.sfx('hurt');
    if (from) {
      const dx = p.x - from.x, dy = p.y - from.y, d = Math.hypot(dx, dy) || 1;
      p.kx = dx / d * 3; p.ky = dy / d * 3;
    }
    if (s.hp > 0) return;
    if (s.elixir) { s.elixir = 0; this.heal(); this.flash = 20; p.inv = 120; this.say(['The phoenix elixir burns bright. You rise again!']); return; }
    s.hp = 0; s.deaths++; this.mode = 'dead'; this.deadT = 0; this.music(null); this.sfx('die');
  }

  // ---- items
  drop(x, y, chance) {
    if (Math.random() > chance) return;
    const s = this.s, r = Math.random();
    const kind = s.hp < s.maxhp && r < .35 ? 'heart' : s.spells.length && s.mp < s.maxmp && r < .55 ? 'spark' : 'glim';
    this.room.items.push({ kind, x, y, t: 0, life: 480 });
  }
  gain(kind) {
    const s = this.s;
    if (kind === 'heart') { s.hp = Math.min(s.maxhp, s.hp + 2); return this.sfx('heart'); }
    if (kind === 'spark') { s.mp = Math.min(s.maxmp, s.mp + 4); return this.sfx('heart'); }
    if (kind === 'glim') { s.glims = Math.min(99, s.glims + 1); return this.sfx('coin'); }
    if (kind === 'purse') s.glims = Math.min(99, s.glims + 20);
    if (kind === 'firefly') s.flies++;
    if (kind === 'key') s.keys[this.room.map] = (s.keys[this.room.map] || 0) + 1;
    if (kind === 'heart+') { s.maxhp += 2; s.hp = s.maxhp; }
    if (kind === 'mana') { s.maxmp += 4; s.mp = s.maxmp; }
    if (kind === 'elixir') s.elixir = 1;
    if (['ember', 'frost', 'gale', 'storm'].includes(kind)) { s.spells.push(kind); s.spell = s.spells.length - 1; s.hp = s.maxhp; s.mp = s.maxmp; this.flash = 16; }
    this.sfx('fanfare');
    this.p.hold = kind;
    const pages = [kind === 'firefly' ? ['A lost firefly! That makes {n} of {all}.', { n: s.flies, all: FLIES }] : ITEM_TEXT[kind]];
    if (kind === 'firefly' && s.flies === 1) pages.push('A little girl in Runewood is missing hers.');
    if (s.spells.length === 4 && kind === 'storm') pages.push('Far to the west, a great seal cracks. The Hollow Tower is open.');
    this.say(pages, () => { this.p.hold = null; if (kind === 'lantern') this.win(); });
  }
  win() {
    this.s.flags.won = 1;
    this.setCheckpoint(START); this.save();
    this.mode = 'end'; this.endT = 0; this.fade = 0; this.music('title');
  }

  // ---- world
  stepWorld() {
    const { room, p, s } = this, f = s.flags;
    for (const it of [...room.items]) {
      it.t++;
      if (it.life && it.t > it.life) { room.items.splice(room.items.indexOf(it), 1); continue; }
      if (it.t > 8 && !p.fall && hit({ x: p.x + 2, y: p.y + 2, w: 12, h: 14 }, { x: it.x + 3, y: it.y + 3, w: 10, h: 10 })) {
        room.items.splice(room.items.indexOf(it), 1);
        if (it.key) f[it.key] = 1;
        this.gain(it.kind);
        if (it.key) this.save();
      }
    }
    for (const o of [...room.shots]) this.stepShot(o);
    room.shots = room.shots.filter(o => o.life > 0);
    if (room.age > 24) for (const e of [...room.ents]) if (e.hostile) this.stepFoe(e);
    room.ents = room.ents.filter(e => !e.dead);
    if (room.def.clear && !f[room.id + ':clear'] && !room.ents.some(e => e.hostile)) {
      f[room.id + ':clear'] = 1;
      if (room.def.clear === 'open') this.openShutters(); else this.sfx('secret');
      this.placeItems(); this.save();
    }
  }
  openShutters() {
    const r = this.room;
    this.s.flags[r.id + ':open'] = 1; this.shake = 10; this.sfx('secret');
    this.each('X', (x, y) => { this.setTile(x, y, r.base); this.puff(x * 16, y * 16); });
    this.save();
  }
  puff(x, y, kind = 'puff') {
    for (const [vx, vy] of [[-.7, -.7], [.7, -.7], [-.7, .5], [.7, .5]]) this.fx.push({ kind, x: x + 4, y: y + 4, vx, vy, t: 16 });
  }
  stepShot(o) {
    const room = this.room;
    o.life--; o.x += o.vx; o.y += o.vy;
    if (o.x < 0 || o.y < 0 || o.x >= 160 || o.y >= 128) { o.life = 0; return; }
    const tx = Math.floor(o.x / 16), ty = Math.floor(o.y / 16), c = this.tile(tx, ty);
    if (o.foe) {
      if (hit({ x: o.x - 3, y: o.y - 3, w: 6, h: 6 }, { x: this.p.x + 3, y: this.p.y + 4, w: 10, h: 11 })) { if (!this.p.inv) o.life = 0; this.hurt(1, o); }
      if (SOLID.has(c) && c !== '~') o.life = 0;
      return;
    }
    if (o.kind === 'frost' && c === '~') { this.setTile(tx, ty, 'I'); this.sfx('ice'); }
    if (o.trail) { o.trail.push([o.x, o.y]); if (o.trail.length > 6) o.trail.shift(); }
    if ((o.kind === 'ember' && c === 'b') || (o.kind === 'storm' && c === '%')) {
      this.sfx(c === 'b' ? 'burn' : 'smash'); if (c === '%') this.shake = 12; o.life = 0;
      const burn = (x, y) => {
        if (this.tile(x, y) !== c) return;
        this.s.flags[`${room.id}:${x},${y}`] = 1; this.setTile(x, y, room.base);
        if (c === 'b') this.fx.push({ kind: 'flame', x: x * 16, y: y * 16, t: 30 }); else this.puff(x * 16, y * 16, 'shard');
        for (const [dx, dy] of Object.values(DIRS)) burn(x + dx, y + dy);
      };
      burn(tx, ty); this.save(); return;
    }
    if (o.kind === 'ember' && c === '"') this.smash(tx, ty, c);
    if (o.kind === 'ember' && c === 'l') {
      this.setTile(tx, ty, 'i'); this.sfx('burn'); o.life = 0;
      if (room.def.torches && !room.tiles.flat().includes('l')) this.openShutters();
      return;
    }
    for (const e of room.ents) if (e.hostile && o.life > 0 && !o.hits?.has(e) && hit({ x: o.x - 5, y: o.y - 5, w: 10, h: 10 }, e)) {
      if (o.kind === 'storm') o.hits.add(e); else o.life = 0;
      this.damage(e, 2, o.kind, Math.abs(o.vx) > Math.abs(o.vy) ? (o.vx > 0 ? 'right' : 'left') : o.vy > 0 ? 'down' : 'up');
    }
    if (SOLID.has(c) && c !== '~') { o.life = 0; this.puff(o.x - 8, o.y - 8, 'dot'); }
  }
  damage(e, n, kind, dir) {
    if (e.inv || e.dead) return;
    if (e.type === 'king' && e.veil) {
      if (kind === 'orb' || (e.veil === 'ice' ? kind === 'ember' : kind === 'frost')) {
        e.veil = null; e.stun = 170; this.shake = 12; this.flash = 6; this.sfx('smash'); this.puff(e.x + 4, e.y + 4, 'shard');
      } else this.sfx('clang');
      e.inv = 12; return;
    }
    if (e.type === 'king' && kind !== 'sword') n = 1;
    if (e.type === 'knight' && !e.dizzy && !e.ice && kind !== 'frost' && kind !== 'storm' && dir === OPP[e.dir]) { this.sfx('clang'); e.inv = 10; this.knock(e, dir, 1.5); this.p.kx = -DIRS[dir][0] * 2; this.p.ky = -DIRS[dir][1] * 2; return; }
    if (e.type === 'wisp') { if (kind === 'ember') { this.sfx('clang'); return; } if (kind === 'frost') n = 9; }
    if (kind === 'frost' && e.type !== 'king') { e.ice = e.w > 16 ? 60 : 130; n = Math.max(1, n - 1); }
    e.hp -= n; e.inv = 14; this.sfx('hit'); this.knock(e, dir, e.w > 16 ? 1 : 3);
    if (e.hp > 0) return;
    e.dead = true; this.puff(e.x + e.w / 2 - 8, e.y + e.h / 2 - 8); this.sfx('kill');
    if (e.type === 'bigslime') { for (const d of [0, 10, 20]) { const m = this.spawn('slime', e.x + d - 2, e.y + 6); m.inv = 20; } return; }
    if (e.type === 'king') { this.flash = 40; this.shake = 40; this.room.shots = []; for (const o of this.room.ents) o.dead = true; this.music(null); return; }
    this.drop(e.x, e.y, .6);
  }
  knock(e, dir, v) { e.kx = DIRS[dir][0] * v; e.ky = DIRS[dir][1] * v; }

  // ---- foes
  foeMove(e, dx, dy) {
    const ok = (x, y) => {
      if (x < 6 || y < 6 || x + e.w > 154 || y + e.h > 122) return false;
      return this.boxTiles({ x: x + 2, y: y + 4, w: e.w - 4, h: e.h - 5 }).every(([, , c]) => e.fly ? !SOLID.has(c) || '~bpgn%C'.includes(c) : !SOLID.has(c) && c !== 'O' && c !== 'U' && c !== 'D');
    };
    let moved = true;
    if (dx) { if (ok(e.x + dx, e.y)) e.x += dx; else moved = false; }
    if (dy) { if (ok(e.x, e.y + dy)) e.y += dy; else moved = false; }
    return moved;
  }
  shoot(e, kind, speed, spread = [0]) {
    const x = e.x + e.w / 2, y = e.y + e.h / 2, a = Math.atan2(this.p.y + 9 - y, this.p.x + 8 - x);
    for (const d of spread) this.room.shots.push({ kind, foe: true, x, y, vx: Math.cos(a + d) * speed, vy: Math.sin(a + d) * speed, life: 160 });
    this.sfx('shoot');
  }
  stepFoe(e) {
    const p = this.p;
    e.t++;
    if (e.inv) e.inv--;
    if (Math.abs(e.kx) + Math.abs(e.ky) > .3) { this.foeMove(e, e.kx, e.ky); e.kx *= .8; e.ky *= .8; }
    if (e.ice) { e.ice--; return; }
    const dx = p.x - e.x - (e.w - 16) / 2, dy = p.y - e.y - (e.h - 16) / 2, d = Math.hypot(dx, dy) || 1;
    const face = () => { e.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up'; };
    this['f_' + e.type](e, dx, dy, d, face);
    const m = e.w > 16 ? 4 : 3;
    if (!e.dead && !(e.type === 'king' && e.stun) && hit({ x: e.x + m, y: e.y + m, w: e.w - m * 2, h: e.h - m * 2 }, { x: p.x + 4, y: p.y + 5, w: 8, h: 10 }))
      this.hurt(e.type === 'knight' || e.w > 16 ? 2 : 1, e);
  }
  f_slime(e, dx, dy, d) {
    const c = e.t % 70;
    if (c === 40) { const near = d < 56 ? 1 : 0, a = near ? Math.atan2(dy, dx) : Math.random() * 6.28; e.vx = Math.cos(a) * .8; e.vy = Math.sin(a) * .8; }
    e.hop = c >= 40;
    if (e.hop) this.foeMove(e, e.vx, e.vy);
  }
  f_crab(e, dx, dy) {
    if (e.t % 50 === 0) e.vx = Math.abs(dy) < 14 ? Math.sign(dx) * 1.3 : [-.6, 0, .6][rnd(3)];
    if (!this.foeMove(e, e.vx, e.t % 100 < 30 ? Math.sign(dy) * .35 : 0)) e.vx *= -1;
  }
  f_toad(e, dx, dy, d) {
    const c = e.t % 110;
    if (c === 60) { e.vx = dx / d * 1.3; e.vy = dy / d * 1.3; }
    e.hop = c >= 60 && c < 88;
    if (e.hop) this.foeMove(e, e.vx, e.vy);
    if (c === 96 && d < 90) this.shoot(e, 'orb', 1);
  }
  f_scorpion(e, dx, dy, d, face) {
    if (e.rush) { const [vx, vy] = DIRS[e.dir]; if (!this.foeMove(e, vx * 1.9, vy * 1.9) || --e.rush === 0) { e.rush = 0; e.t = 1; } return; }
    if (e.wind) { if (--e.wind === 0) e.rush = 30; return; }
    if (e.t > 60 && d < 84 && Math.min(Math.abs(dx), Math.abs(dy)) < 6) { face(); e.wind = 18; return; }
    if (e.t % 45 === 0) e.dir = Object.keys(DIRS)[rnd(4)];
    const [vx, vy] = DIRS[e.dir]; if (e.t % 45 < 30) this.foeMove(e, vx * .6, vy * .6);
  }
  f_golem(e, dx, dy, d) {
    const c = e.t % 150, low = e.hp <= 6;
    if (c < 90) this.foeMove(e, dx / d * .4, dy / d * .4);
    e.wind = c >= 90 && c < 120;
    if (c === 120) {
      this.shake = 12; this.sfx('thud');
      const n = low ? 10 : 7, x = e.x + 12, y = e.y + 14, off = Math.random();
      for (let i = 0; i < n; i++) { const a = (i + off) / n * Math.PI * 2; this.room.shots.push({ kind: 'orb', foe: true, x, y, vx: Math.cos(a) * 1.1, vy: Math.sin(a) * 1.1, life: 130 }); }
    }
  }
  f_bigslime(e, dx, dy, d) {
    const c = e.t % 80;
    if (c === 36) { e.vx = dx / d * 1.2; e.vy = dy / d * 1.2; }
    e.hop = c >= 36;
    if (e.hop) this.foeMove(e, e.vx, e.vy);
    if (c === 79) { this.shake = 5; this.sfx('thud'); if (e.hp <= 5) this.shoot(e, 'orb', 1, [-.5, .5]); }
  }
  f_bat(e, dx, dy, d) {
    if (e.t % 90 === 0) { const a = Math.random() < .6 ? Math.atan2(dy, dx) : Math.random() * 6.28; e.vx = Math.cos(a) * .9; e.vy = Math.sin(a) * .9; }
    const on = e.t % 90 < 65;
    if (on && !this.foeMove(e, e.vx, e.vy + Math.sin(e.t / 5) * .5)) { e.vx *= -1; e.vy *= -1; }
    e.still = !on;
  }
  f_skeleton(e, dx, dy, d, face) {
    if (e.t % 60 === 0) { if (Math.random() < .5) face(); else e.dir = Object.keys(DIRS)[rnd(4)]; }
    const [vx, vy] = DIRS[e.dir];
    if (e.t % 60 < 42 && !this.foeMove(e, vx * .55, vy * .55)) e.dir = Object.keys(DIRS)[rnd(4)];
    if (e.t % 150 === 0 && d > 28) { face(); this.shoot(e, 'bone', 1.3); }
  }
  f_wisp(e, dx, dy, d) {
    const a = Math.atan2(dy, dx) + Math.sin(e.t / 25) * 1.2;
    this.foeMove(e, Math.cos(a) * .45, Math.sin(a) * .45);
    if (e.t % 170 === 0) this.shoot(e, 'fire', 1.1);
  }
  f_knight(e, dx, dy, d, face) {
    if (e.dizzy) { e.dizzy--; return; }
    if (e.wind) { if (--e.wind === 0) { e.charge = 50; this.sfx('swing'); } return; }
    if (e.charge) {
      const [vx, vy] = DIRS[e.dir];
      if (!this.foeMove(e, vx * 2.3, vy * 2.3) || --e.charge === 0) { e.charge = 0; e.dizzy = 75; this.shake = 6; this.sfx('thud'); }
      return;
    }
    face();
    if (e.t > 80 && Math.min(Math.abs(dx), Math.abs(dy)) < 5 && d < 110) { e.wind = 28; e.t = 0; return; }
    if (Math.abs(dx) < Math.abs(dy)) this.foeMove(e, Math.sign(dx) * .5, Math.sign(dy) * .25); else this.foeMove(e, Math.sign(dx) * .25, Math.sign(dy) * .5);
  }
  hide(e, spots) {
    this.puff(e.x + e.w / 2 - 8, e.y + e.h / 2 - 8);
    const far = spots.filter(([x, y]) => Math.hypot(x * 16 - this.p.x, y * 16 - this.p.y) > 36);
    const [x, y] = (far.length ? far : spots)[rnd(far.length || spots.length)];
    e.x = x * 16; e.y = y * 16; this.puff(e.x + e.w / 2 - 8, e.y + e.h / 2 - 8);
  }
  f_mage(e, dx, dy, d, face) {
    face();
    const c = e.t % 170;
    if (c === 50) this.shoot(e, 'orb', 1.3);
    if (c === 169) { this.hide(e, [[2, 2], [7, 2], [2, 5], [7, 5], [4, 2], [4, 5]]); this.sfx('gale'); }
  }
  f_king(e, dx, dy, d) {
    const angry = e.hp <= e.max / 2;
    if (e.stun) {
      if (--e.stun === 0) { e.last = e.last === 'ice' ? 'fire' : 'ice'; e.veil = e.last === 'ice' ? 'fire' : 'ice'; this.hide(e, [[1, 1], [7, 1], [4, 1], [1, 4], [7, 4]]); e.t = 0; this.sfx('gale'); }
      return;
    }
    this.foeMove(e, dx / d * (angry ? .5 : .35), dy / d * (angry ? .5 : .35) + Math.sin(e.t / 14) * .3);
    const c = e.t % (angry ? 90 : 120);
    if (c === 60) this.shoot(e, e.veil === 'fire' ? 'fire' : 'orb', angry ? 1.4 : 1.2, angry ? [-.5, 0, .5] : [-.25, .25]);
    if (e.t % 300 === 299) {
      this.hide(e, [[1, 1], [7, 1], [4, 1], [1, 4], [7, 4]]); this.sfx('gale');
      if (angry && this.room.ents.length < 3) this.spawn('bat', e.x + 4, e.y + 4);
    }
  }
}

export { objective };

// 24 characters per line, 3 lines per page (2 when a Yes/No sits underneath).
export function paginate(text, per = 3) {
  const lines = [];
  for (const para of text.split('\n')) {
    let line = '';
    for (const w of para.split(' ')) {
      if (line && (line + ' ' + w).length > 24) { lines.push(line); line = w; } else line = line ? line + ' ' + w : w;
    }
    lines.push(line);
  }
  const pages = [];
  for (let i = 0; i < lines.length; i += per) pages.push(lines.slice(i, i + per).join('\n'));
  return pages;
}
