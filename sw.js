/* KharchaPK Service Worker — Safe App-Shell Caching & Offline Fallback
 * Never caches /api/*, non-GET requests, Authorization headers, or private/no-store data.
 */
const CACHE_VERSION = 'kharchapk-v2';
const SHELL_CACHE = `${CACHE_VERSION}-shell`;
const ASSET_CACHE = `${CACHE_VERSION}-assets`;
const FONT_CACHE = `${CACHE_VERSION}-fonts`;
const ACTIVE_CACHES = new Set([SHELL_CACHE, ASSET_CACHE, FONT_CACHE]);

const PRECACHE_SHELL = [
  '/',
  '/index.html',
  '/manifest.webmanifest',
  '/icon.svg',
  '/pwa-192x192.png',
  '/pwa-512x512.png',
  '/pwa-maskable-512x512.png',
  '/apple-touch-icon.png',
  '/favicon-32x32.png',
];

const PRECACHE_FONTS = [
  '/fonts/NotoNastaliqUrdu-Regular.ttf',
  '/fonts/NotoNastaliqUrdu-Bold.ttf',
];

function isCacheableResponse(response) {
  if (!response || response.status !== 200 || response.type !== 'basic') {
    return false;
  }
  const cacheControl = (response.headers.get('cache-control') || '').toLowerCase();
  if (cacheControl.includes('no-store') || cacheControl.includes('private')) {
    return false;
  }
  return true;
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const [shellCache, fontCache] = await Promise.all([
        caches.open(SHELL_CACHE),
        caches.open(FONT_CACHE),
      ]);
      await Promise.allSettled([
        ...PRECACHE_SHELL.map((url) =>
          fetch(url, { cache: 'reload' }).then((res) => {
            if (isCacheableResponse(res)) return shellCache.put(url, res);
            return undefined;
          })
        ),
        ...PRECACHE_FONTS.map((url) =>
          fetch(url).then((res) => {
            if (isCacheableResponse(res)) return fontCache.put(url, res);
            return undefined;
          })
        ),
      ]);
      await self.skipWaiting();
    })()
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter((key) => key.startsWith('kharchapk-') && !ACTIVE_CACHES.has(key))
          .map((key) => caches.delete(key))
      );
      await self.clients.claim();
    })()
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('fetch', (event) => {
  const { request } = event;

  // Never intercept non-GET requests (mutations, uploads, etc.)
  if (request.method !== 'GET') return;

  // Never intercept authenticated requests
  if (request.headers.has('authorization')) return;

  const url = new URL(request.url);

  // Only manage same-origin requests
  if (url.origin !== self.location.origin) return;

  const pathname = url.pathname;

  // Strictly bypass API endpoints, private data, and the service worker file itself
  if (pathname.startsWith('/api/') || pathname === '/sw.js') return;

  // 1. HTML navigations & manifest: Network-first so deploys appear immediately
  if (
    request.mode === 'navigate' ||
    pathname === '/index.html' ||
    pathname === '/manifest.webmanifest'
  ) {
    event.respondWith(
      (async () => {
        try {
          const networkResponse = await fetch(request);
          if (isCacheableResponse(networkResponse)) {
            const cache = await caches.open(SHELL_CACHE);
            cache.put(request.mode === 'navigate' ? '/index.html' : request, networkResponse.clone());
          }
          return networkResponse;
        } catch {
          const cache = await caches.open(SHELL_CACHE);
          if (pathname === '/manifest.webmanifest') {
            const cachedManifest = await cache.match('/manifest.webmanifest');
            if (cachedManifest) return cachedManifest;
          }
          return (
            (await cache.match('/index.html')) ||
            (await cache.match('/')) ||
            new Response('Offline — please reconnect to load KharchaPK.', {
              status: 503,
              statusText: 'Service Unavailable',
              headers: { 'Content-Type': 'text/plain; charset=utf-8' },
            })
          );
        }
      })()
    );
    return;
  }

  // 2. Vite hashed immutable assets (/assets/*): Cache-first
  if (pathname.startsWith('/assets/')) {
    event.respondWith(
      (async () => {
        const cache = await caches.open(ASSET_CACHE);
        const cached = await cache.match(request);
        if (cached) return cached;
        const response = await fetch(request);
        if (isCacheableResponse(response)) {
          cache.put(request, response.clone());
        }
        return response;
      })()
    );
    return;
  }

  // 3. Offline Urdu fonts & brand icons: Stale-while-revalidate
  if (
    pathname.startsWith('/fonts/') ||
    pathname.endsWith('.png') ||
    pathname.endsWith('.svg') ||
    pathname.endsWith('.ico') ||
    pathname.endsWith('.woff2') ||
    pathname.endsWith('.ttf')
  ) {
    event.respondWith(
      (async () => {
        const targetCache = pathname.startsWith('/fonts/') ? FONT_CACHE : SHELL_CACHE;
        const cache = await caches.open(targetCache);
        const cached = await cache.match(request);
        const fetchPromise = fetch(request)
          .then((response) => {
            if (isCacheableResponse(response)) {
              cache.put(request, response.clone());
            }
            return response;
          })
          .catch(() => cached);
        return cached || (await fetchPromise) || new Response('', { status: 404 });
      })()
    );
  }
});
