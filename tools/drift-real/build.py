#!/usr/bin/env python3
"""build.py: staff-drift-real.html from index.html. STAFF ONLY: today's Drift car against two calmer ones, switched while driving (keys 1 to 3), and four amounts of power (keys 4 to 7). The first round (quicker to rotate, izK 2.6 to 1.9) was "way too twitchy" (Jon, 2027-01-01 20:46). Nothing is sent or saved; index.html and the server are untouched.
Research behind it: project doc "Real drift car research vs the game 2027-01-01"."""
import os, re, sys
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../..'); s = open(R + '/index.html', encoding='utf8').read()
def rp(a, b, n=1):
    global s
    if s.count(a) != n: sys.exit('STOP %d: %s' % (s.count(a), a[:100]))
    s = s.replace(a, b)
# the car: izK = how hard it is to turn for its weight (m2); cast = the front wheels follow the way the front axle really travels
rp("  function driftInit(s, u) {", """  var DSETS = [null, { izK: 3.8, kF: 95000, kR: 62000, cF: 6900, cR: 5100, arbF: 8000, arbR: 1700 }, { izK: 4.0, kF: 95000, kR: 62000, cF: 6900, cR: 5100, arbF: 8000, arbR: 1700, steerRate: 5 }].map(function (m) { return m && Object.freeze(Object.assign({}, DCAR_DRIFT9, m)); });
  function dsNow() { return typeof window !== 'undefined' && window.__dSet >= 0 ? window.__dSet | 0 : 1; }
  function driftInit(s, u) {""")
rp("var D = s.dCfg || DCAR, L = D.a1 + D.a2, hT", "var D = s.dCfg === DCAR_DRIFT9 && DSETS[dsNow()] || s.dCfg || DCAR, L = D.a1 + D.a2, hT")
rp("clamp(beta0 * D.selfAlign, -D.steerLock, D.steerLock) : 0;", "clamp(D.cast ? DM.atan2(v + r * D.a1, Math.max(au0, 3)) * D.cast : beta0 * D.selfAlign, -D.steerLock, D.steerLock) : 0;")
rp("if (t5.drift === true && raceDate.slice(0, 10) >= '2027-01-02') t5.hold22 = true;", "if (t5.drift === true) t5.hold22 = true;")       # the car as it is from tomorrow on
rp("(t.hold22 === true || this.hQ === true ? 0.9 : 0.85)", "(typeof window !== 'undefined' && window.__dPow > 0 ? window.__dPow : 0.9)")       # power, as a share of what the Drift car had before 2027-01-01
# the wheel in the hands: with my pick its pull follows how hard the front tires are really working
k = "       /* (POWER 85) a slide in Drift: the wheel pulls into the countersteer a little less hard */\n"
rp(k, k + "      if (driftMode && window.__dSet > 0 && sim.dUse) f.sat *= 0.5 + 0.5 * C.clamp((sim.dUse[0] + sim.dUse[1]) / 2, 0, 1);\n")
hd = open(R + '/staff-smooth.html', encoding='utf8').read(); hd = hd[hd.index('<meta name="robots"'):hd.index('</script>') + 9]
for a, b in (('STAFF TEST: smooth racing. Nothing is saved', 'STAFF: Drift car test. Nothing is saved'), ("if (ss) m = ss;", "if (ss) m = ss; m['tgk.ghost'] = '0';")):
    if hd.count(a) != 1: sys.exit('STOP: staff head')
    hd = hd.replace(a, b)
