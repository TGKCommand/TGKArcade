#!/usr/bin/env python3
"""TV replay camera in Rally: it did not know where the trees were.

The TV camera picks its places with a map of everything solid (tvGridStart / tvGridStep). Rally's forest is not in the
scene as ordinary instances: distant trees are cards drawn from two attributes (rwTreesFar) and near ones are put into
rwTreeNear around the car each picture. Neither reached the map, so a camera could stand deep in the woods.
Now every tree goes into the map, with the outline of its own 3D shape (a thin trunk, a crown on top).

Drawing only: replays, TV broadcast view. No driving, no scoring, no stored run is touched.
Usage: patch.py rally.html"""
import sys
f = sys.argv[1]; s = open(f, encoding='utf8').read()
def rep(a, b):
    global s
    assert s.count(a) == 1, (s.count(a), a[:80]); s = s.replace(a, b)
if 'tvTrees' in s: sys.exit('already there')
# 1. the list of trees, taken once when the map is started
rep("TV.job = { L: L, m: 0, t: 0 };", "TV.job = { L: L.filter(function (o) { return o.name !== 'rwTreesFar'; }), m: 0, t: 0, W: L.filter(function (o) { return o.name === 'rwTreesFar'; }), w: 0, wt: 0 };")
# 2. the trees themselves, before the rest of the scene (a side camera is only allowed when the map is complete)
rep("  function tvGridStep(ms) {\n", """  /** Rally's forest: its trees are drawn from attributes, not as instances. True when all are in the map */
  function tvTrees(J, G, put, end) {
    var nm = world && world._rw && world._rw.nm, c = G.c, nx = G.nx, nz = G.nz, i, x, z; if (!nm) return true;
    if (!J.B) J.B = nm.map(function (m) { var P = m.geometry.attributes.position, lo = 1e9, hi = -1e9, Q = [[], [], [], [], [], []], R = [], k; for (k = 0; k < P.count; k++) { lo = Math.min(lo, P.getY(k)); hi = Math.max(hi, P.getY(k)); } for (k = 0; k < P.count; k++) Q[Math.max(0, Math.min(5, Math.floor((P.getY(k) - lo) / (hi - lo || 1) * 6)))].push(Math.hypot(P.getX(k), P.getZ(k))); Q.forEach(function (q, n) { q.sort(function (a, b) { return a - b; }); R.push(q.length ? q[Math.floor(q.length * 0.85)] : n ? R[n - 1] : 0); }); return { lo: lo, hi: hi, R: R }; });
    for (; J.w < J.W.length; J.w++, J.wt = 0) {
      var a = J.W[J.w].geometry.attributes, p = a.iP, q = a.iQ; if (!p || !q) continue;
      for (; J.wt < p.count; J.wt++) {
        if ((J.wt & 31) === 31 && !J.wy) { if (performance.now() > end) { J.wy = true; return false; } } J.wy = false;
        var b = J.B[Math.round(q.getY(J.wt))], s = p.getW(J.wt); if (!b || !(s > 0)) continue;
        var cx = (p.getX(J.wt) - G.x0) / c, cz = (p.getZ(J.wt) - G.z0) / c, y0 = p.getY(J.wt) + b.lo * s, h = (b.hi - b.lo) * s; if (h < 0.8 || cx < -6 || cz < -6 || cx > nx + 6 || cz > nz + 6) continue;
        for (i = 0; i < 6; i++) { var r = b.R[i] * s / c, r9 = r + 0.5; for (z = Math.max(0, Math.floor(cz - r)); z <= Math.min(nz - 1, cz + r); z++) for (x = Math.max(0, Math.floor(cx - r)); x <= Math.min(nx - 1, cx + r); x++) if (Math.hypot(x + 0.5 - cx, z + 0.5 - cz) <= r9) put(x + nx * z, y0 + h * i / 6, y0 + h * (i + 1) / 6); }
      }
    }
    return true;
  }
  function tvGridStep(ms) {
""")
rep("    while (J.m < J.L.length) {\n      var o = J.L[J.m], g = o.geometry, P = g.attributes.position, I = g.index;", "    if (!tvTrees(J, G, put, end)) return;\n    while (J.m < J.L.length) {\n      var o = J.L[J.m], g = o.geometry, P = g.attributes.position, I = g.index;")
open(f, 'w', encoding='utf8').write(s)
