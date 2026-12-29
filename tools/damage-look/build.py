#!/usr/bin/env python3
"""DAMAGE AND CAMERAS (looks only). patch(html) -> html. The simulation text must come out unchanged.
usage: build.py in.html out.html"""
import pathlib, sys, re
here = pathlib.Path(__file__).resolve().parent
def core(s):
    L = [m.group(0) for m in re.finditer(r'<script>.*?</script>', s, re.S) if 'function generateTrackAt(' in m.group(0)]; return L
def patch(s):
    c0 = core(s); assert c0
    def one(a, b, c=1):
        nonlocal s
        assert s.count(a) == c, (s.count(a), a[:160]); s = s.replace(a, b)
    # ---- 1. the skin
    one("  function applyDents(THREE, carObj, dents) {", (here / 'skin.js').read_text() + "  function applyDents(THREE, carObj, dents) {")
    one("c.rc = rc; carObj._ctx4 = c;", "c.rc = rc; carObj._ctx4 = c; if (carObj === (window.__dmgCar || null)) dmgSkinSet(THREE, carObj, c);")
    one("dmgWarm: dmgWarm,", "dmgWarm: dmgWarm, dmgSkin: function (T, c) { window.__dmgCar = c; dmgSkin(T, c); if (c && c.dentTargets) dmgSkinSet(T, c, dmgCtx(dmgGeom(c), c._vd || [])); },")
    one("m.userData.pdMat0 = m.material; m.material = m.material.clone();", "m.userData.pdMat0 = m.material; m.material = m.material.clone(); m.material.onBeforeCompile = m.userData.pdMat0.onBeforeCompile; m.material.customProgramCacheKey = m.userData.pdMat0.customProgramCacheKey; m.material.extensions = m.userData.pdMat0.extensions; if (m.userData.pdMat0.defines) m.material.defines = Object.assign({}, m.userData.pdMat0.defines);       /* (the copy keeps its livery, finish and damage skin) */")
    # ---- 2. sheet metal, not pillows: flat facets that meet in sharp folds
    one("  function dmgField(c, x, y, z, body, out) {", "  function tri4(t) { t = t - Math.floor(t); return t < 0.5 ? 2 * t : 2 - 2 * t; }\n  function dmgField(c, x, y, z, body, out) {")
    one("cr = Math.sin(z * 17 + d.k * 1.7) * (d.full ? 0.075 : 0.05) * d.m * fd; up = Math.abs(cr) * 0.8 + 0.07 * d.m * f; push += cr * 0.35;", "cr = (tri4(z * 2.35 + x * 0.42 + y * 0.6 + d.k * 0.37) - 0.5) * (d.full ? 0.085 : 0.05) * d.m * fd; up = cr * 0.55 + 0.045 * d.m * f; push += cr * 0.35;")
    one("var w1 = Math.abs(Math.sin(x * 5.3 + y * 6.1 + d.k * 2.3)), w2 = Math.abs(Math.sin(x * 11.7 - y * 9.3 + z * 4 + d.k)); push += (0.5 - w1) * 0.13 * d.m * fd + (0.5 - w2) * 0.05 * d.m * fd; dx += (w2 - 0.5) * 0.05 * d.m * fd;", "var w1 = tri4(x * 1.45 + y * 1.1 + z * 0.35 + d.k * 0.73), w2 = tri4(x * 2.9 - y * 2.6 + z * 1.2 + d.k * 0.31); push += (0.5 - w1) * 0.105 * d.m * fd + (0.5 - w2) * 0.050 * d.m * fd; dx += (w2 - 0.5) * 0.035 * d.m * fd; dy += (w2 - 0.5) * 0.030 * d.m * fd;")
    one("cr = Math.sin(x * 11.3 + y * 9.1 + d.k * 2.1) * Math.sin(z * 9.7 - y * 6.3) * 0.045 * d.m * fd; up = 0.09 * d.m * f + Math.abs(cr) * 0.5; push += cr;", "cr = ((tri4(z * 1.7 + y * 1.3 + d.k * 0.61) - 0.5) * 0.055 + (tri4(z * 3.1 - y * 2.7 + d.k * 0.17) - 0.5) * 0.028) * d.m * fd; up = 0.05 * d.m * f; push += cr;")
    # the glasshouse is the stiff part of a car: a door caves in under the window line, the pillars and the roof rail stay
    one("      push = Math.min(push, d.lat ? 0.17 + 0.05 * d.m : 0.44);", "      if (y > g.belt - 0.20 && z < g.gz1 + 0.10 && z > g.gz0 - 0.10) { var st9 = 1 - 0.92 * _ss(g.belt - 0.20, g.belt + 0.03, y); push *= st9; up *= st9; }\n      push = Math.min(push, d.lat ? 0.17 + 0.05 * d.m : 0.44);")
    one("var tent = u > 0 && u < 1 ? Math.pow(Math.sin(u * Math.PI), 1.6) : 0;", "var u0 = 0.52 + 0.10 * x * (c.fx > 0 ? 1 : -1), tent = u > 0 && u < 1 ? Math.pow(u < u0 ? u / u0 : (1 - u) / (1 - u0), 1.35) : 0;       /* it folds along one line across, where a hood is made to fold */")
    # ---- 3. inside the car: only the door cards give way. Pillars, dash and cage stay where they are and keep their own shading (new shading turned the whole cabin black)
    one("if (o3[0] || o3[1] || o3[2]) { cm = true; var hl =", "if (P.src === 'cabin' && !(rc && Wp[i + 1] > g.belt - 0.03)) { var wC = _ss(g.W - 0.36, g.W - 0.22, Math.abs(Wp[i])) * (1 - _ss(g.belt - 0.10, g.belt - 0.01, Wp[i + 1])); o3[0] *= wC; o3[1] *= wC; o3[2] *= wC; }\n          if (o3[0] || o3[1] || o3[2]) { cm = true; var hl =")
    one("P.own.attributes.position.needsUpdate = true; P.own.computeVertexNormals();", "P.own.attributes.position.needsUpdate = true; if (P.src !== 'cabin') P.own.computeVertexNormals();")
    # shading worked out from the bend itself, point by point, so a bent panel stays one smooth sheet with folds in it (it used to be shaded triangle by triangle and looked like a mosaic up close)
    one("  function flatN4(p) {", """  var _t9 = [0, 0, 0], _u9 = [0, 0, 0];
  function bendN(c, x, y, z, nx, ny, nz, body, d, out) { var ax = Math.abs(ny) < 0.8 ? 0 : 1, e = 0.018, ux = ax ? 0 : nz, uy = ax ? -nz : 0, uz = ax ? ny : -nx, l = Math.sqrt(ux * ux + uy * uy + uz * uz) || 1; ux /= l; uy /= l; uz /= l; var vx = ny * uz - nz * uy, vy = nz * ux - nx * uz, vz = nx * uy - ny * ux;
    dmgField(c, x + ux * e, y + uy * e, z + uz * e, body, _t9); dmgField(c, x + vx * e, y + vy * e, z + vz * e, body, _u9); var ax1 = ux * e + _t9[0] - d[0], ay1 = uy * e + _t9[1] - d[1], az1 = uz * e + _t9[2] - d[2], bx1 = vx * e + _u9[0] - d[0], by1 = vy * e + _u9[1] - d[1], bz1 = vz * e + _u9[2] - d[2], px = ay1 * bz1 - az1 * by1, py = az1 * bx1 - ax1 * bz1, pz = ax1 * by1 - ay1 * bx1, q = Math.sqrt(px * px + py * py + pz * pz);
    if (q < 1e-9 || px * nx + py * ny + pz * nz < -0.2 * q) { out[0] = nx; out[1] = ny; out[2] = nz; return; } out[0] = px / q; out[1] = py / q; out[2] = pz / q; }
  function flatN4(p) {""")
    one("} } else { var sp = new Float32Array(tl.length * 9);", "} } else if (T.kind === 'paint' && T.nOrig.length === n) { var bn = [0, 0, 0], d9 = [0, 0, 0], O9 = T.nOrig; for (r9 = 0; r9 < tl.length; r9++) { if (r9 % 700 === 699 && lite4) yield 1; for (k9 = 0; k9 < 9; k9 += 3) { var w9 = tl[r9] + k9; d9[0] = pos[w9] - o[w9]; d9[1] = pos[w9 + 1] - o[w9 + 1]; d9[2] = pos[w9 + 2] - o[w9 + 2]; bendN(c, o[w9], o[w9 + 1], o[w9 + 2], O9[w9], O9[w9 + 1], O9[w9 + 2], body, d9, bn); N[w9] = bn[0]; N[w9 + 1] = bn[1]; N[w9 + 2] = bn[2]; } } } else { var sp = new Float32Array(tl.length * 9);")
    one("if (P.src !== 'cabin') P.own.computeVertexNormals();", "if (P.src !== 'cabin') partN(P, c);")
    one("      var partOne = function (P) {", """      var partN = function (P, c) { var a0 = P.g0.attributes.normal, a1 = P.own.attributes.normal, M = P.M, Mi = P.Mi, bn = [0, 0, 0], d9 = [0, 0, 0], src = P.g0.attributes.position.array, dst = P.own.attributes.position.array, ci, i; if (!a0 || !a1 || a0.itemSize !== 3 || P.wing || !a0.array || a0.array.length !== src.length || window.__dmgLite && P.g0.index) { P.own.computeVertexNormals(); return; }
        if (window.__dmgLite) { var tl = []; for (i = 0; i < src.length; i += 9) for (var k = 0; k < 9; k++) if (dst[i + k] !== src[i + k]) { tl.push(i); break; } a1.array.set(a0.array); turnN4(dst, src, a0.array, a1.array, tl); a1.needsUpdate = true; return; }
        var A = a0.array, B = a1.array; for (ci = 0; ci < P.nC; ci++) for (i = ci * 768; i < Math.min(src.length, ci * 768 + 768); i += 3) { var nx = A[i], ny = A[i + 1], nz = A[i + 2]; if (!P.dirty[ci]) { B[i] = nx; B[i + 1] = ny; B[i + 2] = nz; continue; } var ex = dst[i] - src[i], ey = dst[i + 1] - src[i + 1], ez = dst[i + 2] - src[i + 2]; if (!ex && !ey && !ez) { B[i] = nx; B[i + 1] = ny; B[i + 2] = nz; continue; }
          dmgField(c, P.W[i], P.W[i + 1], P.W[i + 2], true, d9); var fx = M[0] * nx + M[4] * ny + M[8] * nz, fy = M[1] * nx + M[5] * ny + M[9] * nz, fz = M[2] * nx + M[6] * ny + M[10] * nz, l = Math.sqrt(fx * fx + fy * fy + fz * fz) || 1; bendN(c, P.W[i], P.W[i + 1], P.W[i + 2], fx / l, fy / l, fz / l, true, d9, bn);
          var gx = Mi[0] * bn[0] + Mi[3] * bn[1] + Mi[6] * bn[2], gy = Mi[1] * bn[0] + Mi[4] * bn[1] + Mi[7] * bn[2], gz = Mi[2] * bn[0] + Mi[5] * bn[1] + Mi[8] * bn[2]; l = Math.sqrt(gx * gx + gy * gy + gz * gz) || 1; B[i] = gx / l; B[i + 1] = gy / l; B[i + 2] = gz / l; }
        a1.needsUpdate = true; };
      var partOne = function (P) {""")
    # ---- 4. laminated glass
    i = s.index("  function cxCrack(sideX) {"); j = s.index("  function cxSplitterOff()", i); assert 1500 < j - i < 4500
    s = s[:i] + "  function cxCrack(sideX) { if (CX.crack || CX.shat || !cxFrame()) return; cxWeb(sideX, 1); }\n" + s[j:]
    i = s.index("  var CX_WEB = null;\n  function cxWebTex()"); j = s.index("  /* a side skirt torn loose", i); assert 3000 < j - i < 9000
    s = s[:i] + (here / 'glass.js').read_text() + s[j:]
    one("web: new THREE.MeshBasicMaterial({ map: cxWebTex(), transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 })", "web: cxGlassMatl(2), web1: cxGlassMatl(1)")
    one("o[i] = (o[i] < 0 ? -1 : 1) * (bx.xa - 0.15); o[i + 1] = bx.y0 - 0.1; } }", "o[i] = (o[i] < 0 ? -1 : 1) * (lim - 0.02); } } if (hit && !T.geo.index) for (i = 0; i < mv4.length; i += 3) if (mv4[i] && mv4[i + 1] && mv4[i + 2]) for (var q9 = 3; q9 < 9; q9++) o[i * 3 + q9] = o[i * 3 + q9 % 3];       /* gone, with nothing folded into the cabin */")
    # ---- 5. cameras
    s = cams(s)
    # skin on whenever the player's car is dressed
    one("trimCars(); carObj = cached || W.buildCar(THREE, qName, id); applyPaint();", "trimCars(); carObj = cached || W.buildCar(THREE, qName, id); applyPaint();")
    m = re.search(r"  function applyGarage\(([^)]*)\) \{", s); assert m
    s = s[:m.start()] + "  function applyGarage(" + m.group(1) + ") { try { return applyGarage0.apply(this, arguments); } finally { try { if (carObj) W.dmgSkin(THREE, carObj); } catch (eDs) { window.__dskErr = String(eDs && eDs.stack || eDs); } } }\n  function applyGarage0(" + m.group(1) + ") {" + s[m.end():]
    assert core(s) == c0, 'the simulation changed'
    return s
