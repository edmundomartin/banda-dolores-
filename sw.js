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
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil(caches.delete('banda-dolores-stable-pwa-v1').catch(() => {}).then(() => self.clients.claim()));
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

const PUSH_DEVICE_CACHE = 'dolorosa-admin-vote-push-device-v1';
const PUSH_DEVICE_MARKER = new URL('./__admin-vote-push-device__', self.registration.scope).href;

self.addEventListener('push', event => {
  event.waitUntil((async () => {
    let payload;
    try { payload = event.data?.json(); } catch { return; }
    if (!payload || typeof payload.recipient !== 'string' || typeof payload.title !== 'string' || typeof payload.body !== 'string') return;
    // Refuse to display vote details on a signed-out or differently signed-in device.
    const marker = await (await caches.open(PUSH_DEVICE_CACHE)).match(PUSH_DEVICE_MARKER);
    if (!marker || await marker.text() !== payload.recipient) return;
    await self.registration.showNotification(payload.title.slice(0, 200), {
      body: payload.body.slice(0, 300),
      icon: new URL('./icon-192.png', self.registration.scope).href,
      badge: new URL('./icon-192.png', self.registration.scope).href,
      tag: typeof payload.tag === 'string' ? payload.tag.slice(0, 100) : undefined,
      data: { url: HOME.href }
    });
  })());
});

self.addEventListener('notificationclick', event => {
  event.notification.close();
  event.waitUntil((async () => {
    const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const target = windows.find(client => client.url.startsWith(HOME.href));
    if (target) { await target.focus(); return; }
    await self.clients.openWindow(HOME.href);
  })());
});
