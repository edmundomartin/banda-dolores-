const CACHE = 'banda-dolores-stable-pwa-v2';
const ENTRY = new URL('./index.html', self.registration.scope);
const HOME = new URL('./', self.registration.scope);
const CORE = [
  './index.html',
  './manifest.webmanifest',
  './icon-192.png',
  './icon-512.png',
  './apple-touch-icon.png',
  './logo-original.png',
  './portada.jpeg'
].map(path => new URL(path, self.registration.scope).href);

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(CORE)));
});

self.addEventListener('activate', event => {
  event.waitUntil(caches.delete('banda-dolores-stable-pwa-v1').catch(() => {}));
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== HOME.origin) return;
  const isEntry = request.mode === 'navigate' &&
    (url.pathname === HOME.pathname || url.pathname === ENTRY.pathname);
  if (!isEntry && !CORE.includes(url.href)) return;
  const key = isEntry ? ENTRY.href : request;
  event.respondWith((async () => {
    try {
      const response = await fetch(request);
      if (response.ok && response.type === 'basic') {
        try {
          const cache = await caches.open(CACHE);
          await cache.put(key, response.clone());
        } catch { /* A cache error must not prevent online entry. */ }
      }
      return response;
    } catch (error) {
      const cache = await caches.open(CACHE);
      const cached = await cache.match(key);
      if (cached) return cached;
      throw error;
    }
  })());
});
