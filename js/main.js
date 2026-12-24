import { Game } from './game.js';
import { Renderer, PALETTES } from './render.js';
import { Sound } from './audio.js';
import { Input } from './input.js';
import { LANGS, currentLang, pickLang, setLang, t } from './lang.js';

const store = {
  get(k) { try { return JSON.parse(localStorage.getItem('runewood:' + k)); } catch { return null; } },
  set(k, v) { try { localStorage.setItem('runewood:' + k, JSON.stringify(v)); } catch { /* private mode: play on without saving */ } },
};
setLang(LANGS.includes(store.get('lang')) ? store.get('lang') : pickLang(navigator.languages || [navigator.language]));
const $ = s => document.querySelector(s), root = $('.shell'), canvas = $('canvas');
const sound = new Sound(!!store.get('muted'));
const game = new Game({ sfx: k => sound.sfx(k), music: k => sound.play(k), save: d => store.set('save', d), load: () => { const d = store.get('save'); return d?.v === 2 ? d : null; } });
const view = new Renderer(canvas), input = new Input(root, () => sound.unlock());

// Size the screen so that each game pixel covers a whole number of device pixels.
function fit() {
  const dpr = devicePixelRatio || 1, box = $('.bezel').getBoundingClientRect(), css = getComputedStyle($('.bezel'));
  const w = box.width - parseFloat(css.paddingLeft) - parseFloat(css.paddingRight), h = box.height - parseFloat(css.paddingTop) - parseFloat(css.paddingBottom);
  const full = Math.min(w / 160, h / 144), even = Math.floor(full * dpr) / dpr;
  const z = even > full * .85 ? even : full; // on coarse displays a big screen beats perfect pixels
  canvas.style.width = 160 * z + 'px'; canvas.style.height = 144 * z + 'px';
}
new ResizeObserver(fit).observe($('.bezel')); addEventListener('resize', fit); fit();

const names = Object.keys(PALETTES);
let pal = names.includes(store.get('palette')) ? store.get('palette') : names[0];
const paint = () => { view.setPalette(pal); $('#palette').textContent = t(pal); $('#palette').setAttribute('aria-label', t('Screen colour: {name}. Tap to change', { name: t(pal) })); $('.bezel').style.setProperty('--lcd', PALETTES[pal][3]); };
$('#palette').onclick = () => { pal = names[(names.indexOf(pal) + 1) % names.length]; store.set('palette', pal); paint(); };
const mute = () => { $('#sound').textContent = t(sound.muted ? 'Sound off' : 'Sound on'); $('#sound').setAttribute('aria-pressed', !sound.muted); };
$('#sound').onclick = () => { sound.setMuted(!sound.muted); store.set('muted', sound.muted); sound.unlock(); mute(); };
// The page follows the browser's language until someone picks one with the button.
const speak = () => {
  document.documentElement.lang = currentLang();
  $('#lang').textContent = currentLang().toUpperCase(); $('#lang').setAttribute('aria-label', t('Language: English. Tap to change'));
  canvas.setAttribute('aria-label', t('Runewood game screen')); $('.pad').setAttribute('aria-label', t('Direction pad'));
  $('[data-btn=a]').setAttribute('aria-label', t('A: swing staff, talk')); $('[data-btn=b]').setAttribute('aria-label', t('B: cast spell'));
  $('.keys').textContent = t('Arrows or WASD to move. X swings, Z casts, Shift swaps spell, Enter pauses.');
  paint(); mute();
};
$('#lang').onclick = () => { setLang(LANGS[(LANGS.indexOf(currentLang()) + 1) % LANGS.length]); store.set('lang', currentLang()); speak(); };
speak();

document.addEventListener('visibilitychange', () => {
  if (document.hidden) { sound.pause(); if (game.mode === 'play' && !game.dialog) game.mode = 'pause'; } else sound.resume();
});

let last = performance.now(), debt = 0;
function frame(now) {
  requestAnimationFrame(frame);
  debt += Math.min(100, now - last); last = now;
  let ran = false;
  while (debt >= 1000 / 60 - .5) { debt = Math.max(0, debt - 1000 / 60); game.step(input.poll(), input.take()); ran = true; }
  if (ran) view.draw(game);
}
requestAnimationFrame(frame);

if (new URLSearchParams(location.search).has('debug')) window.runewood = { game, view };
if (location.protocol === 'https:') { try { navigator.serviceWorker?.register('sw.js').catch(() => {}); } catch { /* sandboxed page: no offline mode */ } }
