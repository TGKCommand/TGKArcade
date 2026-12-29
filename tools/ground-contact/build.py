#!/usr/bin/env python3
"""TIRES ON THE GROUND YOU SEE (looks only). patch(html) -> html; the simulation text must come out unchanged. usage: build.py in.html out.html"""
import pathlib, sys, re
here = pathlib.Path(__file__).resolve().parent
def core(s): return [m.group(0) for m in re.finditer(r'<script>.*?</script>', s, re.S) if 'function generateTrackAt(' in m.group(0)]
def patch(s):
    c0 = core(s); assert c0
    def one(a, b, c=1):
        nonlocal s
        assert s.count(a) == c, (s.count(a), a[:170]); s = s.replace(a, b)
    one("  function wheelPlane(car, X, Z, yaw, hint) {", (here / 'ground.js').read_text() + "  function wheelPlane(car, X, Z, yaw, hint) {")
    # the gravel was drawn nudged toward the eye, more the flatter it is seen, so it was painted over the foot of a tire standing on it: a fixed, tiny nudge is enough
    a = s.index("  function edgeLip3(THREE, track, low) {"); b = s.index("name = 'edgeLip'", a) if "name = 'edgeLip'" in s[a:a + 9000] else s.index("lip3", a); e = s[a:b]; assert e.count("polygonOffsetFactor = -6; ") == 1 and e.count("polygonOffsetUnits = -6;") == 1
    s = s[:a] + e.replace("polygonOffsetFactor = -6; ", "polygonOffsetFactor = 0; ").replace("polygonOffsetUnits = -6;", "polygonOffsetUnits = -14;") + s[b:]
    one("gcol.getHex(), low); mat.polygonOffset = true; mat.polygonOffsetFactor = -3; mat.polygonOffsetUnits = -3;", "gcol.getHex(), low); mat.polygonOffset = true; mat.polygonOffsetFactor = 0; mat.polygonOffsetUnits = -8;")
    # the gravel sheets get a name, so they can be told from other see-through things
    one("var m = new THREE.Mesh(geo, mat); m.receiveShadow = true; if (SURF3 && V2) { mat.transparent = true;", "var m = new THREE.Mesh(geo, mat); m.name = 'runoff'; m.receiveShadow = true; if (SURF3 && V2) { mat.transparent = true;")
    one("    var onWheels = atRest || (s.grounded && !s.rolled), W4 =", "    drawnWheels(c, vx, vz, vyaw, atRest ? -1 : s.idx, dt, atRest); var onWheels = atRest || (s.grounded && !s.rolled), W4 =")
    one("gq = glowGroundY(X + lx * cy + lz * sy, Z - lx * sy + lz * cy, hn, true); G.push(gq);", "gq = glowGroundY(X + lx * cy + lz * sy, Z - lx * sy + lz * cy, hn, true) + (H[i].userData.dO || 0); G.push(gq);")
    one("if (_w4.h > 0.25) _w4.h = 0.25; else if (_w4.h < -0.25) _w4.h = -0.25;", "var wL = 0.25, wM = car._dM || 0; if (_w4.h > wL + wM) _w4.h = wL + wM; else if (_w4.h < wM - wL) _w4.h = wM - wL;")
    one("wy = g.position.y + y2, gy = glowGroundY(wx, wz, hint < 0 ? undefined : hint);", "wy = g.position.y + y2, gy = glowGroundY(wx, wz, hint < 0 ? undefined : hint) + (h.userData.dO || 0);")
    # the body is kept clear of the same ground
    one("BA_Z[zi] * cy9, hint) - 0.010 - g.position.y;", "BA_Z[zi] * cy9, hint) + (c._dM || 0) - 0.010 - g.position.y;")
    one("g.position.z - w[1] * sy9 + w[3] * cy9, hint) - 0.010 - g.position.y + BODY_GAP - w[2]);", "g.position.z - w[1] * sy9 + w[3] * cy9, hint) + (c._dM || 0) - 0.010 - g.position.y + BODY_GAP - w[2]);")
    # each tire stands on the middle of its tread and is pressed flat by the weight on it (it used to balance on its inner edge, the rest of the tread in the air)
    one("{ var aX = cr * cy + sr * sp * sy, aY = sr * cp, aZ = -cr * sy + sr * sp * cy, na = nX * aX + nY * aY + nZ * aZ; rT = (rT * Math.sqrt(Math.max(0, 1 - na * na)) + 0.115 * Math.abs(na)) / nY; }", "{ var rq = rr + h.rotation.z, cq = Math.cos(rq), sq = Math.sin(rq), aX = cq * cy + sq * sp * sy, aY = sq * cp, aZ = -cq * sy + sq * sp * cy, na = nX * aX + nY * aY + nZ * aZ; rT = (rT * Math.sqrt(Math.max(0, 1 - na * na)) + Math.max(0, 0.138 * Math.abs(na) - 0.016) - (snap ? 0.010 : 0.010 + 0.016 * C.clamp(had / 0.07, 0, 1))) / nY; }")
    one("want = want < SEAT_DROOP ? SEAT_DROOP : want; if (RM) over", "want = want < SEAT_DROOP ? SEAT_DROOP : want; if (RM) over")
    one("track.ax === true ? -0.08 : SEAT_DROOP * 0.8;", "track.ax === true ? -0.08 : track.rally ? -0.16 : -0.12;")
    one("Math.max(SEAT_DROOP, want - (want", "Math.max(SEAT_DROOP, want - (want")
    one("car.frontPivots[0].rotation.y : 0, true, state === 'menu'); }\n    if (car.wfit && car.wfit.upd) car.wfit.upd();", "car.frontPivots[0].rotation.y : 0, true, state === 'menu'); armsAt(car, h, i); }\n    if (car.wfit && car.wfit.upd) car.wfit.upd();")
    one("    if (carObj._rc16 !== undefined && carObj._rc16 !== sim.recoveries) snapshot();\n", "    try { gndStep(state === 'racing' && sim.phase === 'racing' ? 4 : 12); } catch (eGn) { window.__gndErr = String(eGn && eGn.stack || eGn); GND.ready = false; GND.L = []; }\n    if (carObj._rc16 !== undefined && carObj._rc16 !== sim.recoveries) snapshot();\n")
    # steep, rough ground: the body settles onto its four tires, so none of them hangs in the air or sinks in
    one("    /* BUMP STOPS (Jon, 2026-12-24", "    if (onGround && !tumbling && !snap && settleBody(car, hint, dt, shz)) { pr = b.rotation.x; rr = b.rotation.z; cp = Math.cos(pr); sp = Math.sin(pr); cr = Math.cos(rr); sr = Math.sin(rr); uy = cr * cp; }\n    /* BUMP STOPS (Jon, 2026-12-24")
    # the drawn arms: the knuckle leans with the wheel, so every arm keeps its length
    one("    function hubPt(hx, hy, hz, d, s, a3) { var lx = -s * a3[0], lz = a3[2], c = Math.cos(d), sn = Math.sin(d); return [hx + lx * c + lz * sn, hy + a3[1], hz - lx * sn + lz * c]; }", """    var PHI = 0;
    function hubPt(hx, hy, hz, d, s, a3) { var cf = Math.cos(PHI), sf = Math.sin(PHI), lx = -s * (a3[0] * cf + a3[1] * sf), ly = a3[1] * cf - a3[0] * sf, lz = a3[2], c = Math.cos(d), sn = Math.sin(d); return [hx + lx * c + lz * sn, hy + ly, hz - lx * sn + lz * c]; }
    /** where two arms of fixed length put the wheel when it has risen by t: [lean in at the top (rad), outward shift (m)]. Solved once per centimeter and remembered */
    function geo(S, rear, hx, t) { var K = rear ? 'gr' : 'gf', T = S[K], a, i, n = 45; if (!T || Math.abs(T.hx - hx) > 0.03) { a = rear ? S.cfg.rear : S.cfg.front; T = S[K] = { hx: hx, v: [] }; var mid = function (q) { return Array.isArray(q[0]) ? [(q[0][0] + q[1][0]) / 2, (q[0][1] + q[1][1]) / 2] : [q[0], q[1]]; }, L = mid(a.lowIn), U = mid(a.upIn), lb = a.lowBJ, ub = a.upBJ, len = function (P, x, y) { return Math.hypot(x - P[0], y - P[1]); }, l0 = len(L, hx - lb[0], lb[1]), u0 = len(U, hx - ub[0], ub[1]);
        var err = function (P, b, f, dx, h, l) { return len(P, hx + dx - (b[0] * Math.cos(f) + b[1] * Math.sin(f)), h + b[1] * Math.cos(f) - b[0] * Math.sin(f)) - l; };
        for (i = 0; i < n; i++) { var h = (i - 24) * 0.01, f = 0, dx = 0, k; for (k = 0; k < 8; k++) { var e1 = err(L, lb, f, dx, h, l0), e2 = err(U, ub, f, dx, h, u0), q = 1e-4, a1 = (err(L, lb, f + q, dx, h, l0) - e1) / q, b1 = (err(L, lb, f, dx + q, h, l0) - e1) / q, a2 = (err(U, ub, f + q, dx, h, u0) - e2) / q, b2 = (err(U, ub, f, dx + q, h, u0) - e2) / q, D = a1 * b2 - a2 * b1; if (Math.abs(D) < 1e-6) break; f -= (e1 * b2 - e2 * b1) / D; dx -= (a1 * e2 - a2 * e1) / D; }
          T.v.push(isFinite(f) && isFinite(dx) && Math.abs(f) < 0.25 && Math.abs(dx) < 0.09 ? [f, dx] : null); } for (i = 23; i >= 0; i--) if (!T.v[i]) T.v[i] = T.v[i + 1]; for (i = 25; i < n; i++) if (!T.v[i]) T.v[i] = T.v[i - 1]; }
      var p = Math.max(0, Math.min(n - 1.001, t * 100 + 24)), j = p | 0, w = p - j; return T.v[j] ? [T.v[j][0] * (1 - w) + T.v[j + 1][0] * w, T.v[j][1] * (1 - w) + T.v[j + 1][1] * w] : null; }
    if (typeof window !== 'undefined') window.TGKSuspGeo = geo;""")
    one("hy = h.position.y, hz = h.position.z, d = front ? piv[i].rotation.y : 0, hy0 = S.hy0[i];", "hy = h.position.y, hz = h.position.z, d = front ? piv[i].rotation.y : 0, hy0 = S.hy0[i]; PHI = h.userData.phi || 0;")
    assert core(s) == c0, 'the simulation changed'
    return s
if __name__ == '__main__':
    s = pathlib.Path(sys.argv[1]).read_text(encoding='utf-8'); o = patch(s); pathlib.Path(sys.argv[2]).write_text(o, encoding='utf-8'); print(sys.argv[2], len(s), '->', len(o))
