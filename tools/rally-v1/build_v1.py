#!/usr/bin/env python3
"""Builds staff-rally-v1.html (STAFF ONLY): Rally Physics V1, developed apart from Rally preview 5.1. Runs are never sent to the server. usage: build_v1.py
The page is made from the SAME copy of the game that preview 5.1 was made from (commit BASE), so the two differ only in what V1 changes. index.html in the folder is never read or written.
Before writing anything it checks that preview 5.1 is exactly as deployed, and it can write one file only."""
import pathlib, subprocess, datetime, sys
here = pathlib.Path(__file__).resolve().parent; root = here.parents[1]
BASE = '406a65c99a8714eb3790ae9791477089da8d4a0d'; OUT = 'staff-rally-v1.html'
FROZEN = ['staff-rally.html', 'tools/rally-review']       # preview 5.1: the page and the files it was built from
MINE = (OUT, 'tools/rally-v1/')       # all that this branch may change
def git(*a): return subprocess.check_output(('git',) + a, cwd=root, text=True, encoding='utf-8')
if git('status', '--porcelain', '--', *FROZEN).strip() or git('diff', '--name-only', BASE, 'HEAD', '--', *FROZEN).strip(): sys.exit('STOP: preview 5.1 is not as deployed')
bad = [f for f in git('diff', '--name-only', 'origin/main...HEAD').split() + [l[3:] for l in git('status', '--porcelain').splitlines()] if not f.startswith(MINE)]
if bad: sys.exit('STOP: V1 may only change ' + ' and '.join(MINE) + ', found: ' + ', '.join(bad))
s = git('show', BASE + ':index.html')
def one(a, b, first=False):
    global s
    n = s.count(a); assert n == 1 or (first and n > 1), (n, a[:90]); s = s.replace(a, b, 1)
