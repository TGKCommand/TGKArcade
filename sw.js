/* TGK Daily Race: makes the game installable. Always loads the newest files when online; keeps the last copy for when the connection drops. */
var CACHE = 'tgk-race-v1';
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (e) { e.waitUntil(self.clients.claim()); });
self.addEventListener('fetch', function (e) {
  var r = e.request, u = new URL(r.url);
  if (r.method !== 'GET') return;
  var ours = u.origin === self.location.origin, lib = /three(\.min)?\.js$/.test(u.pathname);
  if (!ours && !lib) return;                                   /* the leaderboard, login and store are never cached */
  e.respondWith(fetch(r).then(function (res) {
    if (res && (res.ok || res.type === 'opaque') && !u.search) { var copy = res.clone(); caches.open(CACHE).then(function (c) { c.put(r, copy); }); }
    return res;
  }).catch(function () { return caches.match(r, { ignoreSearch: r.mode === 'navigate' }).then(function (hit) { return hit || Response.error(); }); }));
});
