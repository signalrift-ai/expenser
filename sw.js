/* Expenser service worker: offline app shell. Bump VERSION on every release. */
const VERSION = 'expenser-v1.6.0';
const SHELL = [
  './', './index.html', './styles.css', './app.js', './manifest.webmanifest',
  './js/icons.js', './js/core.js', './js/ui.js', './js/screens.js', './js/pages.js', './js/forms.js', './js/promo.js', './js/barakah.js', './js/suggest.js', './js/backup.js',
  './icons/favicon.svg', './icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png', './img/wonderworks-logo.png',
];

self.addEventListener('install', (e) => {
  // cache: 'reload' so the offline copy is fresh, not a browser-cached older file.
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(SHELL.map((u) => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // Google Fonts: cache-first, fill cache on first use.
  if (url.hostname.endsWith('fonts.googleapis.com') || url.hostname.endsWith('fonts.gstatic.com')) {
    e.respondWith(
      caches.open(VERSION + '-fonts').then(async (c) => {
        const hit = await c.match(req);
        if (hit) return hit;
        const res = await fetch(req);
        c.put(req, res.clone());
        return res;
      }).catch(() => caches.match(req))
    );
    return;
  }

  if (url.origin !== location.origin) return;

  // App shell: network-first so updates arrive, cache fallback offline.
  // no-cache: always ask the server (GitHub Pages lets browsers keep files 10 minutes).
  e.respondWith(
    fetch(req, { cache: 'no-cache' }).then((res) => {
      const copy = res.clone();
      caches.open(VERSION).then((c) => c.put(req, copy));
      return res;
    }).catch(() => caches.match(req, { ignoreSearch: true }).then((r) => r || caches.match('./index.html')))
  );
});
