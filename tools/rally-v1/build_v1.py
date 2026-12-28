#!/usr/bin/env python3
"""Builds staff-rally-v1.html (STAFF ONLY): Rally Physics V1, developed apart from Rally preview 5.1. Runs are never sent to the server. usage: build_v1.py
The page is made from the SAME copy of the game that preview 5.1 was made from (commit BASE), so the two differ only in what V1 changes. index.html in the folder is never read or written.
Before writing anything it checks that preview 5.1 is exactly as deployed, and it can write one file only."""
import pathlib, subprocess, datetime, sys
here = pathlib.Path(__file__).resolve().parent; root = here.parents[1]
BASE = '406a65c99a8714eb3790ae9791477089da8d4a0d'; STAGE1 = 'c353e121022ab0712e996436dde9b64b9ca65456'; STAGE21 = '9af657e7d7b13c75cc0c7383ea2f181e5c11db1a'; STAGE22 = 'dc0c3323c7223b734a1b3b5c3e8a36b3d0598ab7'; STAGE23 = '7f383aa1adfc615e090d25818fb70d725e3ce33a'; STAGE3 = 'e90b207b032bddc0417fd8fb6586eaa174b761cf'; STAGE31 = '099ab892b0fb3e69182ebcad00c6cc8c741ec69c'; STAGE32 = '33d77aa73de251b12fdd3d505027a2cd24cb757e'; STAGE33 = 'e0e5f67ea6e0630b87248c381e666cba7b1694af'; STAGE34 = '2ede17153f8e1e91f039a6bc5ddd02622f1e78d0'; STAGE35 = '95403ca6f0816a1663a73b707fb95ce06e482321'; STAGE35A = 'ae6b3cbfdb4e72fb479fc456d466ca2a1509fa2a'; OUT = 'staff-rally-v1-stage35b.html'
FROZEN = ['staff-rally.html', 'tools/rally-review']       # preview 5.1: the page and the files it was built from
MINE = (OUT, 'tools/rally-v1/', 'tools/camera-reverse.js')       # all that this branch may change
def git(*a): return subprocess.check_output(('git',) + a, cwd=root, text=True, encoding='utf-8')
if git('status', '--porcelain', '--', 'staff-rally-v1.html').strip() or git('diff', '--name-only', STAGE1, 'HEAD', '--', 'staff-rally-v1.html').strip(): sys.exit('STOP: the stage 1 page is not as deployed')
if git('status', '--porcelain', '--', *FROZEN).strip() or git('diff', '--name-only', BASE, 'HEAD', '--', *FROZEN).strip(): sys.exit('STOP: preview 5.1 is not as deployed')
if git('status', '--porcelain', '--', 'staff-rally-v1-stage2.html').strip() or git('diff', '--name-only', STAGE21, 'HEAD', '--', 'staff-rally-v1-stage2.html').strip(): sys.exit('STOP: the stage 2.1 page is not as deployed')
if git('status', '--porcelain', '--', 'staff-rally-v1-stage22.html').strip() or git('diff', '--name-only', STAGE22, 'HEAD', '--', 'staff-rally-v1-stage22.html').strip(): sys.exit('STOP: the stage 2.2 page is not as deployed')
if git('status', '--porcelain', '--', 'staff-rally-v1-stage23.html').strip() or git('diff', '--name-only', STAGE23, 'HEAD', '--', 'staff-rally-v1-stage23.html').strip(): sys.exit('STOP: the stage 2.3 page is not as deployed')
if git('status', '--porcelain', '--', 'staff-rally-v1-stage3.html').strip() or git('diff', '--name-only', STAGE3, 'HEAD', '--', 'staff-rally-v1-stage3.html').strip(): sys.exit('STOP: the stage 3 page is not as deployed')
if git('status', '--porcelain', '--', 'staff-rally-v1-stage31.html').strip() or git('diff', '--name-only', STAGE31, 'HEAD', '--', 'staff-rally-v1-stage31.html').strip(): sys.exit('STOP: the stage 3.1 page is not as deployed')
if git('status', '--porcelain', '--', 'staff-rally-v1-stage32.html').strip() or git('diff', '--name-only', STAGE32, 'HEAD', '--', 'staff-rally-v1-stage32.html').strip(): sys.exit('STOP: the stage 3.2 page is not as deployed')
if git('status', '--porcelain', '--', 'staff-rally-v1-stage33.html').strip() or git('diff', '--name-only', STAGE33, 'HEAD', '--', 'staff-rally-v1-stage33.html').strip(): sys.exit('STOP: the stage 3.3 page is not as deployed')
if git('status', '--porcelain', '--', 'staff-rally-v1-stage34.html').strip() or git('diff', '--name-only', STAGE34, 'HEAD', '--', 'staff-rally-v1-stage34.html').strip(): sys.exit('STOP: the stage 3.4 page is not as deployed')
if git('status', '--porcelain', '--', 'staff-rally-v1-stage35.html').strip() or git('diff', '--name-only', STAGE35, 'HEAD', '--', 'staff-rally-v1-stage35.html').strip(): sys.exit('STOP: the stage 3.5 page is not as deployed')
if git('status', '--porcelain', '--', 'staff-rally-v1-stage35a.html').strip() or git('diff', '--name-only', STAGE35A, 'HEAD', '--', 'staff-rally-v1-stage35a.html').strip(): sys.exit('STOP: the stage 3.5A page is not as deployed')
bad = [f for f in git('diff', '--name-only', 'origin/main...HEAD').split() + [l[3:] for l in git('status', '--porcelain').splitlines()] if not f.startswith(MINE)]
if bad: sys.exit('STOP: V1 may only change ' + ' and '.join(MINE) + ', found: ' + ', '.join(bad))
s = git('show', BASE + ':index.html')
# ONE ENGINE, NO EXCEPTIONS: the car model may not know which car or which mode it is driving
import re
code = re.sub(r'/\*.*?\*/|//[^\n]*', '', (here / 'tire.js').read_text(encoding='utf-8') + (here / 'vehicle.js').read_text(encoding='utf-8'), flags=re.S)
hit = re.findall(r'(?i)\bgravelTire\b|\bmu[FR]\b|\bdig\b|\b\w*(?:rally|arcade|drift(?!Init)|realistic|gt3|sentinel|ember|kestrel|drover|corvid|bastion|umbra|phantom|vesper|starter)\w*|\.track\.|\b(?:mode|carId|carName|model)\b', code)
if hit: sys.exit('STOP: the shared engine names a car or a mode: ' + ', '.join(sorted(set(hit))))
def one(a, b, first=False):
    global s
    n = s.count(a); assert n == 1 or (first and n > 1), (n, a[:90]); s = s.replace(a, b, 1)
