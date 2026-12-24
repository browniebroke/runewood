// Draws the game at 160x144 in four greys, then maps the greys to the chosen palette.
import { SPRITES, glyph } from './art.js';
import { MAPS, FLIES } from './maps.js';
import { DIRS, objective, paginate } from './game.js';
import { t } from './lang.js';

export const PALETTES = {
  Moss: ['#e3eec0', '#aeba6e', '#5e7a3c', '#1d3318'],
  Ash: ['#f4f1ea', '#b9b4ab', '#6d6a70', '#1e1c26'],
  Ember: ['#ffeccb', '#f3a75c', '#b0433f', '#33152b'],
  Frost: ['#eefaf6', '#93cbd6', '#4672a8', '#1a1f4a'],
};
const G = ['#fff', '#aaa', '#555', '#000'], IDX = { a: 0, b: 1, c: 2, '#': 3 };
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingEnabled = false; return [c, x]; };

export class Renderer {
  constructor(canvas) {
    this.out = canvas.getContext('2d');
    [this.back, this.c] = mk(160, 144);
    this.img = this.out.createImageData(160, 144);
    this.bmp = {};
    for (const [k, rows] of Object.entries(SPRITES)) this.bmp[k] = this.bake(rows);
    this.glyphs = {};
    this.setPalette('Moss');
  }
  setPalette(name) { this.pal = (PALETTES[name] || PALETTES.Moss).map(h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16))); }
  bake(rows) {
    const w = rows[0].length, [cv, x] = mk(w, rows.length), [fl, y] = mk(w, rows.length);
    rows.forEach((r, j) => [...r].forEach((ch, i) => { if (ch !== '.') { x.fillStyle = G[IDX[ch]]; x.fillRect(i, j, 1, 1); } }));
    y.translate(w, 0); y.scale(-1, 1); y.drawImage(cv, 0, 0);
    return [cv, fl];
  }
  spr(k, x, y, flip) { this.c.drawImage(this.bmp[k][flip ? 1 : 0], Math.round(x), Math.round(y)); }
  rect(x, y, w, h, s) { this.c.fillStyle = G[s]; this.c.fillRect(Math.round(x), Math.round(y), w, h); }
  text(str, x, y, s = 3, z = 1) {
    this.c.fillStyle = G[s];
    let cx = x;
    for (const ch of str) {
      if (ch === '\n') { cx = x; y += 12; continue; }
      const g = this.glyphs[ch] ||= glyph(ch);
      for (let i = 0; i < 5; i++) for (let j = 0; j < 11; j++) if (g[i] >> j & 1) this.c.fillRect(cx + i * z, y + (j - 2) * z, z, z);
      cx += 6 * z;
    }
  }
  mid(str, y, s, z = 1) { this.text(str, Math.round(80 - (str.length * 6 - 1) * z / 2), y, s, z); }
  box(x, y, w, h) { this.rect(x, y, w, h, 3); this.rect(x + 1, y + 1, w - 2, h - 2, 0); this.rect(x + 2, y + 2, w - 4, h - 4, 2); this.rect(x + 3, y + 3, w - 6, h - 6, 0); }

  // ---- tiles
  ground(ch, x, y, tx, ty) {
    ch = ch === '=' ? ':' : ch;
    const h = (tx * 7 + ty * 13 + tx * ty * 3) % 5;
    if (ch === '_') {
      this.rect(x, y, 16, 16, 1); this.rect(x, y, 16, 1, 2); this.rect(x, y, 1, 16, 2); this.rect(x + 1, y + 1, 14, 1, 0);
      if (h === 0) { this.rect(x + 5, y + 7, 4, 1, 2); this.rect(x + 8, y + 8, 3, 1, 2); }
    } else if (ch === ':') {
      this.rect(x, y, 16, 16, 1);
      this.rect(x + 3 + h, y + 4, 2, 1, 0); this.rect(x + 9, y + 10 - h, 2, 1, 2); this.rect(x + 4, y + 12, 2, 1, 0);
    } else if (ch === 's') {
      this.rect(x, y, 16, 16, 0); this.rect(x + 2 + h * 2, y + 5, 3, 1, 1); this.rect(x + 11 - h, y + 12, 3, 1, 1);
    } else {
      this.rect(x, y, 16, 16, 0);
      if (h < 3) { this.rect(x + 3 + h * 3, y + 5, 1, 2, 1); this.rect(x + 5 + h * 3, y + 4, 1, 3, 1); }
    }
  }
  drawTile(room, tx, ty, ox = 0, oy = 0) {
    const ch = room.tiles[ty][tx], x = tx * 16 + ox, y = ty * 16 + oy, f = this.t >> 4, base = room.base;
    const above = room.tiles[ty - 1]?.[tx];
    if (ch === ':' || ch === 's') return this.ground(ch, x, y, tx, ty);
    if (ch === '~') {
      this.rect(x, y, 16, 16, 2);
      const p = (f + tx * 3 + ty * 5) % 8;
      this.rect(x + p, y + 5, 5, 1, 1); this.rect(x + (p + 7) % 12, y + 11, 4, 1, 1);
      if (above && above !== '~' && above !== 'I') { this.rect(x, y, 16, 3, 1); this.rect(x, y + 3, 16, 1, 3); }
      return;
    }
    if (ch === '=') {
      this.rect(x, y, 16, 16, 1); for (let i = 0; i < 16; i += 4) this.rect(x + i, y, 1, 16, 2);
      if ('~='.includes(above) || !above) { this.rect(x + 3, y + 5, 1, 1, 3); }
      const side = c => c === '~' || c === 'I';
      if (side(room.tiles[ty][tx - 1])) this.rect(x, y, 2, 16, 3); if (side(room.tiles[ty][tx + 1])) this.rect(x + 14, y, 2, 16, 3);
      if (side(above)) this.rect(x, y, 16, 2, 3); if (side(room.tiles[ty + 1]?.[tx])) this.rect(x, y + 14, 16, 2, 3);
      return;
    }
    if (ch === 'm') { this.rect(x, y, 16, 16, 1); const p = (f >> 1) + tx + ty & 3; this.rect(x + 3, y + 4, 6, 1, 2); this.rect(x + 8, y + 10, 5, 1, 2); this.rect(x + 10 - p, y + 6, 2, 2, 2); this.rect(x + 3 + p, y + 12, 2, 1, 0); return; }
    if (ch === 'I') { this.rect(x, y, 16, 16, 0); this.rect(x, y + 15, 16, 1, 2); this.rect(x + 15, y, 1, 16, 1); for (let i = 0; i < 5; i++) { this.rect(x + 3 + i, y + 8 - i, 1, 1, 1); this.rect(x + 7 + i, y + 12 - i, 1, 1, 1); } return; }
    if (ch === 'O') { this.rect(x, y, 16, 16, 3); if (above !== 'O') { this.rect(x, y, 16, 3, 2); for (let i = 0; i < 16; i += 4) this.rect(x + i, y + 3, 2, 2, 2); } return; }
    if (ch === '#' || ch === 't') return this.spr('brick', x, y);
    this.ground(base, x, y, tx, ty);
    if (ch === ',') { for (const [a, b] of [[3, 9], [9, 4]]) { this.rect(x + a, y + b, 1, 3, 2); this.rect(x + a + 2, y + b - 1, 1, 4, 2); this.rect(x + a + 4, y + b, 1, 3, 2); } return; }
    if (ch === '*') { const s = f >> 1 & 1; for (const [a, b] of [[3, 3], [9, 9]]) { this.rect(x + a + 1, y + b - s, 2, 4, 2); this.rect(x + a, y + b + 1 - s, 4, 2, 2); this.rect(x + a + 1, y + b + 1 - s, 2, 2, 0); this.rect(x + a + 1, y + b + 4, 1, 2, 2); } return; }
    if (ch === 'M') { this.rect(x + 1, y + 4, 14, 11, 3); this.rect(x + 2, y + 5, 12, 9, 2); this.rect(x + 4, y + 7, 8, 5, 0); return; }
    const k = { T: base === 's' ? 'pine' : 'tree', '^': 'rock', '%': 'cracked', C: 'cactus', Y: 'palm', '"': 'grass_tall', b: 'bramble', g: 'grave', n: 'sign', r: 'roof', h: 'housewall', d: 'housedoor', Z: 'sealed', D: 'doorway',
      l: 'torch', i: 'torch_lit', S: 'statue', p: 'pot', L: 'locked', X: 'shutter', U: 'stairs', c: 'counter', k: 'shelf' }[ch];
    if (k) this.spr(k, x, y, ch === 'i' && f & 1);
    if (ch === 'i' && f & 1) this.rect(x + 7, y - 1, 1, 1, 3);
  }
  drawRoom(room, ox = 0, oy = 0) { for (let y = 0; y < 8; y++) for (let x = 0; x < 10; x++) this.drawTile(room, x, y, ox, oy); }

  // ---- things
  item(kind, x, y) { this.spr({ 'heart+': 'heart_big' }[kind] || kind, x, y); }
  ent(e, ox, oy) {
    const x = e.x + ox, y = e.y + oy, f = this.t >> 3 & 1;
    if (e.inv && this.t & 2 && e.hostile) return;
    if (!e.hostile) return this.spr(e.type, x, y + (e.type === 'spirit' ? Math.sin(this.t / 16) * 2 : this.t >> 5 & 1 && !['pip', 'zaza', 'stone'].includes(e.type) ? 1 : 0));
    if (e.fly && e.type !== 'king') this.rect(x + 5, y + 15, 6, 1, 2);
    if (e.type === 'slime') this.spr(e.hop ? 'slime_hop' : 'slime', x, y);
    else if (e.type === 'bigslime') { this.spr('bigslime', x, y - (e.hop ? 4 : f)); }
    else if (e.type === 'toad') this.spr(e.hop ? 'toad_hop' : 'toad', x, y - (e.hop ? 2 : 0));
    else if (e.type === 'scorpion') this.spr('scorpion_side', x + (e.wind ? (this.t & 2 ? 1 : -1) : 0), y + (f && !e.wind ? 1 : 0), e.dir === 'left' || e.dir === 'up');
    else if (e.type === 'crab') this.spr('crab', x + (f ? 1 : 0), y);
    else if (e.type === 'golem') { this.spr('golem', x, y - (e.wind ? 5 : f)); if (e.wind) this.text('!', x + 10, y - 14); }
    else if (e.type === 'bat') this.spr(f && !e.still ? 'bat_up' : 'bat', x, y);
    else if (e.type === 'skeleton') this.spr('skeleton' + (f + 1), x, y);
    else if (e.type === 'knight') {
      const jig = e.wind ? (this.t & 2 ? 1 : -1) : 0;
      this.spr('knight_side', x + jig, y, e.dir === 'left' || (e.dir === 'up' && f));
      if (e.wind) this.text('!', x + 6, y - 9);
      if (e.dizzy) for (let i = 0; i < 3; i++) { const a = this.t / 8 + i * 2.1; this.rect(x + 7 + Math.cos(a) * 7, y - 2 + Math.sin(a) * 2, 2, 2, 3); }
    } else if (e.type === 'king') {
      const bob = Math.sin(this.t / 12) * 2;
      this.spr('king', x + (e.stun && this.t & 4 ? 1 : 0), y + (e.stun ? 3 : bob));
      if (e.veil) {
        this.spr('king_veil', x, y + bob);
        for (let i = 0; i < 6; i++) {
          const a = this.t / 20 + i * 1.047, px = x + 12 + Math.cos(a) * 15, py = y + 12 + bob + Math.sin(a) * 15;
          if (e.veil === 'ice') { this.rect(px - 1, py - 3, 2, 6, 3); this.rect(px - 3, py - 1, 6, 2, 3); this.rect(px - 1, py - 1, 2, 2, 0); }
          else this.flame(px, py + 2, (this.t >> 2) + i);
        }
      }
    } else this.spr(e.type, x, y + (e.fly ? Math.sin(this.t / 10) * 1.5 : 0), f && e.type === 'wisp');
    if (e.ice) { const z = e.w; this.c.fillStyle = G[0]; for (let i = 0; i < z; i += 2) for (let j = (i >> 1) % 2 * 2; j < z; j += 4) this.c.fillRect(Math.round(x) + i, Math.round(y) + j, 1, 1); this.c.strokeStyle = G[3]; this.c.strokeRect(Math.round(x) + .5, Math.round(y) + .5, z - 1, z - 1); }
  }
  flame(x, y, n) { const h = 4 + n % 3; this.rect(x - 3, y - 3, 6, 4, 3); this.rect(x - 2, y - h, 4, h, 3); this.rect(x - 1, y - h + 2, 2, h - 2, 0); this.rect(x - (n & 1), y - h - 2, 1, 2, 3); }
  shot(o) {
    const { x, y } = o;
    if (o.kind === 'ember' || o.kind === 'fire') this.flame(x, y + 2, this.t >> 2);
    else if (o.kind === 'frost') { this.rect(x - 1, y - 4, 2, 8, 3); this.rect(x - 4, y - 1, 8, 2, 3); this.rect(x - 2, y - 2, 4, 4, 1); this.rect(x - 1, y - 1, 2, 2, 0); }
    else if (o.kind === 'storm') { (o.trail || []).forEach(([a, b], i) => { const j = (i + (this.t >> 1)) % 2 ? 3 : -3, v = !!o.vy; this.rect(a - 2 + (v ? j : 0), b - 2 + (v ? 0 : j), 4, 4, 3); this.rect(a - 1 + (v ? j : 0), b - 1 + (v ? 0 : j), 2, 2, 0); }); this.rect(x - 3, y - 3, 6, 6, 3); this.rect(x - 2, y - 2, 4, 4, 0); }
    else if (o.kind === 'bone') { const v = this.t >> 2 & 1; this.rect(x - (v ? 4 : 2), y - (v ? 2 : 4), v ? 8 : 4, v ? 4 : 8, 3); this.rect(x - (v ? 3 : 1), y - (v ? 1 : 3), v ? 6 : 2, v ? 2 : 6, 0); }
    else { this.rect(x - 3, y - 2, 6, 4, 3); this.rect(x - 2, y - 3, 4, 6, 3); this.rect(x - 1, y - 1, 2, 2, this.t & 4 ? 0 : 1); }
  }
  hero(g, ox = 0, oy = 0) {
    const p = g.p, x = p.x + ox, y = p.y + oy;
    if (p.fall) {
      if (p.fx === '~') { const r = 28 - p.fall >> 2; this.rect(x + 8 - r, y + 9, r * 2, 1, 0); this.rect(x + 10 - r, y + 12, r * 2 - 4 > 0 ? r * 2 - 4 : 0, 1, 1); return; }
      const z = Math.max(2, Math.round(p.fall / 28 * 16)); this.c.drawImage(this.bmp.hero_down[0], Math.round(x + 8 - z / 2), Math.round(y + 8 - z / 2), z, z); return;
    }
    if (p.inv && !p.dash && this.t & 2 && g.mode === 'play' && !g.dialog) return;
    if (p.hold) { this.spr('hero_hold', x, y); this.item(p.hold, x, y - 16); return; }
    const w = p.walk ? 1 + (p.walk >> 3 & 1) : '', side = p.dir === 'left' || p.dir === 'right';
    const staff = () => {
      if (p.atk <= 0 && !p.cast) return;
      const [dx, dy] = DIRS[p.dir], c = this.c;
      c.save();
      c.transform(-dy, dx, -dx, -dy, Math.round(x) + 8, Math.round(y) + 11); // whole quarter turns, so pixels stay sharp
      if (p.atk > 10) c.drawImage(this.bmp.staff_diag[0], 1, -17); // wind up to one side, then sweep to the front
      else {
        c.drawImage(this.bmp.staff[0], -4, p.atk > 3 || !p.atk ? -22 : -18);
        if (p.atk > 5) for (let a = 0; a < 12; a++) for (const d of [18, 21]) { const q = .3 + a * .075; c.fillStyle = G[d > 18 ? 3 : 2]; c.fillRect(Math.round(Math.sin(q) * d), -Math.round(Math.cos(q) * d), 1, 1); }
      }
      if (p.cast > 6) for (const [a, b] of [[-7, -20], [6, -20], [-5, -25], [4, -25], [-1, -27]]) this.rect(a, b + (p.cast >> 2 & 1), 2, 2, 3); // the crystal sparkles
      c.restore();
    };
    if (p.dir === 'up') staff();
    this.spr(side ? 'hero_side' + w : `hero_${p.dir}${w}`, x, y, p.dir === 'left');
    if (p.dir !== 'up') staff();
  }
  fxDraw(f) {
    const { x, y } = f;
    if (f.kind === 'flame') return [0, 1, 2].forEach(i => this.flame(x + 3 + i * 5, y + 12 - (30 - f.t) / 5, (f.t >> 2) + i));
    if (f.kind === 'wind') { const h = f.dir === 'left' || f.dir === 'right'; for (let i = 2; i < 15; i += 4) this.rect(x + (h ? 2 : i), y + (h ? i : 2), h ? f.t : 1, h ? 1 : f.t, i & 4 ? 2 : 3); return; }
    const z = f.kind === 'dot' ? 1 : f.t > 10 ? 4 : 2;
    this.rect(x + 2, y + 2, z, z, 3); if (z > 2) this.rect(x + 3, y + 3, z - 2, z - 2, f.kind === 'leaf' ? 2 : 0);
  }

  // ---- screens
  world(g, ox = 0, oy = 0) {
    const { room } = g;
    this.drawRoom(room, ox, oy);
    if (ox || oy) return;
    for (const [k, [kind, price]] of Object.entries(room.def.shop || {})) {
      const [x, y] = k.split(',').map(Number);
      if (g.s.flags[g.soldKey(k)] || (kind === 'elixir' && g.s.elixir)) continue;
      this.item(kind, x * 16, y * 16 - 8); this.text(String(price), x * 16 + 2, y * 16 + 17, 3);
    }
    for (const it of room.items) if (!(it.life && it.life - it.t < 90 && this.t & 4)) this.item(it.kind, it.x, it.y + (it.key ? Math.sin(this.t / 14) * 1.5 : it.t < 12 ? -Math.sin(it.t / 12 * 3.14) * 8 : 0));
    const list = [...room.ents.map(e => [e.y + e.h, () => this.ent(e, 0, 0)]), [g.p.y + 16, () => g.mode !== 'dead' && this.hero(g)]];
    list.sort((a, b) => a[0] - b[0]).forEach(q => q[1]());
    room.shots.forEach(o => this.shot(o));
    g.fx.forEach(f => this.fxDraw(f));
    const king = room.ents.find(e => e.type === 'king');
    if (king) { this.rect(29, 119, 102, 6, 3); this.rect(30, 120, 100, 4, 0); this.rect(30, 120, king.hp / king.max * 100, 4, 2); }
    if (g.banner?.t > 0 && !g.dialog) { const w = g.banner.text.length * 6 + 9, x = 80 - (w >> 1), y = Math.min(3, g.banner.t - 14); this.box(x, y, w, 15); this.text(g.banner.text, x + 5, y + 4); }
  }
  hud(g) {
    const s = g.s;
    this.rect(0, 128, 160, 16, 0); this.rect(0, 128, 160, 1, 3);
    this.rect(1, 130, 21, 13, 3); this.rect(2, 131, 19, 11, 1);
    const sp = s.spells[s.spell];
    this.text('B', 3, 133, 3);
    if (sp) this.c.drawImage(this.bmp[sp][0], 2, 2, 12, 11, 9, 131, 12, 11); else this.text('-', 12, 133, 2);
    const key = s.keys[g.room.map], y = key ? 131 : 134;
    this.text('MP', 25, 133, 3);
    this.rect(38, y, 22, 5, 3); this.rect(39, y + 1, 20, 3, 0); this.rect(39, y + 1, Math.round(20 * s.mp / s.maxmp), 3, 2);
    if (key) { this.spr('keyS', 39, 138); this.text(String(key), 49, 137); }
    const n = s.maxhp / 2;
    for (let i = 0; i < n; i++) this.spr(s.hp >= i * 2 + 2 ? 'h2' : s.hp > i * 2 ? 'h1' : 'h0', 64 + i * (n > 7 ? 8 : 9), 133);
    this.spr('gem', 134, 133); this.text(String(s.glims).padStart(2, '0'), 143, 133);
  }
  dialog(g) {
    const d = g.dialog, top = g.p && g.p.y > 70 && g.mode === 'play', y = top ? 2 : 92;
    this.box(2, y, 156, 50);
    this.text(d.pages[d.i].slice(0, d.n), 8, y + 8);
    if (d.n >= d.pages[d.i].length) {
      if (d.ask && d.i === d.pages.length - 1) { this.text((d.sel ? '  ' : '> ') + t('Yes'), 40, y + 32); this.text((d.sel ? '> ' : '  ') + t('No'), 88, y + 32); }
      else if (this.t & 16) { this.rect(147, y + 41, 5, 1, 3); this.rect(148, y + 42, 3, 1, 3); this.rect(149, y + 43, 1, 1, 3); }
    }
  }
  scenery(lit) {
    const now = this.t;
    this.rect(0, 0, 160, 144, lit ? 0 : 3);
    for (let i = 0; i < 26; i++) { const x = (i * 53) % 160, y = (i * 37) % 80; if (!lit && (now + i * 20) % 120 > 16) this.rect(x, y, 1, 1, i % 3 ? 2 : 0); }
    for (let j = -13; j <= 13; j++) { const w = Math.floor(Math.sqrt(169 - j * j)); this.rect(124 - w, 62 + j, w * 2, 1, 1); if (!lit) { const v = Math.floor(Math.sqrt(Math.max(0, 121 - (j + 3) * (j + 3)))); this.rect(119 - v, 62 + j, v * 2, 1, 3); } }
    for (let x = 0; x < 160; x++) { const h = 24 + Math.sin(x / 19) * 7 + Math.sin(x / 7) * 2; this.rect(x, 128 - h, 1, 60, 2); }
    this.rect(43, 62, 16, 50, 3); this.rect(44, 62, 14, 50, 2); this.rect(44, 62, 2, 50, 1); this.rect(41, 58, 20, 5, 2); this.rect(41, 58, 20, 1, 1); this.rect(41, 63, 20, 1, 3); for (let i = 0; i < 4; i++) this.rect(41 + i * 6, 54, 2, 4, 2); for (let i = 0; i < 6; i++) this.rect(48 + i % 2 * 5, 80 + i * 5, 3, 1, 3); this.rect(48, 67, 6, 8, 3); this.rect(49, 68, 4, 6, lit || now % 90 > 6 ? 0 : 2);
    for (let x = 0; x < 160; x++) { const h = 12 + Math.sin(x / 11 + 2) * 3; this.rect(x, 132 - h, 1, 40, 3); }
    for (let i = 0; i < 9; i++) { const x = i * 20 - 4 + i % 3 * 3; for (let j = 0; j < 14; j++) this.rect(x + 7 - (j >> 1), 106 + j + i % 2 * 3, (j >> 1) * 2 + 1, 1, 3); }
  }
  title(g) {
    this.scenery(false);
    this.mid('RUNEWOOD', 15, 2, 3); this.mid('RUNEWOOD', 13, 0, 3);
    this.mid(t('The Lantern & the King'), 40, 1);
    if (g.hasSave) { [t('CONTINUE'), t('NEW GAME')].forEach((s, i) => { const on = g.menu === i; this.mid(on ? `> ${s} <` : s, 119 + i * 12, on ? 0 : 1); }); }
    else if (this.t & 32) this.mid(t('PRESS START'), 126, 0);
  }
  pause(g) {
    const s = g.s;
    this.rect(0, 0, 160, 128, 0); this.box(1, 1, 158, 126);
    this.text(t('MAP'), 8, 7);
    this.rect(8, 17, 78, 55, 3);
    for (const [k, r] of Object.entries(MAPS.world.rooms)) {
      const [x, y] = k.split(',').map(Number), px = 9 + x * 11, py = 18 + y * 9, seen = s.visited[k];
      this.rect(px, py, 10, 8, seen ? 0 : 2);
      if (seen) r.tiles.forEach((row, j) => [...row].forEach((ch, i) => { const v = '~^'.includes(ch) ? 2 : 'TOtrhdDZY%'.includes(ch) ? 3 : ':=m'.includes(ch) ? 1 : 0; if (v) this.rect(px + i, py + j, 1, 1, v); }));
      if (s.flags['stone:' + k] && !(this.t & 32)) { this.rect(px + 3, py + 2, 4, 4, 3); this.rect(px + 4, py + 3, 2, 2, 0); }
      const [cm, cx, cy] = g.room.map === 'world' ? ['world', g.room.rx, g.room.ry] : s.last || [];
      if (cm && cx === x && cy === y && this.t & 16) { this.rect(px + 2, py + 1, 6, 6, 3); this.rect(px + 3, py + 2, 4, 4, 0); }
    }
    this.text(t('RUNES'), 90, 7);
    ['ember', 'frost', 'gale', 'storm'].forEach((k, i) => { const x = 89 + i * 16; if (s.spells.includes(k)) this.item(k, x, 17); else { this.rect(x, 17, 15, 16, 2); this.rect(x + 1, 18, 13, 14, 0); this.text('?', x + 5, 22, 2); } });
    this.text(t('Time {t}', { t: fmt(s.time) }), 90, 37); this.text(t('Falls {n}', { n: s.deaths }), 90, 46);
    this.text(t('Flies {n}/{all}', { n: s.flies, all: FLIES }), 90, 55); if (s.elixir) this.text(t('Elixir'), 90, 64);
    this.rect(6, 74, 148, 1, 2);
    paginate(t(objective(g)), 5)[0].split('\n').forEach((q, i) => this.text(q, 8, 78 + i * 9));
  }
  end(g) {
    const n = g.endT; this.scenery(n > 60);
    if (n > 60) { this.rect(49, 68, 4, 6, 0); for (let i = 0; i < 8; i++) { const a = i * .785 + n / 90, r = 12 + n % 40 / 8; this.rect(51 + Math.cos(a) * r, 70 + Math.sin(a) * r, 2, 2, 3); } }
    if (n > 90) { this.mid(t('THE LIGHT RETURNS'), 8, 3); this.mid(t('Runewood sleeps safe'), 22, 2); this.mid(t('beneath its lantern.'), 32, 2); }
    if (n > 180) { this.mid(`${t('Time {t}', { t: fmt(g.s.time) })}  ${t('Falls {n}', { n: g.s.deaths })}`, 119, 0); this.mid(n > 240 && this.t & 32 ? t('Thanks for playing') : '', 131, 1); }
  }

  draw(g) {
    this.t = g.t;
    const c = this.c; c.setTransform(1, 0, 0, 1, 0, 0);
    if (g.mode === 'title') this.title(g);
    else if (g.mode === 'end') this.end(g);
    else {
      if (g.mode === 'pause') this.pause(g);
      else if (g.mode === 'scroll') {
        const { from, dx, dy, t: n, len } = g.scroll, q = n / len, X = Math.round(dx * 160 * q), Y = Math.round(dy * 128 * q);
        c.save(); c.beginPath(); c.rect(0, 0, 160, 128); c.clip();
        this.drawRoom(from, -X, -Y); this.drawRoom(g.room, dx * 160 - X, dy * 128 - Y);
        g.room.ents.forEach(e => this.ent(e, dx * 160 - X, dy * 128 - Y));
        this.hero(g, dx * 160 - X, dy * 128 - Y); c.restore();
      } else {
        c.save(); if (g.shake) c.translate(g.shake & 2 ? 1 : -1, g.shake & 1);
        this.world(g); c.restore();
        if (g.mode === 'dead') {
          const n = g.deadT; this.rect(0, 0, 160, Math.min(64, n * 2), 3); this.rect(0, 128 - Math.min(64, n * 2), 160, 64, 3);
          this.spr('hero_down', g.p.x, g.p.y, n >> 2 & 1);
          if (n > 40) { this.mid(t('Your light fades...'), 40, 0); if (n > 60 && this.t & 32) this.mid(t('Press A to rise again'), 92, 1); }
        }
      }
      this.hud(g);
    }
    if (g.dialog) this.dialog(g);
    // greys -> palette, with fades and flashes done by shifting shades, as the old hardware did
    const src = c.getImageData(0, 0, 160, 144).data, dst = this.img.data, fade = g.fade | 0, inv = g.flash && g.flash >> 2 & 1;
    for (let i = 0; i < src.length; i += 4) {
      let k = 3 - Math.round(src[i] / 85); if (inv) k = 3 - k; if (fade) k = Math.min(3, k + fade);
      const p = this.pal[k]; dst[i] = p[0]; dst[i + 1] = p[1]; dst[i + 2] = p[2]; dst[i + 3] = 255;
    }
    this.out.putImageData(this.img, 0, 0);
  }
}
const fmt = f => { const s = Math.floor(f / 60); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
