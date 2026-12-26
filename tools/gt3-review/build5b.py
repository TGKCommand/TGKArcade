#!/usr/bin/env python3
"""Builds staff-gt3test.html (STAFF ONLY): one page to drive ROUND 4, ROUND 5 and ROUND 5B back to back on the same course, with buttons and a slide readout. staff-gt3b5.html and every earlier page stay as they are.
ROUND 5B is round 5 with one number changed: csB0 0.05 -> 0.09, so countersteer unwinding starts at 5.2 degrees of slide (was 2.9) and a quick change of direction no longer sets it off.
The 160 / 200 / 240 buttons put the car at that speed, pointing the way it is going (real courses top out near 200). They set the car's speed once; the physics is the same.
?car=4 | 5 | 5b (default 5). usage: build5b.py <day>"""
import pathlib, subprocess, sys
root = pathlib.Path(__file__).resolve().parents[2]; PIN = sys.argv[1]; P5 = root / 'staff-gt3b5.html'; keep = P5.read_bytes()
try: subprocess.run([sys.executable, str(root / 'tools/gt3-review/build5.py'), PIN], check=True); s = P5.read_text(encoding='utf-8')
finally: P5.write_bytes(keep)
def one(a, b):
    global s
    assert s.count(a) == 1, a; s = s.replace(a, b)
one("/[?&]phase=[1234]/.test(location.search) ? '9999-12-31' : '%s' }, DCAR_GT3B5" % PIN, "/[?&]car=4(&|$)/.test(location.search) ? '9999-12-31' : '%s' }, DCAR_GT3B5" % PIN)
one("csK: 0.3, csB0: 0.05,", "csK: 0.3, csB0: typeof location !== 'undefined' && /[?&]car=5b/.test(location.search) ? 0.09 : 0.05,")
one('<div id="gb1" style="position:fixed;', '<div id="gb1" style="display:none;position:fixed;')
UI = """<style>#g5p{position:fixed;left:50%;transform:translateX(-50%);top:calc(64px + env(safe-area-inset-top,0px));z-index:72;font:700 12px/1 system-ui,sans-serif;color:#fff;display:flex;gap:4px}#g5p a{color:#fff;text-decoration:none;background:rgba(0,0,0,.72);padding:12px 11px;border-radius:7px;white-space:nowrap}
#g5b{position:fixed;left:8px;top:42%;z-index:71;pointer-events:none;color:#fff;border-radius:7px;padding:6px 8px;font:800 13px/1.35 system-ui,sans-serif;text-align:left}#g5v{position:fixed;left:50%;transform:translateX(-50%);top:calc(128px + env(safe-area-inset-top,0px));z-index:72;display:none;gap:6px}#g5v button{font:800 14px/1 system-ui,sans-serif;color:#fff;background:rgba(0,0,0,.6);border:1px solid rgba(255,255,255,.6);border-radius:7px;padding:11px 13px;touch-action:manipulation}#g5b small{display:block;font:600 11px/1.35 system-ui,sans-serif}</style>
<div id="g5p"></div><div id="g5b"></div><div id="g5v"></div><script>(function () {
  var q = location.search, m = /[?&]car=(4|5b|5)/.exec(q), car = m ? m[1] : '5', C = { '4': ['ROUND 4', '#8a5a14'], '5': ['ROUND 5', '#1f4f9a'], '5b': ['ROUND 5B', '#1f7a45'] }, P = document.getElementById('g5p'), B = document.getElementById('g5b');
  Object.keys(C).forEach(function (k) { var a = document.createElement('a'); a.href = location.pathname + '?car=' + k; a.textContent = C[k][0]; if (k === car) { a.style.background = C[k][1]; a.style.outline = '2px solid #fff'; } P.appendChild(a); });
  var pk = 0, at = 0, v = function (x) { return typeof x === 'function' ? x() : x; }, V = document.getElementById('g5v'); [160, 200, 240].forEach(function (k) { var b = document.createElement('button'); b.type = 'button'; b.textContent = k; ['pointerdown', 'touchstart', 'mousedown'].forEach(function (e) { b.addEventListener(e, function (x) { x.stopPropagation(); }); });
    b.addEventListener('click', function (x) { x.stopPropagation(); b.blur(); try { var s = v(__tgk.simRef) || v(__tgk.sim); if (!s || s.phase !== 'racing' || !s.dw) return; s.u = k / 3.6; s.v = 0; s.r = 0; s.dBeta = 0; s.dGear = k < 170 ? 4 : k < 210 ? 5 : 6; s.dShift = 0; for (var i = 0; i < 4; i++) s.dw[i] = s.u / 0.33; pk = 0; } catch (e) { } }); V.appendChild(b); });
  B.style.background = C[car][1];
  function tick() { var st = 'menu', s = null; try { st = v(__tgk.state); s = v(__tgk.simRef) || v(__tgk.sim); } catch (e) { }
    var drive = st !== 'menu'; P.style.display = drive ? 'none' : 'flex'; B.style.display = drive ? 'block' : 'none'; V.style.display = st === 'racing' ? 'flex' : 'none'; if (!drive || !s) return;       /* reads the car, changes nothing */
    var kmh = Math.hypot(s.u || 0, s.v || 0) * 3.6, sl = kmh > 25 ? Math.abs(s.dBeta || 0) * 57.3 : 0, now = Date.now(); if (sl > pk || now - at > 6000) { pk = sl; at = now; }
    B.innerHTML = C[car][0] + '<small>' + Math.round(kmh) + ' km/h (' + Math.round(kmh * 0.6214) + ' mph)<br>slide ' + Math.round(sl) + '&deg;<br>worst ' + Math.round(pk) + '&deg;</small>'; }
  setInterval(tick, 120); tick(); })();</script>"""
i = s.rindex('</body>'); s = s[:i] + UI + s[i:]
(root / 'staff-gt3test.html').write_text(s, encoding='utf-8'); print('staff-gt3test.html', len(s))
