/* TGK Daily Race: makes the game installable. Always loads the newest files when online; keeps the last copy for when the connection drops. */
/* (STAGE 2) One store with a number. A new number moves the game's own page and the 3D library over and throws the old store away, so nothing old stays behind. A file with a version in its address (?v=) is kept too, and takes the place of its older
   version: a page can only ever get the version it asks for. Staff pages (5 MB each) are not kept. */
var CACHE = 'tgk-race-v2', WAIT = 8000, GIVEUP = 20000, STAFF = /\/(staff|rally-staff)[^\/]*\.html$/;
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (e) { e.waitUntil(tidy().catch(function () { }).then(function () { return self.clients.claim(); })); });
function tidy() {
  return caches.keys().then(function (names) { var old = names.filter(function (n) { return /^tgk-race-/.test(n) && n !== CACHE; }); if (!old.length) return;
    return caches.open(CACHE).then(function (now) { return Promise.all(old.map(function (n) { return caches.open(n).then(function (was) { return was.keys().then(function (rs) { return Promise.all(rs.map(function (r) {
      var u = new URL(r.url); if (!/(\/|\/index\.html|\/rally\.html|\.min\.js|manifest\.json|\.png)$/.test(u.pathname) || STAFF.test(u.pathname)) return; return was.match(r).then(function (res) { return now.match(r).then(function (have) { if (res && !have) return now.put(r, res); }); }); })); }); }).then(function () { return caches.delete(n); }); })); }); }); }
/** keeps a file, and drops the other versions of the same one */
function keep(r, res) { var u = new URL(r.url); return caches.open(CACHE).then(function (c) { return c.put(r, res).then(function () { if (!u.search) return; return c.keys(r, { ignoreSearch: true }).then(function (rs) { return Promise.all(rs.map(function (o) { return o.url !== r.url && /\?v=/.test(o.url) ? c.delete(o) : 0; })); }); }); }); }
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
    if (res && (res.status === 200 || res.type === 'opaque') && (!u.search || (r.mode !== 'navigate' && /^\?v=[\w.]+$/.test(u.search))) && !STAFF.test(u.pathname)) { var copy = res.clone(); e.waitUntil(keep(r, copy).catch(function () { })); }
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
