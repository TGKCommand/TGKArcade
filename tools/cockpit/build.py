#!/usr/bin/env python3
"""THE GT COCKPIT staff page: python3 tools/cockpit/build.py  ->  staff-cockpit-gt.html, made from index.html and assets/cockpit/gt.js.
   index.html is only read. Every place that is changed must be found exactly once, so a changed game stops the build instead of giving a broken page."""
import os, sys, hashlib
R = os.path.abspath(os.path.join(os.path.dirname(__file__), '../..')); s = open(R + '/index.html', encoding='utf8').read(); js = open(R + '/assets/cockpit/gt.js', encoding='utf8').read(); N = [0]
def rep(a, b, n=1):
    global s
    c = s.count(a)
    if c != n: sys.exit('STOP: found %d, expected %d: %s' % (c, n, a[:140]))
    s = s.replace(a, b); N[0] += 1
# one script, before the cars are built
import re
mk = re.search(r"'(data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAXkA[A-Za-z0-9+/=]+)'", s).group(1)       # the TGK mark the game already carries
i = s.index('window.TGKCabLook = (function () {'); i = s.rindex('<script', 0, i)
s = s[:i] + '<script id="tgkCockpit">' + js + '\nTGKCk.on = true; TGKCk.markUri = ' + repr(mk) + ';</script>\n' + s[i:]
# the cabin's light learns the one material
rep("  KIND.perf = KIND.lea;", "  KIND.perf = KIND.lea; if (window.TGKCk) Object.defineProperty(KIND, 'gq', { get: function () { return TGKCk.KIND; } });")
rep("q = /tgkCab_(cf|lea|perf|cloth|met)/.exec(k)", "q = /tgkCab_(cf|lea|perf|cloth|met|gq)/.exec(k)")
rep("cbC: { value: null }, cbOn: { value: 0 } }", "cbC: { value: null }, cbOn: { value: 0 }, cbSky: { value: 0.5 } }")
rep("uniform vec4 cbC; uniform float cbOn;\\n'\n    + 'vec3 cbD(", "uniform vec4 cbC; uniform float cbOn; uniform float cbSky;\\n'\n    + 'vec3 cbD(")
rep("api.glow.value = Math.max(0.10, Math.min(1, lu));", "api.glow.value = Math.max(0.10, Math.min(1, lu)); U.cbSky.value = Math.min(1, lu);")
# the cabin: own car only, not on Low
rep("    var STEEL = [168, 170, 176], BLK = [14, 14, 16], CARB = ST.carb.slice()", "    var CK = window.TGKCk && TGKCk.on && ST.gt3 && !m.lite && !m.ext && window.TGKCabLook && TGKCabLook.on && !TGKCabLook.low ? TGKCk : null; if (CK) { CK.init(THREE); ST = CK.style(ST, m); }\n    var STEEL = [168, 170, 176], BLK = [14, 14, 16], CARB = ST.carb.slice()")
rep("    var swY = floorY + tunH + 0.03, swZ = eyeZ + 0.70;\n", "    var swY = floorY + tunH + 0.03, swZ = eyeZ + 0.70; if (!CK) {\n")
rep("sph('lit', 0.03, 0.095, floorY + tunH + 0.18, eyeZ + 0.33, [20, 20, 22]);      /* sequential lever */", "sph('lit', 0.03, 0.095, floorY + tunH + 0.18, eyeZ + 0.33, [20, 20, 22]); }      /* sequential lever */")
rep("top: eyeY - 0.310, r0: 0.10, r1: -0.16 }, hk9", "top: eyeY - 0.310, r0: 0.10, r1: -0.16 }; if (CK) HK9 = CK.leverPlace({ floorY: floorY, tunH: tunH, eyeZ: eyeZ, eyeY: eyeY }); var hk9")
rep("    [-1, 1].forEach(function (sd) { bx('met', 0.006, 0.060, 0.070, HK9.x + sd * 0.016", "    if (!CK) { [-1, 1].forEach(function (sd) { bx('met', 0.006, 0.060, 0.070, HK9.x + sd * 0.016")
rep("Math.PI / 2, 0, 0, [150, 152, 158], 10);       /* bracket, pin and master cylinder */", "Math.PI / 2, 0, 0, [150, 152, 158], 10); }       /* bracket, pin and master cylinder */")
rep("    } else (m.lite && !m.own || !window.TGKCabLook || !TGKCabLook.on ? gt3Dash : gt3Dash2)();", "    } else if (CK) { CK.dash({ xW: xW, belt: belt, root: root, m: m, ST: ST, hw: hw, xd: xd, eyeY: eyeY, eyeZ: eyeZ, lo: lo, dFaceZ: dFaceZ, floorY: floorY, tunH: tunH, disp: dispMesh }); root.remove(dispMesh); } else (m.lite && !m.own || !window.TGKCabLook || !TGKCabLook.on ? gt3Dash : gt3Dash2)();")
rep("    if (ST.gt3) { var cA = [wcx, wcy - 0.012, wcz + 0.030]", "    if (CK) CK.column(wcx, wcy, wcz); else if (ST.gt3) { var cA = [wcx, wcy - 0.012, wcz + 0.030]")
# wheel: approved rim, spokes and paddles; new keys, knobs, plate
rep("        var key = function (x, y, w, h, c, lit9) {", "        if (!CK) {\n        var key = function (x, y, w, h, c, lit9) {")
rep("        /* lower spokes, slim and open between, down to the flat */", "        }\n        /* lower spokes, slim and open between, down to the flat */")
rep("pdM = meshOf(BUF.cf, cfMat); BUF = sv;", "pdM = CK ? new THREE.Mesh(CK.join(CK.paddle(BUF, sd, pX, pY), BUF, { cf: 1 }, null), CK.mw) : meshOf(BUF.cf, cfMat); BUF = sv;")
rep("    if (GT) {       /* THE STEERING WHEEL", "    if (CK) CK.mw = CK.material(null);\n    if (GT) {       /* THE STEERING WHEEL")
rep("['lit', 'met'].forEach(function (k) { var e9 = meshOf(hB9[k], k === 'lit' ? litMat : metMat); hG9.add(e9); });", "if (CK) { var lv9 = CK.leverMove(HK9); HK9.L = lv9[1]; var e8 = new THREE.Mesh(CK.geo(lv9[0], null), CK.mw); e8.userData.noProbe = true; hG9.add(e8); CK.leverFixed(CK.B, HK9); } else ['lit', 'met'].forEach(function (k) { var e9 = meshOf(hB9[k], k === 'lit' ? litMat : metMat); hG9.add(e9); });")
rep("      var ringH = rrShape(0.076, 0.0335, 0.008);", "      if (!CK) { var ringH = rrShape(0.076, 0.0335, 0.008);")
rep("mul(CARB, 1.3), 0, -0.004, 0.0108);\n", "mul(CARB, 1.3), 0, -0.004, 0.0108); }\n")
rep("      BUF = SAVE; [['lit', litMat], ['cf', cfMat], ['lea', leaMat], ['met', metMat], ['emi', emiMat]].forEach(function (k) { if (W[k[0]] && W[k[0]].p.length) wspin.add(meshOf(W[k[0]], k[1])); });\n", "      BUF = SAVE; if (CK) { var wm9 = new THREE.Mesh(CK.join(CK.wheelParts({ R: R9 }), W, { lit: 7, cf: 1, lea: 6, met: 3, emi: 8 }, [-0.24, -0.24, -0.08, 0.24, 0.24, 0.05, 0.006]), CK.mw); wm9.userData.noProbe = true; wspin.add(wm9); } else {\n      [['lit', litMat], ['cf', cfMat], ['lea', leaMat], ['met', metMat], ['emi', emiMat]].forEach(function (k) { if (W[k[0]] && W[k[0]].p.length) wspin.add(meshOf(W[k[0]], k[1])); });\n")
rep("lb.userData.noProbe = true; lb.userData.keep = 1; wspin.add(lb); } }\n", "lb.userData.noProbe = true; lb.userData.keep = 1; wspin.add(lb); } } }\n")
# doors
rep("      var px = sd * (xW - 0.105), z0 = lo[2] - 0.42, z1 = hoopZ + 0.02;\n", "      if (CK) { if (sd > 0) CK.door({ m: m, ST: ST, lo: lo, hoopZ: hoopZ, belt: belt, floorY: floorY, hw: hw, xW: xW }); return; } var px = sd * (xW - 0.105), z0 = lo[2] - 0.42, z1 = hoopZ + 0.02;\n")
# roof lining joins the rest
rep("lm.userData.noProbe = true; root.add(lm); })();", "lm.userData.noProbe = true; if (CK) { var lgN = lg.attributes.normal, R9l = []; for (zi = 0; zi <= NZ; zi++) { var rw9 = []; for (xi = 0; xi <= NXl; xi++) rw9.push(P[zi * (NXl + 1) + xi]); R9l.push(rw9); } CK.S.skin(R9l, [0, -1, 0], function () { return [[30, 31, 34], CK.M.SUE]; }); lg.dispose(); } else root.add(lm); })();")
# one mesh for the whole cabin
rep("    ['lit', 'cf', 'lea', 'met', 'emi'].forEach(function (k) { if (!BUF[k].p.length) return; var mf = fin(BUF[k],", "    if (CK) { var mfA = new THREE.Mesh(CK.join(CK.B, BUF, { lit: 12, cf: 1, lea: 5, met: 10, emi: 8 }, [-hw - 0.06, floorY + 0.10, eyeZ + 0.02, hw + 0.06, eyeY + 0.06, lo[2] + 0.06, 0.0095], [eyeZ + 0.22, eyeY - 0.03, eyeZ - 0.30]), CK.material(dr4, cabDoor)); mfA.userData.noProbe = true; mfA.userData.cabAll = 1; mfA.name = 'gtCabin'; root.add(mfA); CK.B = null; } else ['lit', 'cf', 'lea', 'met', 'emi'].forEach(function (k) { if (!BUF[k].p.length) return; var mf = fin(BUF[k],")
# gauges: every picture, with the car's own numbers
rep("    var K = ck.userData.cluster; if (!K) return; K.t -= dt; if (K.t > 0) return; K.t = 0.08;\n", "    var K = ck.userData.cluster; if (!K) return; if (K.gq) { gqTick(); return; } K.t -= dt; if (K.t > 0) return; K.t = 0.08;\n")
rep("  function clusterDraw(ck, dt) {\n", """  var GQD = {};
  function gqTick() { var P = simPowertrain(), mph = Math.max(0, sim.speedMph()), thr = (lastBits & B.THR) ? 1 : 0, rac = sim.phase === 'racing', d = GQD; d.sim = sim; d.mph = mph; d.kmh = unitsKmh; d.racing = rac;
    if (P) { d.rpm = P.rpm; d.lim = P.lim; d.gear = P.gear; } else { d.lim = 7600; d.rpm = 1100 + C.clamp((TGKBox.frac(mph, thr) - 0.13) / 0.87, 0, 1) * 6100; d.gear = sim.inR === true || sim.u < -0.5 ? 'R' : String(TGKBox.step(mph, thr)); }
    d.gas = rac ? (typeof sim.dThr === 'number' ? C.clamp(sim.dThr, 0, 1) : thr) : 0; d.brake = rac && (lastBits & B.BRK) ? (typeof sim.dBrk === 'number' && sim.dBrk > 0 && sim.dBrk <= 1 ? sim.dBrk : 1) : 0; d.hand = rac && !!(lastBits & B.HB); d.off = !!(modeLim && modeLim.now); d.glow = window.TGKCabLook ? TGKCabLook.glow.value : 0.5; var K = carObj.cabinMesh.userData.cluster; K.gearN = P ? P.n : TGKBox.step(mph, thr); TGKCk.tick(d); }
  function clusterDraw(ck, dt) {
""")
rep("if (cbN.userData.near9 !== cbF) { cbN.userData.near9 = cbF;", "var cbK = cbF ? (dIn ? 2 : 1) : 0; if (cbN.userData.near9 !== cbK) { cbN.userData.near9 = cbK;")
rep("q9.geometry.setDrawRange(0, cbF ? Infinity : q9.geometry.userData.nearN);", "var gu9 = q9.geometry.userData, r9 = dIn && gu9.rearN || 0; q9.geometry.setDrawRange(r9, cbF ? Infinity : gu9.nearN);")
rep("if (!(u in nm.userData)) nm.userData[u] = cm0.userData[u]; });", "if (!(u in nm.userData) && u !== 'near9' && u !== 'wheel9') nm.userData[u] = cm0.userData[u]; });")       # a repainted cabin kept the old one's list of hidden parts
rep("    bow(AT); bow(RT); if (m.lite", "    if (CK) CK.boots(AB, AT, rc); bow(AT); bow(RT); if (m.lite")
# the wiper: a real flat blade (rubber lip, sprung beam with its spoiler, clip), a cast arm with its spring housing, and a capped pivot. Same one mesh, one material, same movement
i = s.index("    /* blade (stations along the glass), arm and hub: one small mesh */"); j = s.index("    X.pose(Sm); gm.parent.add(X.root);", i); N[0] += 1
s = s[:i] + open(R + '/assets/cockpit/wiper.js', encoding='utf8').read() + s[j:]
# staff page: kept out of search, own copy of this device's settings, nothing sent or saved; opens in the Bastion
hd = open(R + '/staff-smooth.html', encoding='utf8').read(); hd = hd[hd.index('<meta name="robots"'):hd.index('</script>') + 9]
for a9, b9 in (('STAFF TEST: smooth racing. Nothing is saved', 'STAFF: GT cockpit step 1, Bastion. Arcade and Realistic only. Nothing is saved'),): 
    if hd.count(a9) != 1: sys.exit('STOP: staff head')
    hd = hd.replace(a9, b9)
import re
ks = set(re.findall(r"tgk\.staff\w+", hd)); assert len(ks) == 1, ks; hd = hd.replace(ks.pop(), 'tgk.staffCockpitGT')
k9 = "if (ss) m = ss;"; assert hd.count(k9) == 1, 'keep'
hd = hd.replace(k9, k9 + " else { var g9 = null; try { g9 = JSON.parse(m['tgk.garage'] || 'null'); } catch (e) { } if (!g9 || typeof g9 !== 'object') g9 = {}; g9.car = 'bastion'; m['tgk.garage'] = JSON.stringify(g9); m['tgk.cam2'] = 'cockpit'; }")
rep("var UNLOCK_ALL = /[?&]unlockall\\b/.test(location.search);", "var UNLOCK_ALL = true;")       # every part can be tried here, so the interior colors can too
rep('<head><script id="tgkBars">', '<head>' + hd + '<script id="tgkBars">')
open(R + '/staff-cockpit-gt.html', 'w', encoding='utf8').write(s); print('staff-cockpit-gt.html', N[0], 'places', len(s), hashlib.sha1(s.encode()).hexdigest()[:10])
