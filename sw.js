/* Earth Angels service worker — offline-first golden shell */
const CACHE = 'earth-angels-v7';
const ASSETS = ['./', './index.html', './css/style.css', './js/logic.js', './js/providers.js', './js/app.js', './manifest.webmanifest', './icons/icon.svg'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  // Only guard our own GET requests. AI brain calls and other
  // cross-origin traffic pass straight through, untouched.
  if (e.request.method !== 'GET' || url.origin !== self.location.origin) return;
  e.respondWith(caches.match(e.request).then((r) => r || fetch(e.request).then((res) => {
    const copy = res.clone();
    caches.open(CACHE).then((c) => c.put(e.request, copy)).catch(() => {});
    return res;
  }).catch(() => {
    // Offline: pages fall back to the golden shell; other files
    // get an honest 504 instead of a page they cannot use.
    if (e.request.mode === 'navigate') return caches.match('./index.html');
    return new Response('', { status: 504, statusText: 'Offline' });
  })));
});
