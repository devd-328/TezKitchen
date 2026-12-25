/*
 * Opens the counter page when the server can't be reached. It only reads the copy that the counter page
 * saved of itself (src/lib/offline-page.ts) and never saves anything, so no other page can end up here.
 */
const CACHE = 'counter-page';
const WAIT_MS = 5000;

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

const saved = (path) => caches.match(path, { cacheName: CACHE, ignoreSearch: true, ignoreVary: true });

async function openCounter(request) {
  const copy = await saved('/counter');
  if (!copy) return fetch(request);
  // The newest page is better, but a cashier shouldn't wait long for a connection that hangs.
  const late = new Promise((resolve) => setTimeout(resolve, WAIT_MS, copy));
  const newest = fetch(request).then((res) => (res.status >= 500 ? copy : res));
  return Promise.race([newest, late]).catch(() => copy);
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const { origin, pathname } = new URL(request.url);
  if (origin !== self.location.origin) return;
  if (request.mode === 'navigate' && pathname === '/counter') {
    event.respondWith(openCounter(request));
  } else if (pathname.startsWith('/_next/static/')) {
    // These files never change: a new version gets a new name.
    event.respondWith(saved(pathname).then((copy) => copy ?? fetch(request)));
  }
  // Everything else, such as the API and the manager pages, goes to the network as if this file didn't exist.
});
