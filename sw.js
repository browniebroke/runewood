// Lets the game run offline. Everything is saved on the first visit. After that the network
// comes first, so a new release shows up straight away, but a dead connection never blocks play.
const CACHE = 'runewood-2', PATIENCE = 2500;
let stuckUntil = 0; // once the network has kept us waiting, go straight to the saved copy for a minute
const FILES = ['./', 'css/style.css', 'manifest.webmanifest', 'icons/192.png', 'icons/512.png',
  'js/art.js', 'js/audio.js', 'js/game.js', 'js/input.js', 'js/lang.js', 'js/main.js', 'js/maps.js', 'js/render.js'];
self.addEventListener('install', e => e.waitUntil(
  caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('runewood') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.registration.scope)) return;
  const saved = caches.match(e.request, { ignoreSearch: true });
  const fresh = fetch(e.request).then(r => {
    if (r.ok) { const copy = r.clone(); return caches.open(CACHE).then(c => c.put(e.request.url.split('?')[0], copy)).then(() => r, () => r); }
    return r;
  });
  e.waitUntil(fresh.catch(() => {}));
  let answered = false; fresh.then(() => { answered = true; }, () => { answered = true; });
  const late = new Promise(done => setTimeout(done, Date.now() < stuckUntil ? 0 : PATIENCE))
    .then(() => { if (!answered) stuckUntil = Date.now() + 60000; return saved; }).then(r => r || fresh);
  e.respondWith(Promise.race([fresh, late]).catch(() => saved.then(r => r || Response.error())));
});
