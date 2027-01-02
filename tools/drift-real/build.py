#!/usr/bin/env python3
"""build.py: staff-drift-real.html from index.html. STAFF ONLY: today's Drift car against two calmer ones, switched while driving (keys 1 to 3), and four amounts of power (keys 4 to 7), plus a suspension panel (key 8). Starts on car 3 with 835 hp (Jon, 21:08). The first round (quicker to rotate, izK 2.6 to 1.9) was "way too twitchy" (Jon, 2027-01-01 20:46). Nothing is sent or saved; index.html and the server are untouched.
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
  /* the suspension panel: window.__dSus = [front spring, rear spring (N/m), front damper, rear damper, front bar, rear bar (N s/m, N/m), front camber, rear camber (degrees)], on cars 2 and 3 only */
  var DSUS = { b: null, x: null, d: null };
  function dsTune(D) { var x = typeof window !== 'undefined' && window.__dSus; if (!x) return D; if (DSUS.b !== D || DSUS.x !== x) { DSUS.b = D; DSUS.x = x; DSUS.d = Object.freeze(Object.assign({}, D, { kF: x[0], kR: x[1], cF: x[2], cR: x[3], arbF: x[4], arbR: x[5], tyre: Object.assign({}, D.tyre, { camF: x[6], camR: x[7] }) })); } return DSUS.d; }
  function driftInit(s, u) {""")
rp("var D = s.dCfg || DCAR, L = D.a1 + D.a2, hT", "var D = s.dCfg === DCAR_DRIFT9 && DSETS[dsNow()] && dsTune(DSETS[dsNow()]) || s.dCfg || DCAR, L = D.a1 + D.a2, hT")
rp("clamp(beta0 * D.selfAlign, -D.steerLock, D.steerLock) : 0;", "clamp(D.cast ? DM.atan2(v + r * D.a1, Math.max(au0, 3)) * D.cast : beta0 * D.selfAlign, -D.steerLock, D.steerLock) : 0;")
rp("if (t5.drift === true && raceDate.slice(0, 10) >= '2027-01-02') t5.hold22 = true;", "if (t5.drift === true) t5.hold22 = true;")       # the car as it is from tomorrow on
rp("(t.hold22 === true || this.hQ === true ? 0.9 : 0.85)", "(typeof window !== 'undefined' && window.__dPow > 0 ? window.__dPow : 0.9)")       # power, as a share of what the Drift car had before 2027-01-01
# the wheel in the hands: with my pick its pull follows how hard the front tires are really working
k = "       /* (POWER 85) a slide in Drift: the wheel pulls into the countersteer a little less hard */\n"
rp(k, k + "      if (driftMode && window.__dSet > 0 && sim.dUse) f.sat *= 0.5 + 0.5 * C.clamp((sim.dUse[0] + sim.dUse[1]) / 2, 0, 1);\n")
# the DRAWN body (looks only; nothing of this is read by the driving): in a slide without the brake the nose no longer dips when he steers the other way or gets on the gas, the body leans less, and its springs follow the suspension panel
rp("    var K = driftMode ? RIDEK.drift : track.ax", "    var K = driftMode ? dsRide(RIDEK.drift) : track.ax")
rp("  function rideStep(dt, ok, put, own) {", """  function dsRide(K) { var x = window.__dSet > 0 && window.__dSus; if (!x) return K; if (dsRide.x === x) return dsRide.k; dsRide.x = x; var q = function (a, b) { return Math.max(0.4, Math.min(1.8, a / b)); };
    return dsRide.k = Object.assign({}, K, { nose: true, k: [K.k[0] * q(x[0], 153842), K.k[1] * q(x[1], 101228)], c: [K.c[0] * q(x[2], 11040), K.c[1] * q(x[3], 5100)], arb: [K.arb[0] * 2.4 * q(x[4], 12000), K.arb[1] * 1.8 * q(x[5], 5100)] }); }
  function dsNose(ax) { var sl = C.smoothstep(0.12, 0.35, Math.abs(sim.dBeta || 0)); return sim.dBrk > 0.05 ? ax : Math.max(ax < 0 ? ax * (1 - 0.85 * sl) : ax, 3 * (sim.dThr || 0) * sl); }
  function rideStep(dt, ok, put, own) {""")
