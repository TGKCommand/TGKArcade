#!/usr/bin/env python3
"""THE GT COCKPIT staff page: python3 tools/cockpit/build.py  ->  staff-cockpit-gt.html, made from index.html and assets/cockpit/gt.js.
   index.html is only read. Every place that is changed must be found exactly once, so a changed game stops the build instead of giving a broken page."""
import os, sys, hashlib
RALLY = 'rally' in sys.argv[1:]; LIVE = 'live' in sys.argv[1:]; SRC = 'rally.html' if RALLY else 'index.html'; OUT = 'staff-cockpit-rally.html' if RALLY else 'staff-cockpit-gt.html'
if LIVE: OUT = SRC       # (2027-01-01, Jon: "merge to live game") the same changes put into the game's own page, once. After that the game's page is the one to edit: this script then stops, because the old texts are gone
R = os.path.abspath(os.path.join(os.path.dirname(__file__), '../..')); s = open(R + '/' + SRC, encoding='utf8').read(); js = open(R + '/assets/cockpit/gt.js', encoding='utf8').read(); N = [0]
def rep(a, b, n=1):
    global s
    c = s.count(a)
    if c != n: sys.exit('STOP: found %d, expected %d: %s' % (c, n, a[:140]))
    s = s.replace(a, b); N[0] += 1