one("  function air4(F) {", (here / 'tire.js').read_text(encoding='utf-8') + (here / 'vehicle.js').read_text(encoding='utf-8') + (here / 'specs.js').read_text(encoding='utf-8') + (here / 'rally_core.js').read_text(encoding='utf-8') + (here / 'rally_things.js').read_text(encoding='utf-8') + "  function air4(F) {")
# THE SHARED ENGINE. A course that names a vehicle specification (t.vehicle) is driven by vehicle.js; everything else on this page keeps the live model exactly as it is
one("      driftDyn(this, this.u, this.v, this.r, this.steer,", "      if (t.vehicle) this.dCfg = t.vehicle; (t.vehicle ? vehDrive : driftDyn)(this, this.u, this.v, this.r, this.steer,")
one("? 7.0 : 4.6) : ((t.drift === true || t.gt3 === true) ? 10.0 : 8.0);", "? 7.0 : 4.6) : ((t.drift === true || t.gt3 === true) ? 10.0 : 8.0); if (t.vehicle) rate = tgt !== 0 && Math.sign(tgt) === Math.sign(this.steer || tgt) ? DRIVER.hand[0] : DRIVER.hand[1];", True)
one("      var WXs = [DCAR.a1, DCAR.a1, -DCAR.a2, -DCAR.a2], WYs = [DCAR.track / 2, -DCAR.track / 2, DCAR.track / 2, -DCAR.track / 2],", "      var VS = t.vehicle || DCAR, WXs = [VS.a1, VS.a1, -VS.a2, -VS.a2], WYs = [VS.track / 2, -VS.track / 2, VS.track / 2, -VS.track / 2],")
one("/ 2 / (DCAR.a1 + DCAR.a2), plB = ((gz4[0] + gz4[2]) - (gz4[1] + gz4[3])) / 2 / DCAR.track, xm = (DCAR.a1 - DCAR.a2) / 2;", "/ 2 / (VS.a1 + VS.a2), plB = ((gz4[0] + gz4[2]) - (gz4[1] + gz4[3])) / 2 / VS.track, xm = (VS.a1 - VS.a2) / 2;")
# SOLID THINGS BESIDE THE STAGE: worked out after the car's own tick, only on a rally stage
one("  Sim.prototype.timeMs = function () {", "  var stepT0 = Sim.prototype.step; Sim.prototype.step = function () { var ev = stepT0.apply(this, arguments); if (this.track.rally === true && this.phase === 'racing') rallyThingsStep(this, this.track, ev || {}, DT); return ev; };\n  Sim.prototype.timeMs = function () {", True)
one("this.felled = {}; this.felledList = [];", "this.felled = {}; this.felledList = []; this.ro = null;", True)
# WATER SPLASH: a pool lies on the road itself, not on the land beside it
one("      var d = p.yw - terrainH(t, x, z); if (d > 0) { _wy = p.yw; return d; }", "      var d = p.yw - (p.pool ? groundAt(t, x, z, undefined, {}).gy + 0.09 : terrainH(t, x, z)); if (d > 0) { _wy = p.yw; return d; }", True)
# LEFT-FOOT BRAKING: a car on the shared engine takes both pedals at once; the older cars' game code drops the gas while the brake is down
one("thr && (!brk || bOv) ? thrF", "thr && (!brk || bOv || t.vehicle) ? thrF")
# THE LEVER: a car on the shared engine gets the driver's own hand on the handbrake. The older cars' slow release (0.3 s) kept the rear wheels locked after it was let go
one(" : 0, bPd, lock, (t.surf ?", " : 0, bPd, t.vehicle && !hb ? 0 : lock, (t.surf ?")
one("    o.h = 0; o.mu = 1; o.drag = 0; o.kind = 0;\n", "    o.h = 0; o.mu = 1; o.drag = 0; o.kind = 0; if (t.rally === true) return rallySurf(t, idx, latS, sAlong, o);\n")
one("internals: { surfPlan: surfPlan, surfAt: surfAt,", "internals: { rallyNotes: rallyNotes, rallyRoom: rallyRoom, THINGS: THINGS, SPEC_RALLY: SPEC_RALLY, SPEC_GT3: SPEC_GT3, SPEC_DRIFT: SPEC_DRIFT, SPEC_ROAD: SPEC_ROAD, LIVE_GT3: DCAR_GT3R7, TIRES: TIRES, GROUND: GROUND, groundGravel: groundGravel, tireForce: tireForce, VEH: { step: vehDrive, car: vehStep, driver: vehDriver, init: driftInit, DRIVER: DRIVER }, makeRally: makeRally, rallyRelief: rallyRelief, surfPlan: surfPlan, surfAt: surfAt,")
one("var scales = [1, 0.94, 0.88, 0.8, 0.7], best = null, si; if (t.wx === true &&", "var scales = [1, 0.94, 0.88, 0.8, 0.7], best = null, si; if (t.rally === true) return rallyPar(t); if (t.wx === true &&")
one("    if (s.phase !== 'racing') { L.now = false; return L; }\n    var DM = C.DM", "    if (s.phase !== 'racing' || t.rally === true) { L.now = false; return L; }       /* (RALLY) no track limits: the ditch is the penalty */\n    var DM = C.DM", True)
one("  function glowGroundY(x, z, hint, body) {\n    var o = C.groundAt(track, x, z, hint, _gT), gy = o.gy,", "  function glowGroundY(x, z, hint, body) {\n    var o = C.groundAt(track, x, z, hint, _gT), gy = o.gy + (track.rally ? Math.max(0, C.internals.rallyRelief(track, o.s, o.lat, _gS).h) : 0),")
one('<div class="lsBar"><i id="lsFill"></i></div>', '<div id="lsRally"><b>Suspension changed for this stage</b><span>Raised gravel suspension is fitted for the rally. Your garage ride height is saved and comes back afterward.</span></div><div class="lsBar"><i id="lsFill"></i></div>')
one('<div id="lsRally">', '<div id="lsRally" hidden>')
one("    $('lsTrack').textContent = title || ''; $('lsStep')", "    $('lsRally').hidden = title !== 'Rally'; $('lsTrack').textContent = title || ''; $('lsStep')")
one("    try { $('lsTrack').textContent = track && track.name", "    $('lsRally').hidden = !(track && track.rally); try { $('lsTrack').textContent = track && track.name")
one("if (lim !== undefined && d < lim) d = lim; car.stance = d;", "if (lim !== undefined && d < lim) d = lim; car.stance = d; car._st0 = d;")
one("#loadScr [hidden]{display:none!important}", "#loadScr #lsRally{display:flex;flex-direction:column;gap:3px;text-align:center;max-width:min(460px,86vw);font-size:14px;line-height:1.35;color:rgba(255,255,255,.72)}#loadScr #lsRally b{color:#ff6a58;font-size:17px;letter-spacing:.03em}#loadScr [hidden]{display:none!important}")
one("    scene.background = new THREE.Color(world.pal.horizon);\n    scene.fog = new THREE.Fog(world.pal.fog, world.fogNear || 120", "    if (!lite && track.rally) try { window.__rallyLook = TGKRallyLook(THREE, world, track, C, qName); } catch (eRl) { window.__rallyErr = String(eRl && eRl.stack || eRl); }\n    scene.background = new THREE.Color(world.pal.horizon);\n    scene.fog = new THREE.Fog(world.pal.fog, world.fogNear || 120")
one("    if (live) {\n      var au = Math.abs(sim.u), gnd = sim.grounded && !sim.rolled;", "    if (live && track.rally && window.TGKRallyDust) try { TGKRallyDust(THREE, world, track, sim, view, dt, renderer, camera, qName); TGKRallyTracks(THREE, world, track, C, sim, view, qName, glowGroundY); TGKRallyPlacesStep(world, track, sim, view, dt); } catch (eRd) { window.__rallyErr = String(eRd && eRd.stack || eRd); }\n    if (live) {\n      var au = Math.abs(sim.u), gnd = sim.grounded && !sim.rolled;")
one("    if (this.y <= sf.gy + 0.04) {\n      if (!this.grounded && this.airTicks > 12) ev.land", "    if (t.rally === true && this.grounded && this.y > sf.gy && this.y <= sf.gy + 0.07) { }       /* (RALLY) over a crest the car goes light and then leaves the ground, instead of being held to the road */\n    else if (this.y <= sf.gy + 0.04) {\n      if (!this.grounded && this.airTicks > 12) ev.land", True)
# RALLY 3: every line below is behind D.rly / t.rally, which only this page ever sets
one("this.sKind[wi2] = sf2.kind; this.dDrW[wi2] = sf2.drag;", "this.sKind[wi2] = sf2.kind; this.dDrW[wi2] = sf2.drag; if (t.rally === true) { if (!this.dLs) this.dLs = [0.4, 0.4, 0.4, 0.4]; this.dLs[wi2] = sf2.kind === 11 ? sf2.loose : 0.8; if (!this.dGr) this.dGr = [{}, {}, {}, {}]; groundMix(this.dGr[wi2], sf2.g, sf2.g, 0); }")
one("    if (t.rally === true && this.grounded && this.y > sf.gy", "    if (t.rally === true) rallyGround(this, sf, gv, dt);\n    if (t.rally === true && this.grounded && this.y > sf.gy", True)
one("s.sZv = clamp(-Math.min(1.6, Math.max(0, vn) * 0.32), -3, 3);", "s.sZv = clamp(-Math.min(1.6, Math.max(0, vn) * 0.32), -3, 3); if (s.track.rally === true) { s.sZ = clamp(off + 0.08, -0.05, 0.18); s.sZv = -Math.min(2.6, Math.max(0, vn) * 0.75); s.dAv = 0; s.rGv = undefined; s.rHit = vn; s.rLt = 0.7; }", True)
one("    var lat = sf.lat;\n    this.u = u;", "    if (t.rally === true && this.grounded && !this.rb && this.y <= sf.gy) this.vy = Math.min(this.vy, this.rGs + 0.25 - (this.rLt > 0 ? 1.3 * this.rLt : 0));       /* (RALLY 4) the springs take short rises and what is left of a landing, so the car does not skip off the ground again */\n    var lat = sf.lat;\n    this.u = u;", True)
# off the ground the steering does nothing: the car keeps the turn it left with (it used to follow the steering, and to stop turning by itself)
one("dr = RB ? 0 : (this.steer * 0.9 * smoothstep(40, 100, airPrev) - r) * 3.0;", "dr = RB || t.vehicle ? 0 : (this.steer * 0.9 * smoothstep(40, 100, airPrev) - r) * 3.0;", True)
CAMOLD = "    var revNow = sim.u < -1.5 && !sim.rolled && sim.phase === 'racing';"
CAMNEW = (here.parent / 'camera-reverse.js').read_text(encoding='utf-8').rstrip('\n')
one(CAMOLD, CAMNEW)
# DRAWING ONLY: the car is drawn to the size its specification says. Runs only on a course that names a specification; every other mode, the menu and the garage draw as they always did. The physics never reads any of this
one("  function seatWheels(car, hint, onGround, tumbling, dt, snap) {", (here / 'fit.js').read_text(encoding='utf-8') + "  function seatWheels(car, hint, onGround, tumbling, dt, snap) {\n    vfit(car, snap || !track ? null : track.vehicle);")
one("var hx = h.position.x, hy = h.position.y - had, hz = h.position.z + shz, x1 = hx * cr - hy * sr,", "var hx = h.position.x, hy = h.position.y - had, hz = (h.position.z + shz) * (b.scale.z || 1), x1 = hx * cr - hy * sr,")
one("var rT = (car.tireR || TIRE_R); if (!SEAT_OLD)", "var rT = car._vr || car.tireR || TIRE_R; if (!SEAT_OLD)")
one("h.userData.susOff = now; if (car.wfit) car.wfit.at(", "h.userData.susOff = now; if (car._vk) vhub(car, h); else if (car.wfit) car.wfit.at(")
one("h.userData.susOff = now; }); if (carObj.wfit) { for", "h.userData.susOff = now; }); if (carObj.wfit) { if (!carObj._vk) for")       # (the line that hides what is up inside a wide arch must turn over with the car, or it cuts the wheels in half)
one("var RM = car.wfit && car.wfit.room, over = 0, W9 = [];", "var RM = car.wfit && car.wfit.room, over = 0, W9 = []; if (car._vk) RM = [0.17, 0.17, 0.17, 0.17];       /* gravel ride height: room for the whole travel */")
# THE DRAWN BODY (stage 3.5A): it used to follow the ground under the wheels, add the springs' answer to the same bumps, and then be lifted clear of every stone. Now it stands on the physics' own road plane and springs
one("    var gpitch = -Math.atan(slopeAlong), groll = Math.atan(cross);\n    return { fx: fx,", "    var VP = susp && s.grounded ? vpose(s) : null; if (VP) { slopeAlong = VP.s; cross = VP.c; tp = -Math.atan(slopeAlong) + s.sTh; tr = (s.sPh || 0) * SUSP_ROLL_SIGN + Math.atan(cross); b4.h = VP.h; }\n    var gpitch = -Math.atan(slopeAlong), groll = Math.atan(cross);\n    return { fx: fx,")
one("    var k = 1 - Math.exp(-9 * dt), kr = 1 - Math.exp(-20 * dt);\n    var put16", "    var k = 1 - Math.exp(-9 * dt), kr = 1 - Math.exp(-20 * dt); if (track && track.vehicle && !atRest) k = kr = 1 - Math.exp(-60 * dt);       /* the springs are the smoothing */\n    var put16")
one("if (vis.bobV > 0) vis.bobV = 0; }\n    if (sim.roll2", "if (vis.bobV > 0) vis.bobV = 0; } if (track && track.vehicle) vis.bob = vis.bobV = 0;       /* a landing is in the springs already */\n    if (sim.roll2")
one("if (!sim.rolled && !sim.rb) try { var by4 = carObj.body.position.y; bodyAbove(", "if (!sim.rolled && !sim.rb && track && track.vehicle && !atRest) try { var B9 = carObj.body, y9 = B9.position.y, x9 = B9.rotation.x, z9 = B9.rotation.z; bodyAbove(carObj, gpitch, groll, sim.idx); var n9 = Math.max(0, B9.position.y - y9 - 0.05), l9 = carObj._ly9 || 0; l9 += (n9 - l9) * (1 - Math.exp(-(n9 > l9 ? 14 : 5) * dt)); carObj._ly9 = l9; B9.rotation.x = x9; B9.rotation.z = z9; B9.position.y = y9 + l9; } catch (eB9) { window.__baErr = String(eB9 && eB9.stack || eB9); }       /* only a floor pressed deep into the ground is eased up */\n    else if (!sim.rolled && !sim.rb) try { var by4 = carObj.body.position.y; bodyAbove(")
# A SECOND DRIVER'S VIEW, LOOKS ONLY (Jon, 2026-12-27): "Cockpit" stays as it was, with the pillar, wheel and mirror. "Clear cockpit" is a new view beside it: the eye sits further forward, looks further up the road, and the inside mirror is folded away
one("{ id: 'cockpit', n: 'Cockpit' }, ", "{ id: 'cockpit', n: 'Cockpit' }, { id: 'clear', n: 'Clear cockpit' }, ")
one("  function camId() { return (CAMS[camMode].rv && !rv) ? 'chase' : CAMS[camMode].id; }", """  function ckClear() { return CAMS[camMode].id === 'clear'; }
  function camId() { return (CAMS[camMode].rv && !rv) ? 'chase' : ckClear() ? 'cockpit' : CAMS[camMode].id; }
  /* folds the inside mirror away, or puts it back: the mirror is part of the cabin's own mesh, so its points are drawn together into one */
  function mirFold(on) { var c = carObj && carObj.cabinMesh, b = c && c.userData.mirBox; if (!b || (c.userData.mirOff === true) === on) return; c.userData.mirOff = on; c.updateMatrixWorld(true); var inv = new THREE.Matrix4().copy(c.matrixWorld).invert(), A = new THREE.Vector3();
    c.traverse(function (o) { var p = o.isMesh && o.geometry && o.geometry.attributes.position; if (!p || !p.array) return; var S = o.userData.mirS, i; if (!on) { if (S) { S.forEach(function (q) { p.setXYZ(q[0], q[1], q[2], q[3]); }); p.needsUpdate = true; } return; }
      if (!S) { S = o.userData.mirS = []; var M = new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld); for (i = 0; i < p.count; i++) { A.fromBufferAttribute(p, i); var x = A.x, y = A.y, z = A.z; A.applyMatrix4(M); if (Math.abs(A.x - b[0]) < b[3] && A.y > b[1] - 0.07 && A.y < b[4] && A.z > b[2] - 0.09 && A.z < b[5]) S.push([i, x, y, z]); }
        /* only pieces that lie wholly inside the box are folded: a piece that reaches out of it (dash, roof lining, another car's arm) would be pulled into a long black sheet */
        var ix = o.geometry.index, n = ix ? ix.count : p.count, at = function (k) { return ix ? ix.getX(k) : k; }, In = new Uint8Array(p.count), par = null, find = null, K = {}; S.forEach(function (q) { In[q[0]] = 1; });
        if (S.length) { par = new Int32Array(p.count); for (i = 0; i < p.count; i++) par[i] = i; find = function (a) { while (par[a] !== a) a = par[a] = par[par[a]]; return a; }; S.forEach(function (q) { var k = q[1].toFixed(4) + ',' + q[2].toFixed(4) + ',' + q[3].toFixed(4); if (K[k] === undefined) K[k] = q[0]; else par[find(q[0])] = find(K[k]); });
          for (i = 0; i + 2 < n; i += 3) { var a = at(i), b1 = at(i + 1), c1 = at(i + 2); if (In[a] || In[b1] || In[c1]) { par[find(a)] = find(b1); par[find(b1)] = find(c1); } } var bad = {}; for (i = 0; i + 2 < n; i += 3) { a = at(i); b1 = at(i + 1); c1 = at(i + 2); if ((In[a] || In[b1] || In[c1]) && !(In[a] && In[b1] && In[c1])) bad[find(a)] = 1; } S = o.userData.mirS = S.filter(function (q) { return !bad[find(q[0])]; }); } }
      S.forEach(function (q) { p.setXYZ(q[0], S[0][1], S[0][2], S[0][3]); }); if (S.length) p.needsUpdate = true; }); }""")