ks = set(re.findall(r"tgk\.staff\w+", hd)); assert len(ks) == 1, ks; hd = hd.replace(ks.pop(), 'tgk.staffDriftReal')
hd = "<script>if (!/[?&]game=drift/.test(location.search)) location.replace(location.pathname + '?game=drift');</script>" + hd
rp('<head><script id="tgkBars">', '<head>' + hd + '<script id="tgkBars">')
panel = r"""<style>#dsP{position:fixed;left:50%;transform:translateX(-50%);top:calc(env(safe-area-inset-top,0px) + 4px);z-index:99980;background:rgba(12,15,18,.86);border:1px solid rgba(255,255,255,.22);border-radius:10px;padding:5px 6px;color:#fff;font:600 12px/1.25 system-ui,sans-serif;text-align:center;width:max-content;max-width:min(96vw,430px)}#dsP div{display:flex;gap:4px;justify-content:center}#dsP button{all:unset;box-sizing:border-box;cursor:pointer;min-height:34px;padding:0 9px;display:flex;align-items:center;border-radius:7px;background:rgba(255,255,255,.1);white-space:nowrap}#dsP button.on{background:#0f8f84}#dsP button:focus-visible{outline:2px solid #fff}#dsP p{margin:4px 2px 0;font-weight:500;color:#cdd5db}#dsP.mini p{display:none}@media(max-width:480px),(max-height:480px){#dsP{font-size:11px}#dsP button{padding:0 7px;min-height:30px}#dsP.race p{display:none}}</style>
<div id="dsP" role="group" aria-label="Drift car"><div></div><div style="margin-top:4px"></div><p></p></div><script>(function () {
  var S = [['Today', 'The live car.'], ['Calm', 'Softer springs. Swings a touch slower than today.'], ['Extra calm', 'Softer springs, slower to swing, slower steering.']];
  var P = document.getElementById('dsP'), B = P.firstChild, Q = P.children[1], T = P.lastChild, W = [[0.9, '685 hp (live)'], [1, '760'], [1.1, '835'], [1.317, '1000 hp']], w = 1, K = 'tgk.dset2', v = 1; try { var q = sessionStorage.getItem(K); if (q !== null && q >= 0 && q < 3) v = +q; q = sessionStorage.getItem(K + 'p'); if (q !== null && q >= 0 && q < 4) w = +q; } catch (e) { }
  function show() { [].forEach.call(B.children, function (b, i) { b.className = i === v ? 'on' : ''; b.setAttribute('aria-pressed', i === v); }); [].forEach.call(Q.children, function (b, i) { b.className = i === w ? 'on' : ''; b.setAttribute('aria-pressed', i === w); }); T.textContent = S[v][1]; }
  function again() { if (document.body.classList.contains('racing')) { var r = document.getElementById('pRestartTop'); if (r) r.click(); } }
  function pow(i) { if (i === w) return; w = i; window.__dPow = W[i][0]; try { sessionStorage.setItem(K + 'p', i); } catch (e) { } show(); again(); }
  function pick(i) { if (i === v) return; v = window.__dSet = i; try { sessionStorage.setItem(K, i); } catch (e) { } show(); again(); }
  S.forEach(function (x, i) { var b = document.createElement('button'); b.type = 'button'; b.textContent = (i + 1) + ' ' + x[0]; b.addEventListener('click', function () { pick(i); b.blur(); }); B.appendChild(b); }); W.forEach(function (x, i) { var b = document.createElement('button'); b.type = 'button'; b.textContent = (i + 4) + ' ' + x[1]; b.addEventListener('click', function () { pow(i); b.blur(); }); Q.appendChild(b); }); window.__dSet = v; window.__dPow = W[w][0]; show();
  window.addEventListener('keydown', function (e) { var n = /^(?:Digit|Numpad)([1-7])$/.exec(e.code); if (n && !e.repeat && !/INPUT|SELECT|TEXTAREA/.test(e.target.tagName || '')) { e.preventDefault(); if (n[1] < 4) pick(n[1] - 1); else pow(n[1] - 4); } });
  setInterval(function () { P.classList.toggle('race', document.body.classList.contains('racing')); }, 400);
})();</script>"""
i = s.rfind('</body>'); s = s[:i] + panel + s[i:]
open(R + '/staff-drift-real.html', 'w', encoding='utf8').write(s); print('staff-drift-real.html', len(s))