# one script, before the cars are built
import re
mk = re.search(r"'(data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAXkA[A-Za-z0-9+/=]+)'", s).group(1)       # the TGK mark the game already carries
i = s.index('window.TGKCabLook = (function () {'); i = s.rindex('<script', 0, i)
s = s[:i] + '<script id="tgkCockpit">' + js + '\nTGKCk.on = ' + ("!/[?&]oldcockpit\\b/.test(location.search)" if LIVE else 'true') + '; TGKCk.markUri = ' + repr(mk) + ("; TGKCk.setMode('rally')" if RALLY else '') + ';</script>\n' + s[i:]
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
rep("['lit', 'met'].forEach(function (k) { var e9 = meshOf(hB9[k], k === 'lit' ? litMat : metMat); hG9.add(e9); });", "if (CK) { var lv9 = CK.leverMove(HK9); HK9.L = lv9[1]; var e8 = new THREE.Mesh(CK.geo(lv9[0], null), CK.mw); e8.userData.noProbe = true; hG9.add(e8); CK.leverFixed(CK.B, HK9); if (CK.mode === 'rally') { var SK9 = CK.shiftPlace({ floorY: floorY, tunH: tunH, eyeZ: eyeZ, eyeY: eyeY }), lv8 = CK.shiftMove(SK9), sG9 = new THREE.Group(), e7 = new THREE.Mesh(CK.geo(lv8[0], null), CK.mw); e7.userData.noProbe = true; sG9.add(e7); CK.shiftFixed(CK.B, SK9); sG9.position.set(SK9.x, SK9.y, SK9.z); sG9.rotation.x = SK9.r0; sG9.userData.noProbe = true; root.add(sG9); root.userData.hshift = { g: sG9, L: lv8[1], r0: SK9.r0, r1: SK9.r1, yaw: SK9.yaw }; } } else ['lit', 'met'].forEach(function (k) { var e9 = meshOf(hB9[k], k === 'lit' ? litMat : metMat); hG9.add(e9); });")
rep("      var ringH = rrShape(0.076, 0.0335, 0.008);", "      if (!CK) { var ringH = rrShape(0.076, 0.0335, 0.008);")
rep("mul(CARB, 1.3), 0, -0.004, 0.0108);\n", "mul(CARB, 1.3), 0, -0.004, 0.0108); }\n")
rep("      BUF = SAVE; [['lit', litMat], ['cf', cfMat], ['lea', leaMat], ['met', metMat], ['emi', emiMat]].forEach(function (k) { if (W[k[0]] && W[k[0]].p.length) wspin.add(meshOf(W[k[0]], k[1])); });\n", "      BUF = SAVE; if (CK) { var wm9 = new THREE.Mesh(CK.join(CK.wheelParts({ R: R9 }), W, { lit: 7, cf: 1, lea: CK.round() ? 4 : 6, met: 3, emi: 8 }, [-0.24, -0.24, -0.08, 0.24, 0.24, 0.05, 0.006]), CK.mw); wm9.userData.noProbe = true; wspin.add(wm9); } else {\n      [['lit', litMat], ['cf', cfMat], ['lea', leaMat], ['met', metMat], ['emi', emiMat]].forEach(function (k) { if (W[k[0]] && W[k[0]].p.length) wspin.add(meshOf(W[k[0]], k[1])); });\n")
rep("lb.userData.noProbe = true; lb.userData.keep = 1; wspin.add(lb); } }\n", "lb.userData.noProbe = true; lb.userData.keep = 1; wspin.add(lb); } } }\n")
# Drift and Rally: a full round competition rim in suede, in the game's own color
rep("    if (ST.gt3) { var cA = [wcx, wcy - 0.012", "    if (ST.gt3) { var cA = [wcx, wcy - 0.012") if 0 else None
rep("flat = p1[1] < -R9 * 0.70,", "flat = !(CK && CK.round()) && p1[1] < -R9 * 0.70,")
rep("putRim = function (a, b, per) {", "putRim = function (a, b, per) { if (CK && CK.round()) per = true;")
rep("band9(90, 0.036, [204, 20, 28], 1.115);", "band9(90, 0.036, CK ? CK.look().rim : [204, 20, 28], 1.115);")
rep("0.0085], 0.0006, nI9, [196, 24, 30]);", "0.0085], 0.0006, nI9, CK ? CK.look().st : [196, 24, 30]);")
rep("var S3 = new THREE.Shape(), yf = -R9 * 0.76;", "var S3 = new THREE.Shape(), yf = -R9 * (CK && CK.round() ? 0.925 : 0.76);")
rep("92, 94, 100], 18); pl(new THREE.ExtrudeGeometry(rrShape(0.040, 0.0085, 0.004)", "92, 94, 100], 18); if (!CK || !CK.round()) pl(new THREE.ExtrudeGeometry(rrShape(0.040, 0.0085, 0.004)")
rep("cor(1, true).forEach(function (p) { wRim.push(p); }); })();", "cor(1, true).forEach(function (p) { wRim.push(p); }); if (CK && CK.round()) { wRim.length = 0; for (q = 0; q < 56; q++) wRim.push([Math.cos(q / 56 * 6.2831853) * wGX, Math.sin(q / 56 * 6.2831853) * wGX]); } })();")
# the old cabin goes away whole: its bones' pictures and the parts the cockpit rig had made for it, not only its shapes
rep("cm0.traverse(function (o) { if (o.geometry) o.geometry.dispose(); }); carObj.cabinMesh = nm;", "var drop9 = function (o) { if (o.geometry) o.geometry.dispose(); if (o.skeleton && o.skeleton.boneTexture) { o.skeleton.boneTexture.dispose(); o.skeleton.boneTexture = null; } }; cm0.traverse(drop9); if (carObj.cockpit && carObj.cockpit !== nm) carObj.cockpit.traverse(drop9); carObj.cabinMesh = nm;")
# the cockpit follows the game being driven: changed in the menu or behind the loading picture, never in a race
rep("sc ? '|s' + sc.join(',') : ''); if (carObj.cabinIC === k)", "sc ? '|s' + sc.join(',') : '') + (window.TGKCk && TGKCk.mode !== 'gt' ? '|' + TGKCk.mode : ''); carObj.icA = [ic, sc]; if (carObj.cabinIC === k)")
rep("    if (carObj && (carObj.cockpit || inCar)) {", "    if (window.TGKCk && track && carObj && carObj.cabinMesh && sim && sim.phase !== 'racing') { var ckW = track.rally ? 'rally' : track.drift ? 'drift' : 'gt'; if (TGKCk.mode !== ckW) TGKCk.setMode(ckW); if (carObj.setInteriorColor && carObj.cabinMesh.userData.ckm && carObj.cabinMesh.userData.ckm !== ckW) { carObj.cabinIC = '?'; var icL = carObj.icA || [null, null]; carObj.setInteriorColor(icL[0], icL[1]); } }\n    if (carObj && (carObj.cockpit || inCar)) {")
rep("    if (CK) CK.boots(AB, AT, rc);", "    if (CK) { root.userData.ckm = CK.mode; CK.boots(AB, AT, rc); }") if 0 else None
# ---- the suit: one design, the game's color; cloth with folds, seams in relief and a fine weave
rep("if (DRV_C.tex) return DRV_C.tex; var cv = document.createElement('canvas');", "var kt9 = window.TGKCk && TGKCk.on ? TGKCk.kit() : null; if (DRV_C.tex && DRV_C.kit === (kt9 && kt9.id)) return DRV_C.tex; DRV_C.kit = kt9 && kt9.id; var cv = DRV_C.tex ? DRV_C.tex.image : document.createElement('canvas');")
rep("c = cv.getContext('2d'), tex = new THREE.CanvasTexture(cv); tex.anisotropy = 4; if (THREE.sRGBEncoding)", "c = cv.getContext('2d'), tex = DRV_C.tex || new THREE.CanvasTexture(cv); tex.anisotropy = 4; tex.needsUpdate = true; if (THREE.sRGBEncoding)")
rep("var RED = '#b3131b', RD2 = '#8d0d14',", "var RED = kt9 ? kt9.a : '#b3131b', RD2 = kt9 ? kt9.b : '#8d0d14',")
rep("sk.skinning = true; sk.userData.noClip = true;", "sk.skinning = true; sk.userData.noClip = true; if (o.ck) TGKCk.cloth(sk);")
# ---- the inside mirror: a slim anodized frame with a polished edge, a carbon back, a knurled joint and a tab under it. And what nobody can see in a mirror picture (the thin lip of the road's edge) is not drawn in it
rep("var ring = sh(w + 0.010 * mK, h + 0.010 * mK, r0 + 0.004 * mK);", "var fr9 = CK ? 0.0056 : 0.010, ring = sh(w + fr9 * mK, h + fr9 * mK, r0 + fr9 * 0.4 * mK);")
rep("ring.holes.push(sh(w - 0.002 * mK, h - 0.002 * mK, r0 - 0.001)); pushG('lit', new THREE.ExtrudeGeometry(ring, { depth: 0.010 * mK, bevelEnabled: true, bevelThickness: 0.002 * mK, bevelSize: 0.0018 * mK, bevelSegments: 2, curveSegments: 8 }), at(-0.014 * mK), [15, 15, 17]);", "ring.holes.push(sh(w - 0.002 * mK, h - 0.002 * mK, r0 - 0.001)); pushG(CK ? 'met' : 'lit', new THREE.ExtrudeGeometry(ring, { depth: 0.010 * mK, bevelEnabled: true, bevelThickness: 0.002 * mK, bevelSize: 0.0018 * mK, bevelSegments: 2, curveSegments: 8 }), at(-0.014 * mK), CK ? [64, 66, 72] : [15, 15, 17]); if (CK) { var tb9 = at(-0.006 * mK), q9 = new THREE.Matrix4().makeTranslation(0, -h / 2 - 0.0075 * mK, 0); pushG('met', new THREE.BoxGeometry(0.020 * mK, 0.011 * mK, 0.0045 * mK), tb9.multiply(q9), CK.look().br); }")
rep("skin('lit', rows, function () { return [19, 20, 22]; }, true);", "skin(CK ? 'cf' : 'lit', rows, function () { return CK ? [29, 28, 28] : [19, 20, 22]; }, true);")
rep("rod('met', J, F, 0.0050, [44, 46, 50], 10);", "rod('met', J, F, CK ? 0.0064 : 0.0050, CK ? [96, 99, 106] : [44, 46, 50], 10); if (CK) { rod('met', lerp3(J, F, 0.16), lerp3(J, F, 0.38), 0.0100, CK.look().br, 14); rod('met', lerp3(J, F, 0.78), lerp3(J, F, 0.92), 0.0092, [60, 62, 68], 14); }")
rep("carObj.group.visible = false; renderer.shadowMap.autoUpdate = false;", "carObj.group.visible = false; var ms9 = MIR.skip; if (!ms9 || MIR.skT !== track || MIR.n % 600 === 0) { MIR.skT = track; ms9 = MIR.skip = []; scene.traverse(function (o) { if (o.isMesh && o.name === 'edgeLip') ms9.push(o); }); } ms9.forEach(function (o) { o.userData.v9 = o.visible; o.visible = false; }); renderer.shadowMap.autoUpdate = false;")
rep("finally { renderer.setRenderTarget(null); carObj.group.visible = vis; renderer.shadowMap.autoUpdate = sm;", "finally { renderer.setRenderTarget(null); carObj.group.visible = vis; MIR.skip.forEach(function (o) { o.visible = o.userData.v9 !== false; }); renderer.shadowMap.autoUpdate = sm;")
# ---- THE DRIVER: feet on moving pedals, a body that gives to the car, hands that move over on the wheel, and a hand for Rally's air shifter
# the wheel he holds turns no faster than two hands can: a key press asks for full lock at once. GT (60 degrees) keeps today's motion
rep("dvr.wv += ((dTg - dvr.wa) * 676 - dvr.wv * 52) * dh; dvr.wa += dvr.wv * dh;", "dvr.wv += ((dTg - dvr.wa) * 676 - dvr.wv * 52) * dh; if (window.TGKCk && TGKCk.on && TGKCk.wheelLim() > 1.2) dvr.wv = Math.max(-TGKCk.turn, Math.min(TGKCk.turn, dvr.wv)); dvr.wa += dvr.wv * dh;")
rep("function drvWheelAngle(steer) { var a = steer * 5.5;", "function drvWheelAngle(steer) { var a = steer * 5.5; if (window.TGKCk && TGKCk.on) { var L9 = TGKCk.wheelLim(); return L9 * Math.tanh(a / L9); }")
rep("hbrake: root.userData.hbrake, rec: REC,", "hbrake: root.userData.hbrake, hshift: root.userData.hshift || null, ck: !!CK, rec: REC,")
rep("    [[-0.13, 0.082, 0.030], [0, 0.080, 0.044], [0.13, 0.078, 0.036]].forEach(function (p, k) {\n", "    if (CK) CK.mw = CK.material(null);\n    [[-0.13, 0.082, 0.030], [0, 0.080, 0.044], [0.13, 0.078, 0.036]].forEach(function (p, k) { var svP = BUF; if (CK) { BUF = {}; ['lit', 'cf', 'lea', 'met', 'emi'].forEach(function (k9) { BUF[k9] = { p: [], n: [], c: [] }; }); }\n")
rep("Math.PI / 2 - 0.15, 0, 0, [8, 8, 9], 8);      /* pedal pads with ribs */\n    });", "Math.PI / 2 - 0.15, 0, 0, [8, 8, 9], 8);      /* pedal pads with ribs */\n      if (CK) { ['lit', 'cf', 'lea', 'met', 'emi'].forEach(function (k9) { var P9 = BUF[k9].p; for (var q9 = 0; q9 < P9.length; q9 += 3) { P9[q9] -= top[0]; P9[q9 + 1] -= top[1]; P9[q9 + 2] -= top[2]; } }); var pg9 = new THREE.Mesh(CK.join(new CK.Buf(), BUF, { lit: 7, met: 3 }, null), CK.mw); pg9.position.set(top[0], top[1], top[2]); pg9.userData.noProbe = pg9.userData.noMerge = true; root.add(pg9); (root.userData.pedals = root.userData.pedals || []).push(pg9); } BUF = svP;\n    });")
s = s.replace("    if (CK) CK.mw = CK.material(null);\n    if (GT) {       /* THE STEERING WHEEL", "    if (GT) {       /* THE STEERING WHEEL")
# legs: two more joints each
rep("gx = LIVE ? o.grip2 : o.grip;", "gx = LIVE ? o.grip2 : o.grip; if (o.ck && HD) Object.keys(HD.mat).forEach(function (k9) { TGKCk.glove(HD.mat[k9]); });")
rep("    mark('root'); [-1, 1].forEach(function (s) {\n", "    var LG = []; mark('root'); [-1, 1].forEach(function (s) {\n")
rep("hp = [xd + s * 0.090, hy + 0.084 - (o.knD || 0) * 0.35, ez + 0.060]; drvTube(", "hp = [xd + s * 0.090, hy + 0.084 - (o.knD || 0) * 0.35, ez + 0.060]; LG.push({ s: s, kn: kn, an: an }); drvTube(")
rep("if (w[1] === 'root') set(v, [[0, 1]]);", "if (w[1] === 'root') { if (!o.ck) set(v, [[0, 1]]); else { var lg9 = px < xd ? 0 : 1, kn9 = LG[lg9].kn, an9 = LG[lg9].an, ws9 = sm((pz - (kn9[2] - 0.060)) / 0.085), wf9 = sm((an9[1] + 0.040 - py) / 0.055); set(v, [[0, 1 - ws9], [7 + lg9 * 2, ws9 * (1 - wf9)], [8 + lg9 * 2, ws9 * wf9]]); } }")
rep("new THREE.Skeleton([G, CH, head, A[0].u, A[0].f, A[1].u, A[1].f]);", "new THREE.Skeleton([G, CH, head, A[0].u, A[0].f, A[1].u, A[1].f].concat(o.ck ? [LG[0].sh, LG[0].ft, LG[1].sh, LG[1].ft] : []));")
rep("body.frustumCulled = false; G.add(body); G.updateMatrixWorld(true); var skel", "body.frustumCulled = false; G.add(body); if (o.ck) { LG.forEach(function (L) { L.sh = new THREE.Bone(); L.ft = new THREE.Bone(); L.sh.position.set(L.kn[0], L.kn[1], L.kn[2]); L.ft.position.set(L.an[0], L.an[1], L.an[2]); G.add(L.sh); G.add(L.ft); }); var q0 = new THREE.Vector3(), q1 = new THREE.Vector3(), q2 = new THREE.Vector3();\n        /* one foot: press 0..1 tips it about the heel, side moves it over to another pedal, up lifts it; knee and shin follow */\n        api.foot = function (i, press, side, lift) { var L = LG[i], hl = L.an[1] - o.floorY - 0.012, a = press * 0.30, c = Math.cos(a), n = Math.sin(a), y = hl * c + 0.022 * n, z = hl * n - 0.022 * c; L.ft.position.set(L.an[0] + side, L.an[1] - hl + y + lift, L.an[2] + 0.022 + z); L.ft.rotation.set(a - lift * 2.0, 0, 0); q0.set(L.an[0] - L.kn[0], L.an[1] - L.kn[1], L.an[2] - L.kn[2]).normalize(); q1.copy(L.ft.position); q1.x -= L.kn[0]; q1.y -= L.kn[1]; q1.z -= L.kn[2]; q1.normalize(); L.sh.quaternion.setFromUnitVectors(q0, q1); }; } G.updateMatrixWorld(true); var skel")
# body and hands
rep("      lean = lean || 0; if (bod === undefined) bod = ang;", "      lean = lean || 0; if (bod === undefined) bod = ang; if (o.ck) { bod = 1.06 * Math.tanh(bod / 1.06); if (o.hshift && lastH <= 0) HK = api.sh ? o.hshift : o.hbrake; }")
rep("- lean * 0.045; CH.rotation.x = Math.abs(bod) * 0.030;", "- lean * (o.ck ? 0.060 : 0.045); CH.rotation.x = Math.abs(bod) * 0.030 + (api.bp || 0); CH.position.y = hip.y + (api.by || 0);")
rep("HB.y - Math.abs(bod) * 0.006, HB.z + Math.abs(bod) * 0.010);", "HB.y - Math.abs(bod) * 0.006 + (api.by || 0), HB.z + Math.abs(bod) * 0.010 + (api.bp || 0) * (HB.y - hip.y));")
rep("var R = A[ai], up = R.s * Math.sin(ang), dv;", "var R = A[ai], ah = ang + (R.off || 0), up = R.s * Math.sin(ah), dv; if (R.g0) R.h.position.copy(R.gp);")
rep("if (LIVE) { Eh.set(0, 0, 0); HD.mix(", "if (LIVE) { Eh.set(0, 0, R.off || 0); HD.mix(")
rep("Pv.set(R.s * Math.cos(ang * 0.50), 0.25 + R.s * Math.sin(ang * 0.50), 0);", "Pv.set(R.s * Math.cos(ah * 0.50), 0.25 + R.s * Math.sin(ah * 0.50), 0);")
rep("    if (K.hbrake) { d.hS = on && !d.hO", "    if (K.ckm) TGKCk.drive(d, K, sim, dt, race, { thr: !!(lastBits & B.THR), brk: !!(lastBits & B.BRK), hb: on, P: simPowertrain(), rig: null });\n    if (d.sh) { T = d.hT; L = d.hL; } else if (K.hbrake) { d.hS = on && !d.hO")
rep("      if (S.q[0] !== q1 || S.q[1] !== q2 || S.t !== off || S.op !== op) {", "      if (d.arms[i].off && Math.abs(d.arms[i].off) > 0.25) q1 = q2 = 0; if (d.arms[i].lf) op = Math.max(op, d.arms[i].lf);\n      if (S.q[0] !== q1 || S.q[1] !== q2 || S.t !== off || S.op !== op) {")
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
rep("if (!(u in nm.userData)) nm.userData[u] = cm0.userData[u]; });", "if (!(u in nm.userData) && u !== 'near9' && u !== 'wheel9' && u !== 'hshift' && u !== 'ckm') nm.userData[u] = cm0.userData[u]; });")       # a repainted cabin kept the old one's list of hidden parts
rep("    bow(AT); bow(RT); if (m.lite", "    if (CK) { root.userData.ckm = CK.mode; CK.boots(AB, AT, rc); } bow(AT); bow(RT); if (m.lite")
# the wiper: a real flat blade (rubber lip, sprung beam with its spoiler, clip), a cast arm with its spring housing, and a capped pivot. Same one mesh, one material, same movement
i = s.index("    /* blade (stations along the glass), arm and hub: one small mesh */"); j = s.index("    X.pose(Sm); gm.parent.add(X.root);", i); N[0] += 1
s = s[:i] + open(R + '/assets/cockpit/wiper.js', encoding='utf8').read() + s[j:]
if not LIVE:
    # staff page: kept out of search, own copy of this device's settings, nothing sent or saved; opens in the Bastion
    hd = open(R + '/staff-smooth.html', encoding='utf8').read(); hd = hd[hd.index('<meta name="robots"'):hd.index('</script>') + 9]
    for a9, b9 in (('STAFF TEST: smooth racing. Nothing is saved', 'STAFF: new cockpits. Nothing is saved'),): 
        if hd.count(a9) != 1: sys.exit('STOP: staff head')
        hd = hd.replace(a9, b9)
    import re
    ks = set(re.findall(r"tgk\.staff\w+", hd)); assert len(ks) == 1, ks; hd = hd.replace(ks.pop(), 'tgk.staffCockpitGT')
    k9 = "if (ss) m = ss;"; assert hd.count(k9) == 1, 'keep'
    hd = hd.replace(k9, k9 + " else { var g9 = null; try { g9 = JSON.parse(m['tgk.garage'] || 'null'); } catch (e) { } if (!g9 || typeof g9 !== 'object') g9 = {}; g9.car = 'bastion'; m['tgk.garage'] = JSON.stringify(g9); m['tgk.cam2'] = 'cockpit'; }")
    rep("var UNLOCK_ALL = /[?&]unlockall\\b/.test(location.search);", "var UNLOCK_ALL = true;")       # every part can be tried here, so the interior colors can too
    if RALLY:       # the staff page drives a stage of its own (?stage=pine, alps, desert, farm, rain, coast or climb) and never asks or tells the server
        rep("return 'rally.html?stage=' + st", "return 'staff-cockpit-rally.html?stage=' + st"); rep("test: staff && Q.get('test') === '1' }", "test: true }"); rep("var staff = !!(sess && sess.token && sess.exp > now && sess.staff === true), K", "var staff = true, K")
    rep('<head><script id="tgkBars">', '<head>' + hd + '<script id="tgkBars">')
open(R + '/' + OUT, 'w', encoding='utf8').write(s); print(OUT, N[0], 'places', len(s), hashlib.sha1(s.encode()).hexdigest()[:10])
