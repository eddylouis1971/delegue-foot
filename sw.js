const CACHE = 'delegue-foot-pwa-v36';

const FILES = [
  './',
  './index.html',
  './app.js',
  './cartons.js','./passes-decisives.js',
  './pdf-share.js',
  './ocr-test.js','./ocr-v10-noms.js','./equipes-noms.js','./historique-matchs.js','./sauvegarde-auto.js','./mise-a-jour.js','./interface-v1.js','./ocr-v12-rbfa.js','./ocr-v12-1-noms.js','./ocr-v12-2-rbfa.js','./ocr-v12-3-correctif.js','./ocr-v12-4-correctif.js','./ocr-v12-5-correctif.js','./ocr-v12-6-finition.js',
  './manifest.webmanifest',
  './icon.svg'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE).then(cache => cache.addAll(FILES))
  );
  self.skipWaiting();
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(
        keys
          .filter(key => key !== CACHE)
          .map(key => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', event => {
  if (
    event.request.method !== 'GET' ||
    new URL(event.request.url).origin !== self.location.origin
  ) {
    return;
  }

  const url = new URL(event.request.url);

  if (
    url.pathname.endsWith('.js') ||
    url.pathname.endsWith('.html')
  ) {
    event.respondWith(
      fetch(event.request)
        .then(response => {
          const copy = response.clone();

          caches.open(CACHE).then(cache => {
            cache.put(event.request, copy);
          });

          return response;
        })
        .catch(() => caches.match(event.request))
    );

    return;
  }

  event.respondWith(
    caches.match(event.request)
      .then(cached => cached || fetch(event.request))
  );
});
