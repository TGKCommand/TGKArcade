#!/usr/bin/env python3
"""build.py: staff-drift-real.html from index.html. STAFF ONLY: today's Drift car against three more realistic ones, switched while driving (keys 1 to 4). Nothing is sent or saved; index.html and the server are untouched.
Research behind it: project doc "Real drift car research vs the game 2027-01-01"."""
import os, re, sys
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../..'); s = open(R + '/index.html', encoding='utf8').read()
def rp(a, b, n=1):
    global s
    if s.count(a) != n: sys.exit('STOP %d: %s' % (s.count(a), a[:100]))
    s = s.replace(a, b)
# the car: izK = how hard it is to turn for its weight (m2); cast = the front wheels follow the way the front axle really travels
rp("  function driftInit(s, u) {", """  var DSETS = [null, { izK: 2.6 }, { izK: 1.9 }, { izK: 2.3, kF: 95000, kR: 62000, cF: 6900, cR: 5100, arbF: 7000, arbR: 1500, downCl: 1.2, cast: 0.95, alignRate: 7 }].map(function (m) { return m && Object.freeze(Object.assign({}, DCAR_DRIFT9, m)); });
  function dsNow() { return typeof window !== 'undefined' && window.__dSet >= 0 ? window.__dSet | 0 : 3; }
  function driftInit(s, u) {""")
rp("var D = s.dCfg || DCAR, L = D.a1 + D.a2, hT", "var D = s.dCfg === DCAR_DRIFT9 && DSETS[dsNow()] || s.dCfg || DCAR, L = D.a1 + D.a2, hT")
rp("clamp(beta0 * D.selfAlign, -D.steerLock, D.steerLock) : 0;", "clamp(D.cast ? DM.atan2(v + r * D.a1, Math.max(au0, 3)) * D.cast : beta0 * D.selfAlign, -D.steerLock, D.steerLock) : 0;")
rp("if (t5.drift === true && raceDate.slice(0, 10) >= '2027-01-02') t5.hold22 = true;", "if (t5.drift === true) t5.hold22 = true;")       # the car as it is from tomorrow on
# the wheel in the hands: with my pick its pull follows how hard the front tires are really working
k = "       /* (POWER 85) a slide in Drift: the wheel pulls into the countersteer a little less hard */\n"
rp(k, k + "      if (driftMode && window.__dSet === 3 && sim.dUse) f.sat *= 0.5 + 0.5 * C.clamp((sim.dUse[0] + sim.dUse[1]) / 2, 0, 1);\n")
hd = open(R + '/staff-smooth.html', encoding='utf8').read(); hd = hd[hd.index('<meta name="robots"'):hd.index('</script>') + 9]
for a, b in (('STAFF TEST: smooth racing. Nothing is saved', 'STAFF: Drift car test. Nothing is saved'), ("if (ss) m = ss;", "if (ss) m = ss; m['tgk.ghost'] = '0';")):
    if hd.count(a) != 1: sys.exit('STOP: staff head')
    hd = hd.replace(a, b)
ks = set(re.findall(r"tgk\.staff\w+", hd)); assert len(ks) == 1, ks; hd = hd.replace(ks.pop(), 'tgk.staffDriftReal')
hd = "<script>if (!/[?&]game=drift/.test(location.search)) location.replace(location.pathname + '?game=drift');</script>" + hd
rp('<head><script id="tgkBars">', '<head>' + hd + '<script id="tgkBars">')
panel = r"""<style>#dsP{position:fixed;left:50%;transform:translateX(-50%);top:calc(env(safe-area-inset-top,0px) + 4px);z-index:99980;background:rgba(12,15,18,.86);border:1px solid rgba(255,255,255,.22);border-radius:10px;padding:5px 6px;color:#fff;font:600 12px/1.25 system-ui,sans-serif;text-align:center;width:max-content;max-width:min(96vw,430px)}#dsP div{display:flex;gap:4px;justify-content:center}#dsP button{all:unset;box-sizing:border-box;cursor:pointer;min-height:34px;padding:0 9px;display:flex;align-items:center;border-radius:7px;background:rgba(255,255,255,.1);white-space:nowrap}#dsP button.on{background:#0f8f84}#dsP button:focus-visible{outline:2px solid #fff}#dsP p{margin:4px 2px 0;font-weight:500;color:#cdd5db}#dsP.mini p{display:none}@media(max-width:480px),(max-height:480px){#dsP{font-size:11px}#dsP button{padding:0 7px;min-height:30px}#dsP.race p{display:none}}</style>
<div id="dsP" role="group" aria-label="Drift car"><div></div><p></p></div><script>(function () {
  var S = [['Today', 'The live car, 10% less power.'], ['Step 1', 'Turns easier (2.6). Everything else as today.'], ['Real turn', 'Turns as easily as real cars (1.9). Liveliest, easiest to spin.'], ['My pick', 'Turns easier (2.3), softer springs, less downforce, front wheels steer themselves into the slide.']];
  var P = document.getElementById('dsP'), B = P.firstChild, T = P.lastChild, K = 'tgk.dset', v = 3; try { var q = sessionStorage.getItem(K); if (q !== null && q >= 0 && q < 4) v = +q; } catch (e) { }
  function show() { [].forEach.call(B.children, function (b, i) { b.className = i === v ? 'on' : ''; b.setAttribute('aria-pressed', i === v); }); T.textContent = S[v][1]; }
  function pick(i) { if (i === v) return; v = window.__dSet = i; try { sessionStorage.setItem(K, i); } catch (e) { } show(); if (document.body.classList.contains('racing')) { var r = document.getElementById('pRestartTop'); if (r) r.click(); } }
  S.forEach(function (x, i) { var b = document.createElement('button'); b.type = 'button'; b.textContent = (i + 1) + ' ' + x[0]; b.addEventListener('click', function () { pick(i); b.blur(); }); B.appendChild(b); }); window.__dSet = v; show();
  window.addEventListener('keydown', function (e) { var n = /^(?:Digit|Numpad)([1-4])$/.exec(e.code); if (n && !e.repeat && !/INPUT|SELECT|TEXTAREA/.test(e.target.tagName || '')) { e.preventDefault(); pick(n[1] - 1); } });
  setInterval(function () { P.classList.toggle('race', document.body.classList.contains('racing')); }, 400);
})();</script>"""
i = s.rfind('</body>'); s = s[:i] + panel + s[i:]
open(R + '/staff-drift-real.html', 'w', encoding='utf8').write(s); print('staff-drift-real.html', len(s))
