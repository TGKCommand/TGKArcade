#!/usr/bin/env python3
"""Builds staff-rally.html (STAFF ONLY) from index.html: a Rally preview with one gravel stage. The Realistic slot of the page is used for it; index.html, admin.html, the server and every live mode are untouched.
Runs are never sent to the server. What the page remembers stays in the page (only the sign-in is shared with the game). usage: build_rally.py"""
import pathlib, subprocess, datetime
here = pathlib.Path(__file__).resolve().parent; root = here.parents[1]; s = (root / 'index.html').read_text(encoding='utf-8')
def one(a, b, first=False):
    global s
    n = s.count(a); assert n == 1 or (first and n > 1), (n, a[:90]); s = s.replace(a, b, 1)
one("  function air4(F) {", (here / 'rally_core.js').read_text(encoding='utf-8') + "  function air4(F) {")
one("    o.h = 0; o.mu = 1; o.drag = 0; o.kind = 0;\n", "    o.h = 0; o.mu = 1; o.drag = 0; o.kind = 0; if (t.rally === true) return rallySurf(t, idx, latS, sAlong, o);\n")
one("this.dCfg = t.drift === true ?", "this.dCfg = t.rally === true ? DCAR_RALLY : t.drift === true ?")
one("var rear = i >= 2, I = rear ? Ir : D.wheelI, Td = rear ? Tax / 2 + (i === 2 ? -Tl : Tl) : 0,", "var rear = i >= 2, I = rear ? Ir : D.wheelI, Td = rear ? TaxR / 2 + (i === 2 ? -Tl : Tl) : TaxF / 2 + (i === 0 ? -TlF : TlF),")
one("      var Tb = s.dRev ? 0 : brk * D.brakeT", "      var TaxF = 0, TaxR = Tax, TlF = 0; if (D.awd) { var Aw = D.awd, Tcc = clutch ? 0 : clamp(Aw.c * ((w[2] + w[3]) - (w[0] + w[1])) / 2, -Aw.max, Aw.max); TaxF = Tax * Aw.f + Tcc; TaxR = Tax - TaxF; TlF = clamp(Aw.d * (w[0] - w[1]), -Aw.dm, Aw.dm); }       /* (RALLY) four driven wheels: a center coupling that opens with the handbrake */\n      var Tb = s.dRev ? 0 : brk * D.brakeT")
one("internals: { surfPlan: surfPlan, surfAt: surfAt,", "internals: { DCAR_RALLY: DCAR_RALLY, makeRally: makeRally, rallyRelief: rallyRelief, surfPlan: surfPlan, surfAt: surfAt,")
one("var scales = [1, 0.94, 0.88, 0.8, 0.7], best = null, si; if (t.wx === true &&", "var scales = [1, 0.94, 0.88, 0.8, 0.7], best = null, si; if (t.rally === true) scales = [0.94, 0.86, 0.78, 0.70, 0.60]; else if (t.wx === true &&")
one("    if (s.phase !== 'racing') { L.now = false; return L; }\n    var DM = C.DM", "    if (s.phase !== 'racing' || t.rally === true) { L.now = false; return L; }       /* (RALLY) no track limits: the ditch is the penalty */\n    var DM = C.DM", True)
one("  function glowGroundY(x, z, hint, body) {\n    var o = C.groundAt(track, x, z, hint, _gT), gy = o.gy,", "  function glowGroundY(x, z, hint, body) {\n    var o = C.groundAt(track, x, z, hint, _gT), gy = o.gy + (track.rally ? Math.max(0, C.internals.rallyRelief(track, o.s, o.lat, _gS).h) : 0),")
one("  function applyStance(car, acc, lim) { var d = STANCE[acc.stance] || 0,", "  function applyStance(car, acc, lim) { var d = Math.max(0.05, STANCE[acc.stance] || 0),")
one("    scene.background = new THREE.Color(world.pal.horizon);\n    scene.fog = new THREE.Fog(world.pal.fog, world.fogNear || 120", "    if (!lite && track.rally) try { window.__rallyLook = TGKRallyLook(THREE, world, track, C, qName); } catch (eRl) { window.__rallyErr = String(eRl && eRl.stack || eRl); }\n    scene.background = new THREE.Color(world.pal.horizon);\n    scene.fog = new THREE.Fog(world.pal.fog, world.fogNear || 120")
one("    if (live) {\n      var au = Math.abs(sim.u), gnd = sim.grounded && !sim.rolled;", "    if (live && track.rally && window.TGKRallyDust) try { TGKRallyDust(THREE, world, track, sim, view, dt, renderer, camera, qName); } catch (eRd) { window.__rallyErr = String(eRd && eRd.stack || eRd); }\n    if (live) {\n      var au = Math.abs(sim.u), gnd = sim.grounded && !sim.rolled;")
one("    if (this.y <= sf.gy + 0.04) {\n      if (!this.grounded && this.airTicks > 12) ev.land", "    if (t.rally === true && this.grounded && this.y > sf.gy && this.y <= sf.gy + 0.07) { }       /* (RALLY) over a crest the car goes light and then leaves the ground, instead of being held to the road */\n    else if (this.y <= sf.gy + 0.04) {\n      if (!this.grounded && this.airTicks > 12) ev.land", True)
one("    if (D.hsTurn) lim *=", "    if (D.hbSt) lim *= 1 + D.hbSt * clamp(hb, 0, 1);       /* (RALLY) more lock while the handbrake is pulled */\n    if (D.hsTurn) lim *=", True)
# the menu: one row, called Rally
one('<b>Realistic</b><span>GT3 handling. Checkpoints and track limits.</span>', '<b>Rally</b><span>Gravel stage. Slides, crests and pace notes.</span>')
one('aria-label="Race Realistic now"', 'aria-label="Race Rally now"')
s = s.replace("'Three games. A new course every day.'", "'Staff preview: Rally'").replace("real: ['Realistic Daily', 'Point to point. Stay on track.', 'Top 5 score points'", "real: ['Rally', 'Gravel stage. Slides, crests and pace notes.', 'Staff preview'").replace("real: 'Realistic'", "real: 'Rally'").replace("['real', 'Realistic']", "['real', 'Rally']")
s = s.replace('html body #demoPick{gap:6px!important', 'html body #demoPick .enter.real{--c:#e04434!important}html body #demoPick{gap:6px!important', 1)
commit = subprocess.check_output(['git', 'rev-parse', '--short', 'HEAD'], cwd=root, text=True).strip(); stamp = datetime.datetime.utcnow().strftime('%Y-%m-%d %H:%M UTC')
HEAD = """<head><meta name="robots" content="noindex,nofollow"><script>/* STAFF RALLY PREVIEW */ (function () {
  window.__mood = 'day'; window.__reviewDay = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Chicago', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
  /* what this page saves stays in this page (best times, dirt, settings): only the sign-in is written through */
  try { var P = Storage.prototype, G = P.getItem, W = P.setItem, R = P.removeItem, M = {}, ls = window.localStorage, own = function (k) { return Object.prototype.hasOwnProperty.call(M, k); };
    P.getItem = function (k) { k = String(k); return this === ls && own(k) ? M[k] : this === ls && /(runs|best|pb|ghost)/i.test(k) ? null : G.call(this, k); };
    P.setItem = function (k, v) { if (this !== ls || k === 'tgk.session') return W.call(this, k, v); M[String(k)] = String(v); };
    P.removeItem = function (k) { if (this !== ls || k === 'tgk.session') return R.call(this, k); M[String(k)] = null; }; } catch (e) { }
})();</script>"""
shim = (root / 'tools/drift-review/shim.html').read_text(encoding='utf-8')
one('<head>', HEAD + shim)
MODE = """<script>/* the stage: always the same course, built by the game's own generator and then turned to gravel */
(function () { var c0 = TGKModes.course; TGKModes.course = function (C, mode, date, salt, attempt) { if (mode !== 'real' || !C.internals || !C.internals.makeRally) return c0.apply(this, arguments); var t = c0(C, 'real', '2027-01-29', 'env1ab', 0); if (!t) return t; C.internals.makeRally(t); t.wx = false; t.name = 'Pine Ridge Rally'; t.courseId = TGKModes.courseId ? TGKModes.courseId(mode, date, salt, t.attempt) : mode + ':' + date + ':' + salt + ':' + t.attempt; return t; }; })();
</script><script>""" + (here / 'rally_look.js').read_text(encoding='utf-8') + (here / 'rally_dust.js').read_text(encoding='utf-8') + "</script>"
k = s.index('/*TGKMODES-END*/'); k = s.index('</script>', k) + 9; s = s[:k] + MODE + s[k:]
i = s.rindex('</body>'); s = s[:i] + (here / 'rally_ui.html').read_text(encoding='utf-8').replace('%BUILD%', commit + ' ' + stamp) + s[i:]
(root / 'staff-rally.html').write_text(s, encoding='utf-8'); print('staff-rally.html', len(s), commit)
