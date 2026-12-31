#!/usr/bin/env python3
"""Nothing sticks through the road in or beside a tunnel (2026-12-31, tester: "something clipping through the road").
The ground pieces of the hill over a tunnel (landFill, runoff, tunnelGround) reached into the bore: a green spike up to 2 m tall at the road's edge, rock and grass along the foot of the wall, and a hump up to 0.75 m inside the road's edge just outside a portal.
After the world is built, every triangle of those three that comes out above the road between the walls is taken away; just outside a portal its road-side points are lowered under the road first. Drawing only. Usage: patch.py index.html"""
import sys
f = sys.argv[1]; s = open(f, encoding='utf8', newline='').read()
def rep(a, b):
    global s
    assert s.count(a) == 1, (s.count(a), a[:90]); s = s.replace(a, b)
if 'function tunFoot' in s: sys.exit('already there')
rep("  function loadWorld9(full) {\n", """  /** ground that comes out of the road or through the foot of the wall in a tunnel and at its mouth: taken away (looks only) */
  function tunFoot(root, t) {
    var L = (t && t.tunnels) || [], half = t.width / 2, st = window.__tunFoot = { gone: 0, low: 0 }, p = [0, 0, 0], V = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], id = [0, 0, 0]; if (!L.length) return;
    var where = function (x, y, z, w) { var b = 1e18, k = -1, q, d; for (q = Math.max(1, w.idx - w.hp - 9); q <= Math.min(t.N - 2, w.idx + w.hp + 9); q++) { d = (x - t.X[q]) * (x - t.X[q]) + (z - t.Z[q]) * (z - t.Z[q]); if (d < b) { b = d; k = q; } }
      var la = (x - t.X[k]) * t.TZ[k] - (z - t.Z[k]) * t.TX[k], al = (x - t.X[k]) * t.TX[k] + (z - t.Z[k]) * t.TZ[k], e = al > 0 ? k + 1 : k - 1, f = Math.min(1, Math.abs(al) / (t.ds || C.DS)), dh = function (n) { return t.Y[n] + (t.rd2 ? C.rdDHAt(t, n, 0, Math.max(-half, Math.min(half, la))) : 0); }; if (Math.abs(al) > 4) return null; p[0] = Math.abs(la); p[1] = dh(k) + (dh(e) - dh(k)) * f; p[2] = Math.abs(k - w.idx) > w.hp ? 0 : Math.abs(k - w.idx) > w.hp - 2 ? 2 : 1; return p; };
    root.children.forEach(function (o) { if (!o.isMesh || !/^(landFill|runoff|tunnelGround)$/.test(o.name || '')) return; var g = o.geometry, P = g.attributes.position, I = g.index, T = (I ? I.count : P.count) / 3, n, i, a, b, hit = false, ro = o.name === 'runoff', tg = o.name === 'tunnelGround';
      for (n = 0; n < T; n++) { for (i = 0; i < 3; i++) { id[i] = I ? I.getX(n * 3 + i) : n * 3 + i; V[i][0] = P.getX(id[i]); V[i][1] = P.getY(id[i]); V[i][2] = P.getZ(id[i]); }
        for (var q = 0; q < L.length; q++) { var w = L[q], cx = (V[0][0] + V[1][0] + V[2][0]) / 3 - t.X[w.idx], cz = (V[0][2] + V[1][2] + V[2][2]) / 3 - t.Z[w.idx], R = (w.hp + 9) * (t.ds || C.DS) + half + 8; if (cx * cx + cz * cz > R * R) continue;
          var r, bad = false, m = Math.min(14, Math.max(3, Math.ceil(Math.max(Math.hypot(V[0][0] - V[1][0], V[0][2] - V[1][2]), Math.hypot(V[1][0] - V[2][0], V[1][2] - V[2][2]), Math.hypot(V[2][0] - V[0][0], V[2][2] - V[0][2])) / 0.45))), out = function () { bad = false; for (a = 0; a <= m && !bad; a++) for (b = 0; a + b <= m; b++) { var u = a / m, v = b / m, c = 1 - u - v, y = V[0][1] * u + V[1][1] * v + V[2][1] * c; r = where(V[0][0] * u + V[1][0] * v + V[2][0] * c, y, V[0][2] * u + V[1][2] * v + V[2][2] * c, w); if (r && r[0] < half + (r[2] ? (tg && r[2] > 1 ? 1.1 : 0.44) : -0.05) && y > r[1] + (r[2] ? 0.02 : 0.05) && y < r[1] + (r[2] ? 5 : 2.5)) { bad = true; break; } } return bad; };
          if (ro) { for (i = 0; i < 3; i++) { r = where(V[i][0], V[i][1], V[i][2], w); if (!r || !r[2]) break; } if (i < 3) continue; }       /* the paved strip outside a portal stays whole */
          if (!out()) continue;
          if (!ro) for (i = 0; i < 3; i++) { r = where(V[i][0], V[i][1], V[i][2], w); if (r && !r[2] && r[0] < half + 0.1 && V[i][1] > r[1] - 0.06) { V[i][1] = r[1] - 0.06; P.setY(id[i], V[i][1]); hit = true; st.low++; } }
          if (out()) { if (I) { I.setX(n * 3 + 1, id[0]); I.setX(n * 3 + 2, id[0]); I.needsUpdate = true; } else for (i = 1; i < 3; i++) P.setXYZ(id[i], V[0][0], V[0][1], V[0][2]); hit = true; st.gone++; } break; } }
      if (hit) P.needsUpdate = true; });
  }
  function loadWorld9(full) {
""")
rep("if (!lite) window.__bioDress(); window.__bioPre", "if (!lite) window.__bioDress(); if (!lite) try { tunFoot(world.root, track); } catch (eTf) { window.__tunFootErr = String(eTf && eTf.stack || eTf); } window.__bioPre")
open(f, 'w', encoding='utf8', newline='').write(s)
