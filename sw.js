const CACHE_NAME = 'sally-v1.22';
const ASSETS_TO_CACHE = [
  './',
  './index.html',
  './styles.css',
  './js/main.js',
  './js/utils.js',
  './js/wakeLock.js',
  './js/flash.js',
  './js/theme.js',
  './js/audio.js',
  './js/challengeData.js',
  './js/challenge.js',
  './js/drills.js',
  './js/training.js',
  './manifest.json',
  './icon.svg',
  './favicon.png',
  './icon-192.png',
  './icon-512.png',
  './fonts/fonts.css',
  './fonts/J7aHnp1uDWRBEqV98dVQztYldFcLowEF.woff2',
  './fonts/LYjYdG7kmE0gV69VVPPdFl06VN_JHIS01zO0vg.woff2',
  './fonts/LYjYdG7kmE0gV69VVPPdFl06VN_JHIS11zM.woff2',
  './fonts/LYjYdG7kmE0gV69VVPPdFl06VN_JHIS71zO0vg.woff2'
];

// Helper to fix Safari "Response served by service worker has redirections"
function createCleanResponse(response) {
  if (response.redirected && response.status !== 0) {
    try {
      return new Response(response.body, {
        headers: response.headers,
        status: response.status,
        statusText: response.statusText,
      });
    } catch (e) {
      console.warn('[Service Worker] Failed to clean response', e);
    }
  }
  return response;
}

// Install Event: Safe Pre-caching
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(async (cache) => {
      console.log('[Service Worker] Pre-caching static assets safely');
      for (const asset of ASSETS_TO_CACHE) {
        try {
          const res = await fetch(asset, { cache: 'reload' });
          if (res && res.status === 200) {
            const cleanRes = createCleanResponse(res.clone());
            await cache.put(asset, cleanRes);
          }
        } catch (e) {
          console.warn('[Service Worker] Asset failed to cache:', asset, e);
        }
      }
    })
  );
  // We no longer call self.skipWaiting() automatically.
  // Instead we wait for the user to explicitly accept the update.
});

// Listen for SKIP_WAITING message from main.js when user clicks update
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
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
          
          // Fix for Safari: Clean redirection from the response before serving or caching it
          finalResponse = createCleanResponse(finalResponse);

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
