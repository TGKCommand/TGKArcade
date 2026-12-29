"""Rally opens like the other three games (looks only). Its page is a separate file, so a tap used to show the start-up screen, a half-built page and a second loading screen.
Now one screen covers all of it: "Loading Rally Daily" when the game is tapped, the race loading screen when Race is tapped, and "Back to games" / "Loading Arcade Daily" on the way back.
Run from the repo root; safe to run twice. `rally(p)` is also called by tools/rally-live/build_rally_page.py."""
import sys

COVER = r'''<div id="rlCov" hidden role="status"><div class="lt"></div><div class="lb"><i></i></div></div><style>#rlCov{position:fixed;inset:0;z-index:99971;background:#0b0d10;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px}#rlCov[hidden]{display:none}#rlCov .lt{font-size:26px;font-style:italic;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:#fff;text-align:center}#rlCov .lb{width:min(70vw,320px);height:6px;background:rgba(255,255,255,.14);overflow:hidden}#rlCov .lb i{display:block;width:40%;height:100%;background:#e8731c;animation:rlCovLd 1s linear infinite}@keyframes rlCovLd{from{transform:translateX(-100%)}to{transform:translateX(260%)}}html.rlgo #loadScr{opacity:1;pointer-events:auto;transition:none}</style>
<script>/* one loading screen between the main menu and Rally's own page */
window.__rlCov = function (t) { var e = document.getElementById('rlCov'); if (!e) return; if (t) e.firstChild.textContent = t; e.hidden = !t; };
'''
ENTER = COVER + r'''(function () { var R = window.__rally || {}, H = document.documentElement, $ = function (i) { return document.getElementById(i); }, race = R.go || (R.run && R.kind === 'ghost'), rep = !!R.run && !race, t0 = Date.now(), ok = 0, pg = 0, S = null;
  var shown = function (e) { return !!e && e.style.display !== 'none' && e.offsetParent !== null || !!e && getComputedStyle(e).position === 'fixed' && getComputedStyle(e).display !== 'none'; }, st = function () { try { var x = __tgk.state; return typeof x === 'function' ? x() : x; } catch (e) { return ''; } };
  var ready = function () { var P = $('demoPanel'), n = $('dpName'); return !!P && P.className === 'real' && st() === 'menu' && !document.body.classList.contains('booting') && !shown($('demoLoad')) && !!n && !!n.textContent && !/^Loading/.test(n.textContent); };
  var bad = function () { var f = $('fatal'); return Date.now() - t0 > 90000 || !!f && !f.classList.contains('hidden') && getComputedStyle(f).display !== 'none'; };
  if (!race) { window.__rlCov(rep ? 'Loading replay' : 'Loading Rally Daily'); var iv = setInterval(function () { var r = ready(); if (r && !pg) pg = Date.now(); ok = r || (rep && st() && st() !== 'menu' && !shown($('demoLoad'))) ? ok + 1 : 0; if (bad() || (ok > 1 && (!rep || st() !== 'menu' || Date.now() - pg > 5000))) { clearInterval(iv); window.__rlCov(null); } }, 80); return; }
  /* Race: the race loading screen is up from the first moment, with the same tip and its bar carrying on */
  H.classList.add('rlgo'); try { S = JSON.parse(sessionStorage.getItem('tgk.rlgo') || 'null'); sessionStorage.removeItem('tgk.rlgo'); } catch (e) { } var p0 = S && S.p > 0 && S.p < 0.4 ? S.p : 0.04; window.__rlP = p0;
  var set = function () { var a = $('lsTrack'); if (!a) return; a.textContent = 'Rally Daily'; $('lsStep').textContent = 'Loading the course'; if (S && S.tip) $('lsTip').textContent = S.tip; if (S && S.logo) { $('lsLogo').src = S.logo; $('lsLogo').hidden = false; } $('lsFill').style.width = Math.round(p0 * 100) + '%'; $('lsCancel').onclick = function () { window.__rlCov('Back to games'); location.href = './?home=1'; }; };
  set(); var iv2 = setInterval(function () { var L = $('loadScr'); if (!L) return; if (L.classList.contains('on')) { clearInterval(iv2); H.classList.remove('rlgo'); return; } window.__rlP = p0 + (0.36 - p0) * (1 - Math.exp(-(Date.now() - t0) / 5000)); $('lsFill').style.width = Math.round(window.__rlP * 100) + '%'; ok = ready() || (st() && st() !== 'menu') ? ok + 1 : 0; if (ok > 40 || bad()) { clearInterval(iv2); H.classList.remove('rlgo'); } }, 80); })();
</script>
'''
BACK = COVER + r'''/* back from Rally's page (?home=1, ?game=, ?open=) */
(function () { var s = location.search, g = /[?&]game=(arcade|real|drift)(?:&|$)/.exec(s), o = /[?&]open=/.test(s), h = /[?&]home=1(?:&|$)/.test(s), $ = function (i) { return document.getElementById(i); }, t0 = Date.now(), ok = 0, at = 0; if (!g && !o && !h) return; if (o) g = null;
  window.__rlCov(g ? 'Loading ' + { arcade: 'Arcade', real: 'Realistic', drift: 'Drift' }[g[1]] + ' Daily' : o ? 'Loading' : 'Back to games');
  var iv = setInterval(function () { var P = $('demoPanel'), L = $('demoLoad'), f = $('fatal'), n = $('dpName'), up = !!P && !document.body.classList.contains('booting') && !!L && L.style.display === 'none', q = false; if (up && !at) at = Date.now();
    if (up) q = g ? P.className === g[1] && !!n.textContent && !/^Loading/.test(n.textContent) : o ? !!document.querySelector('.sheet:not(.hidden)') || document.body.classList.contains('gar') || !!$('demoBoard') && $('demoBoard').style.display !== 'none' || Date.now() - at > 3000 : P.className === 'pick'; ok = q ? ok + 1 : 0;
    if (ok > 1 || Date.now() - t0 > 60000 || !!f && !f.classList.contains('hidden') && getComputedStyle(f).display !== 'none') { clearInterval(iv); window.__rlCov(null); if (h) try { history.replaceState(null, '', location.pathname); } catch (e) { } } }, 80); })();
</script>
'''