def cams(s):
    def one(a, b, c=1):
        nonlocal s
        assert s.count(a) == c, (s.count(a), a[:160]); s = s.replace(a, b)
    rally = 'function ckClear()' in s
    if not rally:       # the second driver's view, as Rally has it
        src = (here.parents[0] / 'rally-v1/build_v1.py').read_text(); a = src.index('one("  function camId() { return (CAMS[camMode].rv'); b = src.index("one(\"if (!rv) store.set('tgk.cam2'", a); ns = {'one': one}; exec(src[a:b], ns)
        one("{ id: 'cockpit', n: 'Cockpit' }, ", "{ id: 'cockpit', n: 'Cockpit' }, { id: 'clear', n: 'Dash' }, ")
        one("if (!rv) store.set('tgk.cam2', camId());", "if (!rv) store.set('tgk.cam2', ckClear() ? 'clear' : camId());")
        one("F[1] = J[1] + 0.085; sph('met', 0.0085,", "F[1] = J[1] + 0.085; root.userData.mirBox = [mX, mY, zc, w * 0.62, F[1] + 0.016, F[2] + 0.022]; sph('met', 0.0085,")
        one("  function cockFov() { return camera.aspect >= 1 ? 57 :", "  function ckr() { return ckClear() && camera.aspect >= 1; }\n  function cockFov() { return ckr() ? 74 : camera.aspect >= 1 ? 57 :")
        one("pit = (camera.aspect >= 1 ? 0.150 :", "pit = (ckClear() ? 0.10 : camera.aspect >= 1 ? 0.150 :")
        one(": cockpitRig().userData.eye, tgt =", ": (function (q) { mirFold(ckClear()); return ckClear() ? dashEye() || q : q; })(cockpitRig().userData.eye), tgt =")
    else:
        one("{ id: 'clear', n: 'Clear cockpit' }", "{ id: 'clear', n: 'Dash' }")
        one("fov: 62, pit: 0.05,", "fov: 74, pit: 0.10,")
        one("pit = (ckr() ? CKR.pit :", "pit = (ckClear() ? CKR.pit :")
        one("return ckClear() ? [q[0] + CKR.mid, q[1] + (ckr() ? CKR.up : 0), q[2] + CKR.fwd] : q; }", "return ckClear() ? dashEye() || q : q; }")
    one("return [eye[0] * 0.75, eye[1] - 30 * Math.tan(pit), eye[2] + 30]; }", "return [eye[0] * (ckClear() ? 1 : 0.75), eye[1] - 30 * Math.tan(ckClear() ? 0.10 : pit), eye[2] + 30]; }")
    one("cid0 === 'cockpit' ? 0.07 : 0.6;", "cid0 === 'cockpit' ? (ckClear() ? 0.035 : 0.07) : 0.6;")
    # where the hood really is on this car, and where the glass is above its dash
    one("for (var pq = o.parent; pq; pq = pq.parent) if (pq.name === 'garageRack') return; ms.push(o); });", "for (var pq = o.parent; pq; pq = pq.parent) if (pq.name === 'garageRack' || !pq.visible && pq !== carObj.group) return; ms.push(o); });")
    one("return (carObj.camProf = { roofY: roofY,", (here / 'cams.js').read_text().split('//SPLIT')[0].strip() + "\n    return (carObj.camProf = { hoodEye: hoodEye, roofY: roofY,")
    one("  function camProfile() {", (here / 'cams.js').read_text().split('//SPLIT')[1].strip('\n') + "\n  function camProfile() {")
    one("eye = cid === 'hood' ? [0, P.hoodY + 0.34, P.hoodZ + 0.10] :", "eye = cid === 'hood' ? P.hoodEye : cid === 'bumper' ? [0, 0.60, P.front + 0.20] :")
    one("tgt = cid === 'hood' ? [0, P.hoodY + 0.16, P.hoodZ + 30] :", "tgt = cid === 'hood' ? [0, eye[1] - 0.18, eye[2] + 30] : cid === 'bumper' ? [0, eye[1] + 0.30, eye[2] + 24] :")
    # a crash never changes the view: hood and bumper stay on the car while it rolls, as the cockpit does
    one("if ((cid === 'hood' && carObj && !sim.rolled) || (cid === 'cockpit' && carObj)) {", "if (carObj && (cid === 'hood' || cid === 'cockpit' || cid === 'bumper' && (sim.rolled || sim.rb || cam.rollK > 0.01))) {")
    one("((cid === 'cockpit' && sim.rolled ? 1 : 0) - (cam.rollK || 0))", "(((sim.rolled || sim.rb) ? 1 : 0) - (cam.rollK || 0))")
    one("var tf = cid === 'hood' ? 70 +", "var tf = cid !== 'cockpit' ? (cid === 'hood' ? 70 : 74) +")
    one("var bx = v.x + fx * 2.55, bz = v.z + fz * 2.55,", "var bF = carObj ? camProfile().front + 0.20 : 2.55, bx = v.x + fx * bF, bz = v.z + fz * bF,")
    # chase: while the car tumbles the camera keeps its line, distance and aim; afterwards it comes round slowly
    one("if (tb4) tgtYaw = speed > 4 && cam.init ? cam.yaw + angDiff(velYaw, cam.yaw) * 0.6 : cam.init ? cam.yaw : tgtYaw;", "if (tb4) tgtYaw = cam.init ? cam.yaw : tgtYaw;")
    one("cam.yaw += angDiff(tgtYaw, cam.yaw) * (1 - Math.exp(-5.5 * dt));", "cam.yaw += angDiff(tgtYaw, cam.yaw) * (1 - Math.exp(-5.5 * (1 - 0.8 * (cam.tb || 0)) * dt));")
    one("Math.sin(cam.yaw) * lt * 0.25, lfz", "Math.sin(cam.yaw) * lt, lfz"); one("Math.cos(cam.yaw) * lt * 0.25; placeCamera", "Math.cos(cam.yaw) * lt; placeCamera")
    one("(close ? 0.85 : 1.15) * (1 - 0.6 * lt)", "(close ? 0.85 : 1.15)")
    one("cam.shake = Math.min(4.5, cam.shake + mag * 0.19);", "cam.shake = Math.min(1.1, Math.max(cam.shake, mag * 0.05));       /* a jolt, not a jump of the picture */")
    return s
if __name__ == '__main__':
    s = pathlib.Path(sys.argv[1]).read_text(encoding='utf-8'); o = patch(s); pathlib.Path(sys.argv[2]).write_text(o, encoding='utf-8'); print(sys.argv[2], len(s), '->', len(o))
