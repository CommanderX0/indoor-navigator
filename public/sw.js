/* Service worker: the app shell and the building data keep working without a connection.
   Strategy: network first (always fresh when online), cached copy when offline. Writes are never intercepted. */
const VERSION = 'v6';
const SHELL_CACHE = 'shell-' + VERSION, API_CACHE = 'api-' + VERSION;
const SHELL = ['/', '/style.css', '/js/routing.js', '/js/qr.js', '/js/app.js', '/js/editor.js', '/manifest.webmanifest', '/privacy.html', '/terms.html', '/delete-account.html', '/icons/icon-192.png', '/icons/icon-512.png', '/data/bibalex-e-level.svg'];
// read-only data needed to find routes offline: buildings, maps, floor plans, reports, favourites
const CACHEABLE_API = /^\/api\/(venues(\/\d+\/(map|plan\/\d+))?|reports|favorites)$/;

self.addEventListener('install', (e) => e.waitUntil(caches.open(SHELL_CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(
  caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== SHELL_CACHE && k !== API_CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
// signing in/out clears cached API data so one person's private data is never served to the next person on the same device
self.addEventListener('message', (e) => {
  if (e.data === 'clear-api') e.waitUntil(caches.delete(API_CACHE).then(() => e.ports[0] && e.ports[0].postMessage('done')));
});
self.addEventListener('fetch', (e) => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin) return;
  const api = url.pathname.startsWith('/api/');
  if (api && !CACHEABLE_API.test(url.pathname)) return;   // everything else goes straight to the network
  e.respondWith(networkFirst(req, api ? API_CACHE : SHELL_CACHE));
});
async function networkFirst(req, name) {
  const cache = await caches.open(name);
  try {
    const res = await fetch(req);
    if (res.ok) cache.put(req, res.clone());
    return res;
  } catch {
    const hit = (await cache.match(req)) || (req.mode === 'navigate' ? await cache.match('/') : undefined);
    return hit || Response.error();
  }
}
