const CACHE_NAME = 'umnaya-shkola-pwa-v10';
const MAX_SNAPSHOT_BYTES = 4 * 1024 * 1024; // 4 MB safety cap (includes embedded offline fonts)
const NAVIGATION_NETWORK_TIMEOUT_MS = 2500;
const PRECACHE_URLS = [
  '/',
  '/index.html',
  '/manifest.webmanifest',
  '/manifest.json',
  '/icon.svg',
  '/pwa-192x192.png',
  '/pwa-512x512.png',
  '/pwa-maskable-512x512.png'
];

function isValidAppHtmlText(text) {
  return (
    typeof text === 'string' &&
    text.length > 500 &&
    text.length <= MAX_SNAPSHOT_BYTES &&
    text.includes('Умная Школа') &&
    text.includes('screen-setup')
  );
}

function isValidAssetResponse(urlPath, response) {
  if (!response || response.status !== 200 || response.redirected) {
    return false;
  }
  const ct = (response.headers.get('content-type') || '').toLowerCase();
  if (urlPath.endsWith('.png')) {
    return ct.includes('image/png') || ct.includes('application/octet-stream');
  }
  if (urlPath.endsWith('.svg')) {
    return ct.includes('image/svg') || ct.includes('xml');
  }
  if (urlPath.endsWith('.webmanifest') || urlPath.endsWith('.json')) {
    return ct.includes('json') || ct.includes('manifest');
  }
  if (urlPath === '/' || urlPath.endsWith('.html')) {
    return ct.includes('text/html');
  }
  return !ct.includes('text/html');
}

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then(async (cache) => {
      for (const url of PRECACHE_URLS) {
        try {
          const response = await fetch(url, { cache: 'no-cache', credentials: 'same-origin' });
          if (isValidAssetResponse(url, response)) {
            if (url === '/' || url === '/index.html') {
              const text = await response.clone().text();
              if (isValidAppHtmlText(text)) {
                await cache.put(url, new Response(text, {
                  status: 200,
                  headers: { 'Content-Type': 'text/html; charset=utf-8' }
                }));
              }
            } else {
              await cache.put(url, response.clone());
            }
          }
        } catch (err) {
          // Ignore individual precache network errors; client snapshot also populates cache
        }
      }
    })
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys.map((key) => {
          if (key !== CACHE_NAME) {
            return caches.delete(key);
          }
          return Promise.resolve();
        })
      );
      await self.clients.claim();
    })()
  );
});

// Receive live self-contained HTML snapshot from active same-origin client of the SAME cache version
// so stale cached tabs can never overwrite a newer app version
self.addEventListener('message', (event) => {
  if (!event.data || typeof event.data !== 'object') return;

  if (!event.source || !event.source.url) return;
  try {
    const sourceOrigin = new URL(event.source.url).origin;
    if (sourceOrigin !== self.location.origin) return;
  } catch (e) {
    return;
  }

  if (
    event.data.type === 'CACHE_HTML_SNAPSHOT' &&
    event.data.cacheVersion === CACHE_NAME &&
    isValidAppHtmlText(event.data.html)
  ) {
    const htmlContent = event.data.html;
    event.waitUntil(
      caches.open(CACHE_NAME).then(async (cache) => {
        const headers = {
          'Content-Type': 'text/html; charset=utf-8',
          'Cache-Control': 'no-cache'
        };
        await cache.put('/', new Response(htmlContent, { status: 200, headers }));
        await cache.put('/index.html', new Response(htmlContent, { status: 200, headers }));
      })
    );
  } else if (event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Navigation requests -> Network-First with fast timeout fallback to offline cache
  // Guarantees online users always receive fresh fixes immediately while offline launches never hang
  if (request.mode === 'navigate' || url.pathname === '/' || url.pathname.endsWith('/index.html')) {
    event.respondWith(
      (async () => {
        const cache = await caches.open(CACHE_NAME);
        const cachedIndex = (await cache.match('/index.html')) || (await cache.match('/'));

        const networkFetch = fetch(request, { cache: 'no-cache', credentials: 'same-origin' })
          .then(async (netRes) => {
            if (isValidAssetResponse('/index.html', netRes)) {
              const text = await netRes.clone().text();
              if (isValidAppHtmlText(text)) {
                const validHeaders = { 'Content-Type': 'text/html; charset=utf-8' };
                await cache.put('/', new Response(text, { status: 200, headers: validHeaders }));
                await cache.put('/index.html', new Response(text, { status: 200, headers: validHeaders }));
                return new Response(text, { status: 200, headers: validHeaders });
              }
            }
            return null;
          })
          .catch(() => null);

        if (cachedIndex) {
          const raceResult = await Promise.race([
            networkFetch,
            new Promise((resolve) => setTimeout(() => resolve(null), NAVIGATION_NETWORK_TIMEOUT_MS))
          ]);
          if (raceResult) {
            return raceResult;
          }
          event.waitUntil(networkFetch);
          return cachedIndex;
        }

        const freshRes = await networkFetch;
        if (freshRes) return freshRes;

        const fallback = (await cache.match('/index.html')) || (await cache.match('/'));
        if (fallback) return fallback;

        return fetch(request);
      })()
    );
    return;
  }

  // Static assets (manifest, icons, scripts) -> Cache-First with strict content-type validation
  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE_NAME);
      const cached = await cache.match(request);
      if (cached) return cached;
      try {
        const netRes = await fetch(request, { credentials: 'same-origin' });
        if (isValidAssetResponse(url.pathname, netRes)) {
          cache.put(request, netRes.clone());
        }
        return netRes;
      } catch (err) {
        return cached || Response.error();
      }
    })()
  );
});
