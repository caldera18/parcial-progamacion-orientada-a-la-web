const VERSION = 'v1';
const SHELL_CACHE = `skydash-shell-${VERSION}`;
const TILE_CACHE = `skydash-tiles-${VERSION}`;
const API_CACHE = `skydash-api-${VERSION}`;

const TILE_LIMIT = 260;

// Rutas relativas para que funcione bajo el subdirectorio de GitHub Pages.
const SHELL_ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './css/styles.css',
  './js/app.js',
  './js/api.js',
  './js/auth.js',
  './js/favorites.js',
  './js/map.js',
  './js/storage.js',
  './js/theme.js',
  './js/ui.js',
  './js/weather-codes.js',
  './js/weather-panel.js',
  'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css',
  'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(SHELL_CACHE)
      // addAll es atomico: un recurso externo caido abortaria toda la
      // instalacion, asi que cacheamos uno a uno y toleramos fallos sueltos.
      .then((cache) => Promise.allSettled(SHELL_ASSETS.map((url) => cache.add(url))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  const current = [SHELL_CACHE, TILE_CACHE, API_CACHE];
  event.waitUntil(
    caches.keys()
      .then((names) => Promise.all(
        names.filter((n) => n.startsWith('skydash-') && !current.includes(n))
             .map((n) => caches.delete(n))
      ))
      .then(() => self.clients.claim())
  );
});

async function trimCache(cacheName, maxEntries) {
  const cache = await caches.open(cacheName);
  const keys = await cache.keys();
  if (keys.length <= maxEntries) return;
  await Promise.all(keys.slice(0, keys.length - maxEntries).map((k) => cache.delete(k)));
}

async function cacheFirst(request, cacheName) {
  const cached = await caches.match(request);
  if (cached) return cached;

  const response = await fetch(request);
  if (response.ok) {
    const cache = await caches.open(cacheName);
    cache.put(request, response.clone());
  }
  return response;
}

async function staleWhileRevalidate(request, cacheName) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(request);

  const network = fetch(request)
    .then((response) => {
      if (response.ok) {
        cache.put(request, response.clone());
        trimCache(cacheName, TILE_LIMIT);
      }
      return response;
    })
    .catch(() => null);

  // Devolvemos lo cacheado de inmediato; la red refresca en segundo plano.
  return cached ?? (await network) ?? Response.error();
}

async function networkFirst(request, cacheName) {
  const cache = await caches.open(cacheName);
  try {
    const response = await fetch(request);
    if (response.ok) cache.put(request, response.clone());
    return response;
  } catch (error) {
    const cached = await cache.match(request);
    if (cached) return cached;
    throw error;
  }
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);

  if (url.hostname.endsWith('tile.openstreetmap.org')) {
    event.respondWith(staleWhileRevalidate(request, TILE_CACHE));
    return;
  }

  if (
    url.hostname.endsWith('open-meteo.com') ||
    url.hostname.endsWith('openstreetmap.org')
  ) {
    event.respondWith(networkFirst(request, API_CACHE));
    return;
  }

  if (url.origin === self.location.origin || url.hostname === 'unpkg.com') {
    event.respondWith(
      cacheFirst(request, SHELL_CACHE).catch(async () => {
        // Navegacion sin red ni coincidencia exacta: servimos el shell.
        if (request.mode === 'navigate') {
          const shell = await caches.match('./index.html');
          if (shell) return shell;
        }
        return Response.error();
      })
    );
  }
});