one("  function air4(F) {", (here / 'rally_core.js').read_text(encoding='utf-8') + "  function air4(F) {")
one("    o.h = 0; o.mu = 1; o.drag = 0; o.kind = 0;\n", "    o.h = 0; o.mu = 1; o.drag = 0; o.kind = 0; if (t.rally === true) return rallySurf(t, idx, latS, sAlong, o);\n")
one("this.dCfg = t.drift === true ?", "this.dCfg = t.rally === true ? DCAR_RALLY : t.drift === true ?")
one("var rear = i >= 2, I = rear ? Ir : D.wheelI, Td = rear ? Tax / 2 + (i === 2 ? -Tl : Tl) : 0,", "var rear = i >= 2, I = rear ? Ir : D.wheelI, Td = rear ? TaxR / 2 + (i === 2 ? -Tl : Tl) : TaxF / 2 + (i === 0 ? -TlF : TlF),")
one("      var Tb = s.dRev ? 0 : brk * D.brakeT", "      var TaxF = 0, TaxR = Tax, TlF = 0; if (D.awd) { var Aw = D.awd, Tcc = clutch ? 0 : clamp(Aw.c * ((w[2] + w[3]) - (w[0] + w[1])) / 2, -Aw.max, Aw.max); TaxF = Tax * Aw.f + Tcc; TaxR = Tax - TaxF; TlF = clamp(Aw.d * (w[0] - w[1]), -Aw.dm, Aw.dm); }       /* (RALLY) four driven wheels: a center coupling that opens with the handbrake */\n      var Tb = s.dRev ? 0 : brk * D.brakeT")
one("internals: { surfPlan: surfPlan, surfAt: surfAt,", "internals: { DCAR_RALLY: DCAR_RALLY, rallyTire: rallyTire, makeRally: makeRally, rallyRelief: rallyRelief, surfPlan: surfPlan, surfAt: surfAt,")
one("var scales = [1, 0.94, 0.88, 0.8, 0.7], best = null, si; if (t.wx === true &&", "var scales = [1, 0.94, 0.88, 0.8, 0.7], best = null, si; if (t.rally === true) return rallyPar(t); if (t.wx === true &&")
one("    if (s.phase !== 'racing') { L.now = false; return L; }\n    var DM = C.DM", "    if (s.phase !== 'racing' || t.rally === true) { L.now = false; return L; }       /* (RALLY) no track limits: the ditch is the penalty */\n    var DM = C.DM", True)
one("  function glowGroundY(x, z, hint, body) {\n    var o = C.groundAt(track, x, z, hint, _gT), gy = o.gy,", "  function glowGroundY(x, z, hint, body) {\n    var o = C.groundAt(track, x, z, hint, _gT), gy = o.gy + (track.rally ? Math.max(0, C.internals.rallyRelief(track, o.s, o.lat, _gS).h) : 0),")
one("  function applyStance(car, acc, lim) { var d = STANCE[acc.stance] || 0,", "  function applyStance(car, acc, lim) { var d = Math.max(0.05, STANCE[acc.stance] || 0),")
one("    scene.background = new THREE.Color(world.pal.horizon);\n    scene.fog = new THREE.Fog(world.pal.fog, world.fogNear || 120", "    if (!lite && track.rally) try { window.__rallyLook = TGKRallyLook(THREE, world, track, C, qName); } catch (eRl) { window.__rallyErr = String(eRl && eRl.stack || eRl); }\n    scene.background = new THREE.Color(world.pal.horizon);\n    scene.fog = new THREE.Fog(world.pal.fog, world.fogNear || 120")
one("    if (live) {\n      var au = Math.abs(sim.u), gnd = sim.grounded && !sim.rolled;", "    if (live && track.rally && window.TGKRallyDust) try { TGKRallyDust(THREE, world, track, sim, view, dt, renderer, camera, qName); } catch (eRd) { window.__rallyErr = String(eRd && eRd.stack || eRd); }\n    if (live) {\n      var au = Math.abs(sim.u), gnd = sim.grounded && !sim.rolled;")
one("    if (this.y <= sf.gy + 0.04) {\n      if (!this.grounded && this.airTicks > 12) ev.land", "    if (t.rally === true && this.grounded && this.y > sf.gy && this.y <= sf.gy + 0.07) { }       /* (RALLY) over a crest the car goes light and then leaves the ground, instead of being held to the road */\n    else if (this.y <= sf.gy + 0.04) {\n      if (!this.grounded && this.airTicks > 12) ev.land", True)
one("    if (D.hsTurn) lim *=", "    if (D.hbSt) lim *= 1 + D.hbSt * clamp(hb, 0, 1);       /* (RALLY) more lock while the handbrake is pulled */\n    if (D.hsTurn) lim *=", True)
# RALLY 3: every line below is behind D.rly / t.rally, which only this page ever sets
one("    var D = s.dCfg || DCAR, L = D.a1 + D.a2, hT = D.track / 2, n = 4,", "    var D = s.dCfg || DCAR; if (D.rly) { rallyDrive(s, D, thr, brk, hb, dt); thr = s.dThF; hb = s.dHbF; } var L = D.a1 + D.a2, hT = D.track / 2, n = 4,")
one("clutch = hb > 0.1 || ckIn;", "clutch = (hb > 0.1 && !D.rly) || ckIn;")
one("    var Ir = (clutch || s.dEr > 0) ? D.wheelI : D.wheelI + D.engineI * G * G / 2,", "    var IrF = D.rly ? D.wheelI + D.engineI * G * G / 4 * (1 - 0.5 * s.dCc) : D.wheelI, Ir = (clutch || s.dEr > 0) ? D.wheelI : D.rly ? D.wheelI + D.engineI * G * G / 4 * s.dCc : D.wheelI + D.engineI * G * G / 2,")
one("I = rear ? Ir : D.wheelI,", "I = rear ? Ir : IrF,")
one("F = rho > 1e-9 ? mu * fz * DM.sin(", "F = D.rly ? mu * fz * rallyTire(rho, s.dLs ? s.dLs[i] : 0.4) : rho > 1e-9 ? mu * fz * DM.sin(")
one("var rpm = Math.max(D.rpmIdle, Math.abs((w[2] + w[3]) / 2 * G) * 9.549297), Te = 0,", "var wAv = D.rly ? ((w[0] + w[1]) * (2 - s.dCc) + (w[2] + w[3]) * s.dCc) / 4 : (w[2] + w[3]) / 2, rpm = Math.max(D.rpmIdle, Math.abs(wAv * G) * 9.549297), Te = 0,")
one("clamp((D.rpmLimit + 250 - rpm) / 250, 0, 1); if (D.tc5)", "clamp((D.rpmLimit + 250 - rpm) / 250, 0, 1); if (D.rly) { Te *= 0.45 + 0.55 * s.dBst; var srR = (Math.abs(wAv) * D.wheelR - sp) / Math.max(sp, 7), asR = Math.max(Math.abs(steer), Math.abs(beta0) / 0.3); Te *= clamp(1 - (srR - (0.18 + 0.22 * (asR < 1 ? asR : 1) + D.spin * smoothstep(D.s0 - 0.05, D.s1, Math.abs(beta0)) * Math.min(1.2, Math.abs(DM.sin(beta0) / Math.max(0.5, DM.cos(beta0)))))) / 0.26, 0.32, 1); } else if (D.tc5)")
one("} if (tcs > 0) { var srA", "} if (tcs > 0 && !D.rly) { var srA")
one("var Aw = D.awd, Tcc = clutch ? 0 : clamp(Aw.c * ((w[2] + w[3]) - (w[0] + w[1])) / 2, -Aw.max, Aw.max); TaxF = Tax * Aw.f + Tcc;", "var Aw = D.awd, cc = D.rly ? s.dCc : 1, Tcc = clutch ? 0 : clamp(Aw.c * cc * ((w[2] + w[3]) - (w[0] + w[1])) / 2, -Aw.max * cc, Aw.max * cc), fA = Tax < 0 && Aw.fb !== undefined ? Aw.fb : Aw.f; if (D.rly && Tax < 0) { Tax = Math.max(Tax, -D.ebMax * (1 - 0.35 * smoothstep(24, 42, sp))) * (0.25 + 0.75 * s.dEb) * (1 - 0.45 * smoothstep(0.35, 1.3, s.dOv)) * (1 - 0.6 * clamp(brk, 0, 1)) * (1 - 0.65 * smoothstep(0.32, 0.65, Math.abs(beta0))); TaxR = Tax; } else if (D.rly) fA += Aw.fs * smoothstep(0.65, 1.0, Math.abs(beta0)) - Aw.fr * smoothstep(D.s0, D.s1, Math.abs(beta0)) * smoothstep(0.05, 0.60, thr); if (D.rly && hb > 0.05) fA += (0.85 - fA) * (1 - cc); TaxF = Tax * fA + Tcc;")
one("var zdd = (dF[0] + dF[1] + dF[2] + dF[3] - dnf) / D.mass,", "var zdd = (dF[0] + dF[1] + dF[2] + dF[3] - dnf) / D.mass - (D.rly ? s.dAv : 0),")
one("s.sZ = clamp(s.sZ + s.sZv * h, -0.12, 0.12);", "s.sZ = clamp(s.sZ + s.sZv * h, D.rly ? -0.11 : -0.12, D.rly ? 0.22 : 0.12);       /* (RALLY 4) the gravel lies about 8 cm above the road plane the springs measure from: the travel window sits round that, or the body rests on its upper limit */")
one("this.sKind[wi2] = sf2.kind; this.dDrW[wi2] = sf2.drag;", "this.sKind[wi2] = sf2.kind; this.dDrW[wi2] = sf2.drag; if (t.rally === true) { if (!this.dLs) this.dLs = [0.4, 0.4, 0.4, 0.4]; this.dLs[wi2] = sf2.kind === 11 ? sf2.loose : 0.8; }")
one("    if (t.rally === true && this.grounded && this.y > sf.gy", "    if (t.rally === true) rallyGround(this, sf, gv, dt);\n    if (t.rally === true && this.grounded && this.y > sf.gy", True)
one("s.sZv = clamp(-Math.min(1.6, Math.max(0, vn) * 0.32), -3, 3);", "s.sZv = clamp(-Math.min(1.6, Math.max(0, vn) * 0.32), -3, 3); if (s.track.rally === true) { s.sZ = clamp(off + 0.08, -0.05, 0.18); s.sZv = -Math.min(2.6, Math.max(0, vn) * 0.75); s.dAv = 0; s.rGv = undefined; s.rHit = vn; s.rLt = 0.7; }", True)
one("Math.min(1, den * h / D.relax), sa = saf;", "Math.min(1, den * h / D.relax), sa = D.toe ? saf - D.toe * s.sD[i] * (i % 2 ? -1 : 1) * (front ? 1 : -0.5) : saf;")
one("    var lat = sf.lat;\n    this.u = u;", "    if (t.rally === true && this.grounded && !this.rb && this.y <= sf.gy) this.vy = Math.min(this.vy, this.rGs + 0.25 - (this.rLt > 0 ? 1.3 * this.rLt : 0));       /* (RALLY 4) the springs take short rises and what is left of a landing, so the car does not skip off the ground again */\n    var lat = sf.lat;\n    this.u = u;", True)
one("? 7.0 : 4.6) : ((t.drift === true || t.gt3 === true) ? 10.0 : 8.0);", "? 7.0 : 4.6) : ((t.drift === true || t.gt3 === true) ? 10.0 : 8.0); if (t.rally === true) rate = tgt !== 0 && Math.sign(tgt) === Math.sign(this.steer || tgt) ? DCAR_RALLY.hand[0] : DCAR_RALLY.hand[1];       /* (RALLY 5) quicker hands, the same lock */", True)
one("clamp(beta0 * D.selfAlign", "clamp(beta0 * (D.rly ? D.selfAlign + (D.saDeep - D.selfAlign) * smoothstep(D.s0, D.s1, Math.abs(beta0)) : D.selfAlign)")
one("dr = MZ / (D.mass * D.izK), low = clamp(1 - sp / 3, 0, 1);", "dr = MZ / (D.mass * D.izK), low = clamp(1 - sp / 3, 0, 1); if (D.rly) dr -= D.dig * r * smoothstep(D.d0, D.d1, Math.abs(beta0)) * Math.min(1.3, (Fz[0] + Fz[1] + Fz[2] + Fz[3]) / W) * Math.min(1, Math.pow(24 / Math.max(sp, 1), 2));       /* (RALLY 5b) four tires sliding sideways in loose stones each push a heap round with them: that resists the car turning about its own middle, in and out of the slide alike. It never points the car anywhere */")
# the menu: one row, called Rally
one('<b>Realistic</b><span>GT3 handling. Checkpoints and track limits.</span>', '<b>Rally</b><span>Gravel stage. Slides, crests and pace notes.</span>')
one('aria-label="Race Realistic now"', 'aria-label="Race Rally now"')
s = s.replace("'Three games. A new course every day.'", "'Staff preview: Rally V1'").replace("real: ['Realistic Daily', 'Point to point. Stay on track.', 'Top 5 score points'", "real: ['Rally', 'Gravel stage. Slides, crests and pace notes.', 'Staff preview'").replace("real: 'Realistic'", "real: 'Rally'").replace("['real', 'Realistic']", "['real', 'Rally']")
s = s.replace('html body #demoPick{gap:6px!important', 'html body #demoPick .enter.real{--c:#e04434!important}html body #demoPick{gap:6px!important', 1)
commit = subprocess.check_output(['git', 'rev-parse', '--short', 'HEAD'], cwd=root, text=True).strip(); stamp = datetime.datetime.utcnow().strftime('%Y-%m-%d %H:%M UTC')
HEAD = """<head><meta name="robots" content="noindex,nofollow"><script>/* STAFF RALLY V1 */ (function () {
  window.__mood = 'day'; window.__reviewDay = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Chicago', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
  /* what this page saves stays in this page (best times, dirt, settings): only the sign-in is written through */
  try { var P = Storage.prototype, G = P.getItem, W = P.setItem, R = P.removeItem, M = {}, ls = window.localStorage, own = function (k) { return Object.prototype.hasOwnProperty.call(M, k); };
    P.getItem = function (k) { k = String(k); return this === ls && own(k) ? M[k] : this === ls && /(runs|best|pb|ghost)/i.test(k) ? null : G.call(this, k); };
    P.setItem = function (k, v) { if (this !== ls || k === 'tgk.session') return W.call(this, k, v); M[String(k)] = String(v); };
    P.removeItem = function (k) { if (this !== ls || k === 'tgk.session') return R.call(this, k); M[String(k)] = null; }; } catch (e) { }
})();</script>"""
shim = git('show', BASE + ':tools/drift-review/shim.html')
one('<head>', HEAD + shim)
MODE = """<script>/* the stage: always the same course, built by the game's own generator and then turned to gravel */
(function () { var c0 = TGKModes.course; TGKModes.course = function (C, mode, date, salt, attempt) { if (mode !== 'real' || !C.internals || !C.internals.makeRally) return c0.apply(this, arguments); var t = c0(C, 'real', '2027-01-29', 'env1ab', 0); if (!t) return t; C.internals.makeRally(t); t.wx = false; t.name = 'Pine Ridge Rally'; t.courseId = TGKModes.courseId ? TGKModes.courseId(mode, date, salt, t.attempt) : mode + ':' + date + ':' + salt + ':' + t.attempt; return t; }; })();
</script><script>""" + (here / 'rally_look.js').read_text(encoding='utf-8') + (here / 'rally_dust.js').read_text(encoding='utf-8') + "</script>"
k = s.index('/*TGKMODES-END*/'); k = s.index('</script>', k) + 9; s = s[:k] + MODE + s[k:]
i = s.rindex('</body>'); s = s[:i] + (here / 'rally_ui.html').read_text(encoding='utf-8').replace('%BUILD%', commit + ' ' + stamp) + s[i:]
(root / OUT).write_text(s, encoding='utf-8'); print(OUT, len(s), commit)
