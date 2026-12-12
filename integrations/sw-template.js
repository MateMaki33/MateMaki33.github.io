/* Service worker de MadRescue112 — generado en el build (integrations/offline.mjs). */
const VERSION = '__VERSION__';
const CACHE = `mr-${VERSION}`;
const RUNTIME = 'mr-runtime';
const PRECACHE = __PRECACHE__;

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) =>
      Promise.all(PRECACHE.map((url) => cache.add(new Request(url, { cache: 'reload' })).catch(() => null))),
    ),
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE && k !== RUNTIME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

async function fromCache(request) {
  const url = new URL(request.url);
  const cache = await caches.open(CACHE);
  return (
    (await cache.match(request, { ignoreSearch: true })) ||
    (!url.pathname.endsWith('/') && (await cache.match(url.pathname + '/'))) ||
    null
  );
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);

  // Google Fonts: stale-while-revalidate
  if (url.hostname.endsWith('fonts.googleapis.com') || url.hostname.endsWith('fonts.gstatic.com')) {
    event.respondWith(
      caches.open(RUNTIME).then(async (cache) => {
        const cached = await cache.match(request);
        const network = fetch(request)
          .then((res) => {
            if (res.ok || res.type === 'opaque') cache.put(request, res.clone());
            return res;
          })
          .catch(() => cached);
        return cached || network;
      }),
    );
    return;
  }

  if (url.origin !== location.origin) return;

  // Navegación: red primero (contenido actualizado), caché si no hay conexión
  if (request.mode === 'navigate') {
    event.respondWith(
      (async () => {
        try {
          const ctrl = new AbortController();
          const t = setTimeout(() => ctrl.abort(), 4000);
          const res = await fetch(request, { signal: ctrl.signal });
          clearTimeout(t);
          // Si la web deja de estar publicada (404/5xx), seguir con la copia guardada
          if (!res.ok) return (await fromCache(request)) || res;
          return res;
        } catch {
          return (await fromCache(request)) || (await caches.match('/404.html')) || Response.error();
        }
      })(),
    );
    return;
  }

  // Recursos estáticos: caché primero
  event.respondWith(
    (async () => {
      const cached = await fromCache(request);
      if (cached) return cached;
      try {
        const res = await fetch(request);
        if (res.ok && url.pathname.startsWith('/_astro/')) (await caches.open(CACHE)).put(request, res.clone());
        return res;
      } catch {
        return Response.error();
      }
    })(),
  );
});
