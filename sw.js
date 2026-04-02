const CACHE_NAME = 'sally-v1.7';
const ASSETS_TO_CACHE = [
  './',
  './index.html',
  './styles.css',
  './app.js',
  './manifest.json',
  './icon.svg',
  './favicon.png',
  './icon-192.png',
  './icon-512.png',
  './fonts/bebas-0.woff2',
  './fonts/bebas-1.woff2',
  './fonts/dm-mono-2.woff2',
  './fonts/dm-mono-3.woff2',
  './fonts/dm-mono-4.woff2',
  './fonts/dm-mono-5.woff2',
  './fonts/dm-mono-6.woff2',
  './fonts/dm-mono-7.woff2'
];

// Install Event: Safe Pre-caching
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(async (cache) => {
      console.log('[Service Worker] Pre-caching static assets safely');
      for (const asset of ASSETS_TO_CACHE) {
        try {
          const res = await fetch(asset, { cache: 'reload' });
          if (res && res.status === 200) {
            await cache.put(asset, res.clone());
          }
        } catch (e) {
          console.warn('[Service Worker] Asset failed to cache:', asset, e);
        }
      }
    })
  );
  self.skipWaiting();
});

// Activate Event: Cleanup old caches
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keyList) => {
      return Promise.all(
        keyList.map((key) => {
          if (key !== CACHE_NAME) {
            console.log('[Service Worker] Removing old cache', key);
            return caches.delete(key);
          }
        })
      );
    })
  );
  self.clients.claim();
});

// Fetch Event: Cache-First Strategy
self.addEventListener('fetch', (event) => {
  // Only handle GET requests
  if (event.request.method !== 'GET') return;

  // Bypass cross-origin requests completely. 
  // This prevents Safari from crashing on third-party redirects or opaque tracking responses.
  if (!event.request.url.startsWith(self.location.origin)) {
    return;
  }

  event.respondWith(
    caches.match(event.request).then((response) => {
      // Return cached version if found
      if (response) {
        return response;
      }

      // Otherwise, fetch from network
      return fetch(event.request)
        .then((networkResponse) => {
          let finalResponse = networkResponse;
          
          // Fix for Safari: "Response served by service worker has redirections"
          // We must ensure the status is valid natively (>0) before creating a new Response.
          if (finalResponse.redirected && finalResponse.status !== 0) {
            try {
              finalResponse = new Response(finalResponse.body, {
                headers: finalResponse.headers,
                status: finalResponse.status,
                statusText: finalResponse.statusText,
              });
            } catch (e) {
              console.warn('[Service Worker] Failed to clean redirected response', e);
            }
          }

          // If the request was successful, clone and cache it
          if (finalResponse && finalResponse.status === 200) {
            return caches.open(CACHE_NAME).then((cache) => {
              cache.put(event.request, finalResponse.clone());
              return finalResponse;
            });
          }
          return finalResponse;
        })
        .catch(() => {
          // Fallback if network fails and not in cache
        });
    })
  );
});