rp("E.ax += (C.clamp(sim.ax || 0, -16, 14) * K.ax - E.ax) * kA;", "E.ax += (C.clamp(K.nose ? dsNose(sim.ax || 0) : sim.ax || 0, -16, 14) * K.ax - E.ax) * kA;")
hd = open(R + '/staff-smooth.html', encoding='utf8').read(); hd = hd[hd.index('<meta name="robots"'):hd.index('</script>') + 9]
for a, b in (('STAFF TEST: smooth racing. Nothing is saved', 'STAFF: Drift car test. Nothing is saved'), ("if (ss) m = ss;", "if (ss) m = ss; m['tgk.ghost'] = '0';")):
    if hd.count(a) != 1: sys.exit('STOP: staff head')
    hd = hd.replace(a, b)
ks = set(re.findall(r"tgk\.staff\w+", hd)); assert len(ks) == 1, ks; hd = hd.replace(ks.pop(), 'tgk.staffDriftReal')
hd = "<script>if (!/[?&]game=drift/.test(location.search)) location.replace(location.pathname + '?game=drift');</script>" + hd
rp('<head><script id="tgkBars">', '<head>' + hd + '<script id="tgkBars">')
panel = r"""<style>#dsP{position:fixed;left:50%;transform:translateX(-50%);top:calc(env(safe-area-inset-top,0px) + 4px);z-index:99980;background:rgba(12,15,18,.86);border:1px solid rgba(255,255,255,.22);border-radius:10px;padding:5px 6px;color:#fff;font:600 12px/1.25 system-ui,sans-serif;text-align:center;width:max-content;max-width:min(96vw,430px)}#dsP div{display:flex;gap:4px;justify-content:center}#dsP button{all:unset;box-sizing:border-box;cursor:pointer;min-height:34px;padding:0 9px;display:flex;align-items:center;border-radius:7px;background:rgba(255,255,255,.1);white-space:nowrap}#dsP button.on{background:#0f8f84}#dsP button:focus-visible{outline:2px solid #fff}#dsP p{margin:4px 2px 0;font-weight:500;color:#cdd5db}#dsP.mini p{display:none}@media(max-width:480px),(max-height:480px){#dsP{font-size:11px}#dsP button{padding:0 7px;min-height:30px}#dsP.race p{display:none}}#dsX{position:fixed;left:calc(env(safe-area-inset-left,0px) + 8px);top:96px;z-index:99980;width:246px;max-height:calc(100vh - 190px);overflow:auto;background:rgba(12,15,18,.9);border:1px solid rgba(255,255,255,.22);border-radius:10px;padding:8px;color:#fff;font:600 12px/1.25 system-ui,sans-serif}#dsX[hidden]{display:none}#dsX div{display:grid;grid-template-columns:1fr 30px 54px 30px;gap:4px;align-items:center;margin-bottom:4px}#dsX button{all:unset;box-sizing:border-box;cursor:pointer;min-height:30px;text-align:center;border-radius:7px;background:rgba(255,255,255,.12)}#dsX button:focus-visible{outline:2px solid #fff}#dsX output{text-align:center;font-variant-numeric:tabular-nums}#dsX output.ch{color:#5fe0d3}#dsX .r{width:100%}#dsX p{margin:6px 0 0;font-weight:500;color:#cdd5db}</style>
<div id="dsP" role="group" aria-label="Drift car"><div></div><div style="margin-top:4px"></div><p></p></div><div id="dsX" role="group" aria-label="Suspension" hidden></div><script>(function () {
  var S = [['Today', 'The live car.'], ['Calm', 'Softer springs. Swings a touch slower than today.'], ['Extra calm', 'Your setup. Slower to swing, slower steering.']];
  var P = document.getElementById('dsP'), B = P.firstChild, Q = P.children[1], T = P.lastChild, W = [[0.9, '685 hp (live)'], [1, '760'], [1.1, '835'], [1.317, '1000 hp']], w = 2, K = 'tgk.dset4', v = 2; try { var q = sessionStorage.getItem(K); if (q !== null && q >= 0 && q < 3) v = +q; q = sessionStorage.getItem(K + 'p'); if (q !== null && q >= 0 && q < 4) w = +q; } catch (e) { }
  function show() { [].forEach.call(B.children, function (b, i) { b.className = i === v ? 'on' : ''; b.setAttribute('aria-pressed', i === v); }); [].forEach.call(Q.children, function (b, i) { b.className = i === w ? 'on' : ''; b.setAttribute('aria-pressed', i === w); }); T.textContent = S[v][1]; }
  /* suspension: [name, start, step, lowest, highest, what the number shows] */
  var X = document.getElementById('dsX'), kg = function (n) { return (n / 9807).toFixed(1) + ' kg'; }, pc = function (b) { return function (n) { return Math.round(n / b * 100) + '%'; }; }, dg = function (n) { return n.toFixed(1) + '\u00b0'; };
  var U = [['Front springs', 153842, 9807, 46000, 213000, kg], ['Rear springs', 101228, 9807, 32000, 161000, kg], ['Front dampers', 11040, 690, 3450, 15180, pc(6900)], ['Rear dampers', 5100, 510, 2550, 11220, pc(5100)], ['Front sway bar', 12000, 2000, 0, 24000, pc(8000)], ['Rear sway bar', 5100, 1700, 0, 15300, pc(1700)], ['Front camber', -2.5, 0.5, -7, 0, dg], ['Rear camber', -1.5, 0.5, -4, 1, dg]], c = [0, 0, 0, 0, 0, 0, 0, 0], O = [];
  try { var qs = JSON.parse(sessionStorage.getItem(K + 's') || 'null'); if (qs && qs.length === 8) c = qs.map(function (n) { return n | 0; }); } catch (e) { }
  function val(i) { return U[i][1] + c[i] * U[i][2]; }
  function sus() { window.__dSus = U.map(function (x, i) { return val(i); }); U.forEach(function (x, i) { O[i].textContent = x[5](val(i)); O[i].className = c[i] ? 'ch' : ''; }); try { sessionStorage.setItem(K + 's', JSON.stringify(c)); } catch (e) { } }
  U.forEach(function (x, i) { var d = document.createElement('div'), l = document.createElement('span'), o = document.createElement('output'); l.textContent = x[0]; O[i] = o; d.appendChild(l); [-1, 1].forEach(function (g) { var b = document.createElement('button'); b.type = 'button'; b.textContent = g < 0 ? '\u2212' : '+'; b.setAttribute('aria-label', x[0] + (g < 0 ? ' down' : ' up')); b.addEventListener('click', function () { var n = val(i) + g * x[2]; if (n >= x[3] - 1e-6 && n <= x[4] + 1e-6) { c[i] += g; sus(); } b.blur(); }); d.appendChild(b); if (g < 0) d.appendChild(o); }); X.appendChild(d); });
  (function () { var b = document.createElement('button'), t = document.createElement('p'); b.type = 'button'; b.className = 'r'; b.textContent = 'Back to your setup'; b.addEventListener('click', function () { c = [0, 0, 0, 0, 0, 0, 0, 0]; sus(); b.blur(); }); t.textContent = 'Works right away, even while driving. Car 1 Today ignores it.'; X.appendChild(b); X.appendChild(t); })(); sus();
  function open8() { X.hidden = !X.hidden; X.style.top = innerWidth < 760 ? P.getBoundingClientRect().bottom + 6 + 'px' : ''; G.className = X.hidden ? '' : 'on'; G.setAttribute('aria-expanded', !X.hidden); }
  function again() { if (document.body.classList.contains('racing')) { var r = document.getElementById('pRestartTop'); if (r) r.click(); } }
  function pow(i) { if (i === w) return; w = i; window.__dPow = W[i][0]; try { sessionStorage.setItem(K + 'p', i); } catch (e) { } show(); again(); }
  function pick(i) { if (i === v) return; v = window.__dSet = i; try { sessionStorage.setItem(K, i); } catch (e) { } show(); again(); }
  S.forEach(function (x, i) { var b = document.createElement('button'); b.type = 'button'; b.textContent = (i + 1) + ' ' + x[0]; b.addEventListener('click', function () { pick(i); b.blur(); }); B.appendChild(b); }); W.forEach(function (x, i) { var b = document.createElement('button'); b.type = 'button'; b.textContent = (i + 4) + ' ' + x[1]; b.addEventListener('click', function () { pow(i); b.blur(); }); Q.appendChild(b); }); window.__dSet = v; window.__dPow = W[w][0]; var G = document.createElement('button'); G.type = 'button'; G.textContent = '8 Suspension'; G.addEventListener('click', function () { open8(); G.blur(); }); G.setAttribute('aria-expanded', 'false'); P.insertBefore(document.createElement('div'), T).appendChild(G); P.children[2].style.marginTop = '4px'; show();
  window.addEventListener('keydown', function (e) { var n = /^(?:Digit|Numpad)([1-8])$/.exec(e.code); if (n && !e.repeat && !/INPUT|SELECT|TEXTAREA/.test(e.target.tagName || '')) { e.preventDefault(); if (n[1] === '8') open8(); else if (n[1] < 4) pick(n[1] - 1); else pow(n[1] - 4); } });
  setInterval(function () { P.classList.toggle('race', document.body.classList.contains('racing')); }, 400);
})();</script>"""
i = s.rfind('</body>'); s = s[:i] + panel + s[i:]
open(R + '/staff-drift-real.html', 'w', encoding='utf8').write(s); print('staff-drift-real.html', len(s))