def sub(p, a, b):
    assert p.count(a) == 1, (p.count(a), a[:90]); return p.replace(a, b)


def after_screen(p, html):
    a = '<button type="button" id="lsCancel">Cancel</button></div>\n'; return sub(p, a, a + html)


def rally(p):
    if 'id="rlCov"' in p: return p
    p = after_screen(p, ENTER)
    p = sub(p, "$('lsFill').style.width = '4%'; lsLines(false);", "var b9 = Math.max(0.04, Math.min(0.45, window.__rlP || 0)); $('lsFill').style.width = Math.round(b9 * 100) + '%'; lsLines(false);")
    p = sub(p, "c = window.__rcv = { p: 0.04, t: performance.now() };", "c = window.__rcv = { p: b9, t: performance.now() };")
    p = sub(p, "c.p = 0.04 + 0.46 * (1 - Math.exp(", "c.p = b9 + (0.5 - b9) * (1 - Math.exp(")
    p = sub(p, "leave = function (q) { location.href = './' + (q ? '?' + q : ''); };", "leave = function (q) { var g = /^game=(\\w+)/.exec(q || ''); window.__rlCov(g ? 'Loading ' + ({ arcade: 'Arcade', real: 'Realistic', drift: 'Drift' }[g[1]] || '') + ' Daily' : q ? 'Loading' : 'Back to games'); setTimeout(function () { location.href = './?' + (q || 'home=1'); }, 50); };")
    return p


def index(p):
    if 'id="rlCov"' in p: return p
    p = after_screen(p, BACK)
    a = "    var goRallyRun = function (D, id, kind) { raceCover('Rally Daily');"
    p = sub(p, a, r'''    /* the screen that is up when Rally's page takes over: the same as for the other games. The race loading screen hands over its tip, logo and bar */
    var rallyCover = function (race, label) { if (!race) { $('demoLoadT').textContent = label; loadEl.style.display = ''; return; } raceCover('Rally Daily'); setTimeout(function () { try { sessionStorage.setItem('tgk.rlgo', JSON.stringify({ p: window.__rcv ? window.__rcv.p : 0.04, tip: $('lsTip').textContent, logo: $('lsLogo').getAttribute('src') || '' })); } catch (e) { } }, 40); };
    var goRallyRun = function (D, id, kind) { rallyCover(kind === 'ghost', 'Loading replay');''')
    # today's stage is asked for first when it is not known yet: without it Rally's page has to load twice
    i = p.index("    var goRally = function (quick) {"); j = p.index('\n', i)
    p = p[:i] + r"""    var goRally = function (quick) { rallyCover(quick, 'Loading Rally Daily'); var gone = 0, t0 = Date.now(), go = function () { if (gone++) return; var L = []; if (RALLY.stage) L.push('stage=' + RALLY.stage); if (RALLY.stage && RALLY.sky && RALLY.sky !== 'auto') L.push('sky=' + RALLY.sky); if (quick) L.push('go=1'); var u = 'rally.html' + (L.length ? '?' + L.join('&') : ''); setTimeout(function () { if (quick && !window.__rcv) return; location.href = u; }, Math.max(0, 60 - (Date.now() - t0))); };       /* (Cancel pressed meanwhile: stay) */
      if (RALLY.stage) { go(); return; } api('/rest/v1/rpc/rally_state', { method: 'POST', body: {}, timeout: 4000 }).then(function (r) { rallyTake(r && r.status === 200 ? r.body : null); go(); }).catch(go); };""" + p[j:]
    p = sub(p, "var b = r && r.status === 200 ? r.body : null; if (!b || typeof b !== 'object') return; RALLY.open = b.open === true; RALLY.stage = /^[a-z]{3,8}$/.test(b.stage || '') ? b.stage : null; RALLY.sky = /^[a-z]{3,8}$/.test(b.sky || '') ? b.sky : null; rallyTick(); }).catch(function () { }); };", "var b = r && r.status === 200 ? r.body : null; if (b) rallyTake(b); else RALLY.at = Date.now() - 595000; }).catch(function () { RALLY.at = Date.now() - 595000; }); };       /* (no answer: ask again in 5 seconds, not in 10 minutes) */\n    var rallyTake = function (b) { if (!b || typeof b !== 'object') return; RALLY.open = b.open === true; RALLY.stage = /^[a-z]{3,8}$/.test(b.stage || '') ? b.stage : null; RALLY.sky = /^[a-z]{3,8}$/.test(b.sky || '') ? b.sky : null; rallyTick(); };")
    return p


if __name__ == '__main__':
    for f, fn in (('index.html', index), ('rally.html', rally)):
        s = open(f, encoding='utf-8', newline='').read(); t = fn(s)
        if t != s: open(f, 'w', encoding='utf-8', newline='').write(t)
        print(f, 'changed' if t != s else 'already in')
