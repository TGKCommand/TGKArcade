#!/usr/bin/env python3
"""The graphics driver restarts in the middle of a race (Jon, 2027-01-01 19:17: "game crashed on go and the screen went white"; his video: the picture stands still for 2 s on "1", the window goes blank, then white for good while the run goes on). Both pages. Safe to run twice: python3 -B tools/gpu-reset/patch.py
1. Lost graphics while the page is on screen: say so, and load the page again by itself (at most twice in 3 minutes). A phone that switched apps keeps the old way.
2. From then on this device gets the light cockpit (the one before 2027-01-01) and skips the extra warm-up drawing just before GO; after a second reset, Medium graphics.
3. Settings, Cockpit detail: Full or Light, by hand."""
# 5. Chrome switches 3D off for the site after such a crash (Jon, 19:51: "gave me the browser cant run the 3d game"): the page says what to do.
# 4. The cause this device points to: in Rally one large shader (the tire pressed flat on the ground) was first made at the moment of GO. It is made behind the loading screen now, like the others.
import hashlib, re
def rp(s, a, b, p):
    if b in s: return s
    assert s.count(a) == 1, (p, s.count(a), a[:100]); return s.replace(a, b)
Q = 'assets/rally/ride.js'; r = open(Q, encoding='utf8', newline='').read()
r = rp(r, "  window.__rtu = RTU; function rideTire(on) {", "  window.__rideWarm = function (c) { if (!c || !c.holders) return; rideTire(false); c.holders.forEach(function (h) { h.traverse(function (o) { if (o.isMesh && o.name === 'rallyTire') rideRub(o.material); }); }); };       /* (tools/gpu-reset) before the race, so its shader is not made at GO */\n  window.__rtu = RTU; function rideTire(on) {", Q)
open(Q, 'w', encoding='utf8', newline='').write(r); RV = hashlib.sha256(r.encode()).hexdigest()[:8]
for p in ('index.html', 'rally.html'):
    s = open(p, encoding='utf8', newline='').read()
    s = rp(s, "TGKCk.on = !/[?&]oldcockpit\\b/.test(location.search);", "TGKCk.lite = (function () { try { return localStorage.getItem('tgk.cklite') === '1'; } catch (e) { return false; } })(); TGKCk.on = !/[?&]oldcockpit\\b/.test(location.search) && !TGKCk.lite;       /* (tools/gpu-reset) */", p)
    i = s.index('id="qMenu"'); j = s.index('</div>', i) + 6
    row = '\n    <div class="srow" id="ckRow"><span>Cockpit detail<small style="display:block;opacity:.7">Light is easier on the graphics chip. Choose it if the game freezes or the screen goes white.</small></span><select id="ckSel" aria-label="Cockpit detail"><option value="0">Full</option><option value="1">Light</option></select></div>'
    if 'id="ckRow"' not in s: s = s[:j] + row + s[j:]
    s = rp(s, "if (sim.cdTicks - sim.tick > 40) try { raceWarm(false); }", "if (sim.cdTicks - sim.tick > 40 && !GPR.had) try { raceWarm(false); }", p)
    s = rp(s, "  function raceWarm(full) {", """  /* (tools/gpu-reset) the graphics driver was restarted under the game: what this device remembers, and the way back */
  var GPR = { had: false, seen: performance.now(), busy: false }; try { GPR.had = !!localStorage.getItem('tgk.gpureset'); } catch (e) { }
  document.addEventListener('visibilitychange', function () { GPR.seen = performance.now(); });
  function gpuLost() {
    if (gpuGone || GPR.busy || document.hidden || performance.now() - GPR.seen < 4000) return false; GPR.busy = true; var L = [], n = Date.now(), again = true;
    try { L = JSON.parse(localStorage.getItem('tgk.gpureset') || '[]'); } catch (e) { } if (!Array.isArray(L)) L = []; L = L.filter(function (t) { return n - t < 6048e5; }); L.push(n); again = L.filter(function (t) { return n - t < 18e4; }).length <= 2;
    try { localStorage.setItem('tgk.gpureset', JSON.stringify(L.slice(-5))); localStorage.setItem('tgk.cklite', '1'); if (L.length > 1 && qName === 'high') store.set('tgk.quality', 'medium'); sessionStorage.setItem('tgk.gpusay', L.length > 1 ? '2' : '1'); } catch (e) { }
    try { state = 'paused'; if (aud) aud.setMuted(true); } catch (e) { } try { if (LGF.w) LGF.w.off(); } catch (e) { }
    var d = document.createElement('div'); d.id = 'gpuMsg'; d.setAttribute('role', 'alert'); d.style.cssText = 'position:fixed;inset:0;z-index:2147483000;background:#0d0f11;color:#e8eaec;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:24px;text-align:center;font:16px/1.5 system-ui,sans-serif';
    d.innerHTML = '<b style="font-size:22px">Your graphics driver restarted</b><span style="max-width:460px">' + (again ? 'The game is loading again, with the lighter cockpit. This run is not counted.' : 'It happened again. Close the other programs and tabs, restart the browser, then try Low graphics.') + '</span>'; var b = document.createElement('button'); b.type = 'button'; b.className = 'btn2'; b.textContent = 'Reload now'; b.onclick = function () { location.reload(); }; d.appendChild(b); document.body.appendChild(d);
    if (again) setTimeout(function () { location.reload(); }, 3500); return true;
  }
  setTimeout(function () { try { var v = sessionStorage.getItem('tgk.gpusay'); if (v) { sessionStorage.removeItem('tgk.gpusay'); toast('Graphics driver restarted: lighter cockpit' + (v === '2' ? ' and Medium graphics' : '') + ' set. Change it in Settings.'); } } catch (e) { } }, 4000);
  setTimeout(function () { var e = document.getElementById('ckSel'); if (!e) return; e.value = TGKCk.lite ? '1' : '0'; e.addEventListener('change', function () { try { localStorage.setItem('tgk.cklite', e.value); if (e.value === '0') localStorage.removeItem('tgk.gpureset'); } catch (x) { } if (state === 'menu') location.reload(); else toast('From the next time the game is opened'); }); }, 0);
  function raceWarm(full) {""", p)
    s = rp(s, "try { var cvs = renderer.domElement, okTex", "try { var cvs = document, mine9 = function (e) { return !!renderer && e.target === renderer.domElement; }, okTex", p)       # Rally makes its renderer later: the whole setup was skipped there
    s = rp(s, "cvs.addEventListener('webglcontextlost', function (e) { e.preventDefault(); }, false);", "cvs.addEventListener('webglcontextlost', function (e) { if (!mine9(e)) return; e.preventDefault(); try { gpuLost(); } catch (eL) { window.__gpuErr = String(eL); } }, true);", p)
    s = rp(s, "cvs.addEventListener('webglcontextrestored', function () { LEAN.again = true; setTimeout(refreshGfx, 0); setTimeout(refreshGfx, 600); }, false);", "cvs.addEventListener('webglcontextrestored', function (e) { if (!mine9(e) || GPR.busy) return; LEAN.again = true; setTimeout(refreshGfx, 0); setTimeout(refreshGfx, 600); }, true);", p)
    F = "$('fatalMsg').textContent = String(e && e.message || e);"
    if 'gpuFatal();' not in s: assert s.count(F) == 2, (p, s.count(F)); s = s.replace(F, F + ' gpuFatal();')
    s = rp(s, "  function gpuLost() {", "  function gpuFatal() { try { var L = JSON.parse(localStorage.getItem('tgk.gpureset') || '[]'), q = L[L.length - 1] || 0, f = $('fatal'); if (!/webgl|context/i.test($('fatalMsg').textContent) || !f.querySelector('b')) return; f.querySelector('b').textContent = Date.now() - q < 36e5 ? 'The browser has switched 3D off after the graphics crash.' : 'The browser would not start 3D.'; f.querySelector('span').textContent = 'Close every browser window and the game window, then open the game again. If that does not help, restart the computer.'; } catch (x) { } }\n  function gpuLost() {", p)
    if p == 'rally.html': s = re.sub(r'assets/rally/ride\.js\?v=\w+', 'assets/rally/ride.js?v=' + RV, s); s = rp(s, "    if (full) window.TGKGame.beforeStart(", "    if (full) try { if (window.__rideWarm) window.__rideWarm(carObj); } catch (eRw) { window.__rwErr = String(eRw && eRw.stack || eRw); }\n    if (full) window.TGKGame.beforeStart(", p)
    if p == 'rally.html': s = rp(s, "SHARED = /^tgk\\.(keys|", "SHARED = /^tgk\\.(cklite|gpureset|keys|", p)       # Rally keeps other names to itself
    open(p, 'w', encoding='utf8', newline='').write(s); print(p, 'ok')
