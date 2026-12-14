const CACHE_NAME = 'masjid-hisab-cache-v11';
const APP_SHELL_URL = './index.html';
const APP_SHELL = [
  APP_SHELL_URL,
  './manifest.json',
  './Kalpurush.ttf',
  './icon-192.png',
  './icon-512.png',
  './icon-512-maskable.png',
  './dues-tab-icon.png',
  './edit-icon.png',
  './delete-icon.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL)).catch(()=>{})
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((names) =>
      Promise.all(names.filter((n) => n !== CACHE_NAME).map((n) => caches.delete(n)))
    )
  );
  self.clients.claim();
});

// Network-first for the app page itself (so updates show up immediately when online),
// falling back to the cached app shell when offline. The app shell is always cached
// under one canonical key (APP_SHELL_URL) regardless of the exact request URL
// (e.g. "/" vs "/index.html"), so the offline fallback always finds it.
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  const url = new URL(event.request.url);
  // Google Drive / সাইন-ইন অনুরোধ কখনোই ক্যাশ হবে না (সবসময় সরাসরি নেটওয়ার্কে)
  if(/(^|\.)(googleapis\.com|accounts\.google\.com)$/.test(url.hostname)) return;
  const isAppPage = event.request.mode === 'navigate' || url.pathname.endsWith('index.html') || url.pathname === '/';

  if (isAppPage) {
    event.respondWith(
      fetch(event.request)
        .then((response) => {
          if (response && response.status === 200) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(APP_SHELL_URL, copy));
          }
          return response;
        })
        .catch(() =>
          caches.match(APP_SHELL_URL).then((shell) => shell || caches.match(event.request))
        )
    );
    return;
  }

  event.respondWith(
    caches.match(event.request).then((cached) => {
      const network = fetch(event.request)
        .then((response) => {
          if (response && response.status === 200) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
          }
          return response;
        })
        .catch(() => cached);
      return cached || network;
    })
  );
});
