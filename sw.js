// Chod bez internetu. Pri zmene písma, ikon alebo manifestu zvýšte číslo verzie.
const CACHE = 'pokrok-1';
const FILES = ['./', 'manifest.webmanifest', 'fonts/400.ttf', 'fonts/500.ttf', 'fonts/700.ttf', 'fonts/800.ttf', 'icons/180.png', 'icons/192.png', 'icons/512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('pokrok-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// Stránka: najprv čerstvá zo siete, pri výpadku alebo pomalom pripojení uložená.
async function page(request) {
  const cache = await caches.open(CACHE);
  const fresh = fetch(request).then(r => { if (r.ok) cache.put('./', r.clone()); return r; });
  const slow = new Promise(done => setTimeout(done, 2500));
  const saved = () => cache.match('./');
  try {
    const r = await Promise.race([fresh, slow]);
    if (r && r.ok) return r;
    return (await saved()) || fresh;
  } catch { return (await saved()) || Response.error(); }
}
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  if (e.request.mode === 'navigate') e.respondWith(page(e.request));
  else e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(r => r || fetch(e.request)));
});