one("if (!rv) store.set('tgk.cam2', camId());", "if (!rv) store.set('tgk.cam2', ckClear() ? 'clear' : camId());")
one("F[1] = J[1] + 0.085; sph('met', 0.0085,", "F[1] = J[1] + 0.085; root.userData.mirBox = [mX, mY, zc, w * 0.62, F[1] + 0.016, F[2] + 0.022]; sph('met', 0.0085,")
one("  function cockFov() { return camera.aspect >= 1 ? 57 :", "  var CKR = { fov: 62, pit: 0.05, up: 0.05, fwd: 0.08, mid: 0.06 }; function ckr() { return ckClear() && camera.aspect >= 1; }\n  function cockFov() { return ckr() ? CKR.fov : camera.aspect >= 1 ? 57 :")
one("pit = (camera.aspect >= 1 ? 0.150 :", "pit = (ckr() ? CKR.pit : camera.aspect >= 1 ? 0.150 :")
one(": cockpitRig().userData.eye, tgt =", ": (function (q) { mirFold(ckClear()); return ckClear() ? [q[0] + CKR.mid, q[1] + (ckr() ? CKR.up : 0), q[2] + CKR.fwd] : q; })(cockpitRig().userData.eye), tgt =")
one("      FX.trails.update(fxPts, fxTrail, 0.2); if (world && world.wx)", "      if (track.rally) fxTrail[0] = fxTrail[1] = fxTrail[2] = fxTrail[3] = 0;       /* (RALLY) the stage draws its own tracks */\n      FX.trails.update(fxPts, fxTrail, 0.2); if (world && world.wx)")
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
MODE = "<script>" + (here / 'rally_stages.js').read_text(encoding='utf-8') + """/* the stage: always the same course, built by the game's own generator and then turned to gravel */
(function () { var c0 = TGKModes.course; TGKModes.course = function (C, mode, date, salt, attempt) { if (mode !== 'real' || !C.internals || !C.internals.makeRally) return c0.apply(this, arguments); var G = window.__rlStage || TGKRallyStages.pine, t = c0(C, 'real', G.d, 'env1ab', 0); if (!t) return t; t.rlStage = G; C.internals.makeRally(t); t.wx = false; if (G.wx) t.wxShow = true; t.name = G.n; t.courseId = TGKModes.courseId ? TGKModes.courseId(mode, date, salt, t.attempt) : mode + ':' + date + ':' + salt + ':' + t.attempt; return t; }; })();
</script><script>""" + (here / 'rally_look.js').read_text(encoding='utf-8') + (here / 'rally_dust.js').read_text(encoding='utf-8') + (here / 'rally_tracks.js').read_text(encoding='utf-8') + (here / 'rally_places.js').read_text(encoding='utf-8') + "</script>"
k = s.index('/*TGKMODES-END*/'); k = s.index('</script>', k) + 9; s = s[:k] + MODE + s[k:]
i = s.rindex('</body>'); s = s[:i] + (here / 'rally_ui.html').read_text(encoding='utf-8').replace('%BUILD%', commit + ' ' + stamp) + s[i:]
(root / OUT).write_text(s, encoding='utf-8'); print(OUT, len(s), commit)
