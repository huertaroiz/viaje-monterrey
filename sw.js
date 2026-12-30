const CACHE_NAME = 'viaje-mty-cuu-v4';
const ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './icon.svg'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      )
    ).then(() => self.clients.claim())
  );
});

// Cache-first para abrir al instante en carretera (incluso sin señal o con señal muy débil).
// Si hay internet, actualiza la caché en segundo plano sin hacer esperar al usuario.
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  const networkUpdate = fetch(event.request)
    .then((response) => {
      if (response && response.status === 200) {
        const copy = response.clone();
        return caches.open(CACHE_NAME)
          .then((cache) => cache.put(event.request, copy))
          .then(() => response);
      }
      return response;
    })
    .catch(() => null);

  event.waitUntil(networkUpdate);

  event.respondWith(
    caches.match(event.request, { ignoreSearch: true }).then((cached) => {
      if (cached) return cached;
      return networkUpdate.then((response) => {
        if (response) return response;
        if (event.request.mode === 'navigate') {
          return caches.match('./index.html');
        }
        return new Response('Sin conexión', { status: 503, statusText: 'Offline' });
      });
    })
  );
});
