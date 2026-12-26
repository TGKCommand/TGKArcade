/* TGK Daily Race: makes the game installable. Always loads the newest files when online; keeps the last copy for when the connection drops. */
var CACHE = 'tgk-race-v1', WAIT = 8000, GIVEUP = 20000;
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (e) { e.waitUntil(self.clients.claim()); });
self.addEventListener('fetch', function (e) {
  var r = e.request, u = new URL(r.url);
  if (r.method !== 'GET') return;
  var ours = u.origin === self.location.origin, lib = /three(\.min)?\.js$/.test(u.pathname);
  if (!ours && !lib) return;                                   /* the leaderboard, login and store are never cached */
  var page = r.mode === 'navigate' || lib, ac = page && self.AbortController ? new AbortController() : null, stop = 0;
  /* the page itself is always checked with the server (a short "has it changed?" when it has not): the browser's own 10 minute copy showed the old game after an update */
  var opt = {}; if (ac) opt.signal = ac.signal; if (r.mode === 'navigate') opt.cache = 'no-cache';
  var net = (ac || opt.cache ? fetch(r, opt) : fetch(r)).then(function (res) {
    clearTimeout(stop);
    if (res && (res.ok || res.type === 'opaque') && !u.search) { var copy = res.clone(); e.waitUntil(caches.open(CACHE).then(function (c) { return c.put(r, copy); }).catch(function () { })); }
    return res;
  });
  function saved() { return caches.match(r, { ignoreSearch: r.mode === 'navigate' }); }
  var safe = net.catch(function () { return saved().then(function (hit) { return hit || Response.error(); }); });
  if (!page) { e.respondWith(safe); return; }
  /* the page itself and the 3D library: no answer after 8 seconds opens the saved copy (none saved: keep waiting). The newest one is still saved for next time when it arrives; a request with no answer after 20 seconds is dropped so it cannot hold up the next visit. */
  e.respondWith(new Promise(function (done) {
    var t = setTimeout(function () { saved().then(function (hit) { if (hit) { done(hit); if (ac) stop = setTimeout(function () { ac.abort(); }, GIVEUP - WAIT); } }).catch(function () { }); }, WAIT);
    safe.then(function (res) { clearTimeout(t); done(res); });
  }));
  e.waitUntil(safe.catch(function () { }));
});
