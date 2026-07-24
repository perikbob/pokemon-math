/* Pokémon Kaart Strijd - service worker */
const VERSION = 'pkm-v4';
const SHELL = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icon-192.png',
  './icon-512.png',
  './icon-maskable-192.png',
  './icon-maskable-512.png',
  './apple-touch-icon.png'
];

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

/*
 Strategie:
 - Eigen bestanden (app-schil): cache-first, val terug op netwerk.
 - Externe bronnen (Pokémon artwork, kaartafbeeldingen, Tesseract.js + taaldata,
   Google Fonts): cache-first met achtergrondupdate, zodat scannen en de sprites
   na het eerste gebruik ook zonder internet werken.
*/
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  const cacheable =
    url.origin === self.location.origin ||
    /raw\.githubusercontent\.com|images\.pokemontcg\.io|cdn\.jsdelivr\.net|unpkg\.com|fonts\.(googleapis|gstatic)\.com|tessdata/.test(url.host + url.pathname);

  if (!cacheable) return;

  e.respondWith(
    caches.open(VERSION).then(cache =>
      cache.match(req).then(hit => {
        const refresh = fetch(req).then(res => {
          if (res && (res.ok || res.type === 'opaque')) cache.put(req, res.clone());
          return res;
        }).catch(() => hit);
        return hit || refresh;
      })
    )
  );
});
