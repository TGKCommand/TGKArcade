#!/usr/bin/env python3
"""(1) Drift clip markers stand on something real: on the ground where there is ground, on the road's edge on a bridge, in a tunnel or beside a drop. The paint follows the slope of the road.
(2) Replay cameras in tunnels: every outside view stays inside the bore with the car, and the TV view gets cameras on the tunnel wall.
Drawing only: nothing in the simulation, the scoring or a stored run. Usage: patch.py index.html"""
import sys
f = sys.argv[1]; s = open(f, encoding='utf8', newline='').read()
def rep(a, b):
    global s
    assert s.count(a) == 1, (s.count(a), a[:90]); s = s.replace(a, b)
if 'tunCam' in s: sys.exit('already there')
# ---- 1. markers
rep("""var post = function (k, side, tall, green) { var q = at(k, side * (half + 0.4)), h = C.terrainH(track, q[0], q[1]), y = ry(k, side * half); posts.push([q[0], h > -1e8 ? Math.max(y - 0.6, Math.min(h, y + 1)) : y, q[1], tall, green]); };""",
"""/* a post stands on the ground that is drawn beside the road (its lowest side, sunk a little). On a bridge, in a tunnel, at a drop or a rock face there is none: it stands on the edge of the road */
    var post = function (k, side, tall, green) { var q = at(k, side * (half + 0.4)), y = ry(k, side * half), works = false, g = 1e9, a; tunnelList(track).concat(gorgeList(track)).forEach(function (w) { if (Math.abs(k - w.idx) <= (w.hp || 11) + 2) works = true; });
      if (!works) for (a = 0; a < 4; a++) { var h = drawnH(track, q[0] + (a - 1.5 > 0 ? 0 : (a ? 0.2 : -0.2)), q[1] + (a - 1.5 > 0 ? (a === 3 ? 0.2 : -0.2) : 0)); if (!(h < g)) continue; g = h; }
      if (works || !(g > y - 0.6 && g < y + 1)) { q = at(k, side * (half - 0.3)); g = ry(k, side * (half - 0.3)) + 0.08; } posts.push([q[0], g - 0.12, q[1], tall, green]); };
    /* the height of the painted road under a point near sample k, following the slope between samples */
    var ryAt = function (k, X, Z, lift) { var u = (X - track.X[k]) * track.TX[k] + (Z - track.Z[k]) * track.TZ[k], n = 0; while (n++ < 4) { if (u < 0 && k > 0) { k--; u = (X - track.X[k]) * track.TX[k] + (Z - track.Z[k]) * track.TZ[k]; } else if (k < N - 2 && u > track.S[k + 1] - track.S[k]) { k++; u = (X - track.X[k]) * track.TX[k] + (Z - track.Z[k]) * track.TZ[k]; } else break; }
      var j = Math.min(N - 1, k + 1), e = Math.max(0, Math.min(1, u / Math.max(0.1, track.S[j] - track.S[k]))), l = (X - track.X[k]) * track.TZ[k] - (Z - track.Z[k]) * track.TX[k], a = ry(k, l); return a + (ry(j, l) - a) * e + lift; };""")
# (nothing is painted past the road's edge: there it hung over the slope)
rep("""l = (X - track.X[x.i0]) * track.TZ[x.i0] - (Z - track.Z[x.i0]) * track.TX[x.i0]; G0.p.push(X, ry(x.i0, l) + lift, Z); });""", """l = (X - track.X[x.i0]) * track.TZ[x.i0] - (Z - track.Z[x.i0]) * track.TX[x.i0], o9 = Math.max(0, Math.abs(l) - half + 0.05) * (l > 0 ? 1 : -1); X -= o9 * track.TZ[x.i0]; Z += o9 * track.TX[x.i0]; G0.p.push(X, ryAt(x.i0, X, Z, lift), Z); });""")
rep("band(x.i0, x.i1, e + x.side * 0.1, e, 0xe11d2a, 0.9, 0.05);", "band(x.i0, x.i1, e - x.side * 0.02, e - x.side * 0.14, 0xe11d2a, 0.9, 0.05);")
# ---- 2. replay cameras
rep("  function groundAt(x, z) { return C.groundAt(track, x, z, undefined, sfTmp).gy; }", """  function groundAt(x, z) { var tg = rv && TUN.on ? tunAt(x, z, TUN.k) : null; return tg && tg.w >= 1 && Math.abs(tg.lat) < track.width / 2 + 12 ? tg.y : C.groundAt(track, x, z, undefined, sfTmp).gy; }
  /* TUNNELS IN A REPLAY (looks only). "The ground" at the side of a tunnel is the top of the hill over it, so the outside cameras climbed onto the mountain or stood in the rock.
     While the replayed car is in a tunnel (and over the last metres before and after it) every outside camera is kept inside the bore: between the walls and under the roof. */
  var TUN = { on: false, k: 0, w: 0 };
  function tunList() { return (track && track.tunnels) || []; }
  /** the road sample nearest to (x, z), looking only near sample k, its place across the road, and how much it is in a tunnel: 1 inside, fading to 0 over 24 m outside the mouth */
  function tunAt(x, z, k) { var L = tunList(), b = 1e18, n = k, q, d, w = 0; if (!L.length) return null; for (q = Math.max(0, k - 30); q <= Math.min(track.N - 1, k + 30); q++) { d = (x - track.X[q]) * (x - track.X[q]) + (z - track.Z[q]) * (z - track.Z[q]); if (d < b) { b = d; n = q; } }
    for (q = 0; q < L.length; q++) { d = Math.abs(n - L[q].idx) - (L[q].hp || 11); w = Math.max(w, d <= 0 ? 1 : 1 - d * (track.ds || C.DS) / 24); } if (!(w > 0)) return null; return { k: n, w: w, y: track.Y[n], lat: (x - track.X[n]) * track.TZ[n] - (z - track.Z[n]) * track.TX[n] }; }
  function tunStep(v) { if (!rv || !tunList().length) { TUN.on = false; TUN.w = 0; return; } TUN.k = C.nearest(track, v.x, v.z); var t = Math.abs(v.y - track.Y[TUN.k]) < 9 ? tunAt(v.x, v.z, TUN.k) : null; TUN.w = t && Math.abs(t.lat) < track.width / 2 + 1 ? t.w : 0; TUN.on = TUN.w > 0 || (TUN.on && !!t); }
  function tunCam(p) { var t = tunAt(p[0], p[2], TUN.k), w = Math.max(TUN.w, t ? t.w : 0); if (!(w > 0)) return; w = w * w * (3 - 2 * w); if (!t) { t = { k: C.nearest(track, p[0], p[2]) }; t.y = track.Y[t.k]; t.lat = (p[0] - track.X[t.k]) * track.TZ[t.k] - (p[2] - track.Z[t.k]) * track.TX[t.k]; }
    var R = track.width / 2 + 0.5, m = R - 1.3, l = C.clamp(t.lat, -m, m), k = t.k, dl = (l - t.lat) * w, top = t.y + 1.4 + Math.sqrt(Math.max(0, R * R - l * l)) - 1.1, y = C.clamp(p[1], t.y + 0.6, Math.max(t.y + 1.2, top)); p[0] += track.TZ[k] * dl; p[2] -= track.TX[k] * dl; p[1] += (y - p[1]) * w; }""")
rep("  function placeCamera(px, py, pz, lx, ly, lz) {", "  function placeCamera(px, py, pz, lx, ly, lz) { if (TUN.on && rv && !(TV.shot && TV.shot.k === 'side' && camId() === 'tv') && !/^(hood|bumper|cockpit|free)$/.test(camId())) { var pT = [px, py, pz]; tunCam(pT); px = pT[0]; py = pT[1]; pz = pT[2]; }")
rep("    updateCamera0(dt, v); if (crowd) waCamera(dt);", "    tunStep(v); updateCamera0(dt, v); if (crowd) waCamera(dt);")
# TV: cameras on the tunnel wall, scored like the others
rep("if (Math.hypot(x - track.X[nk], z - track.Z[nk]) < half + 3) return; var gy = groundAt(x, z), Y0", "if (Math.hypot(x - track.X[nk], z - track.Z[nk]) < half + 3) return; var gy = C.groundAt(track, x, z, undefined, sfTmp).gy, Y0")
rep("if (tvIn(x + (e % 3 - 1) * TV.G.c, y, z + (Math.floor(e / 3) - 1) * TV.G.c, 0.6)) return; var run = 0,", "if (tvIn(x + (e % 3 - 1) * TV.G.c, y, z + (Math.floor(e / 3) - 1) * TV.G.c, 0.6)) return; tryAt(x, y, z, h, sd, 0); }); }); }); });\n    function tryAt(x, y, z, h, sd, plus) { var run = 0,")
rep("+ (sd === TV.side ? -0.35 : 0.35) + Math.random() * 0.5; if (!best || sc > best.sc) best = { k: 'side', x: x, y: y, z: z, sec: sec, sc: sc, sd: sd }; }); }); }); });\n    return best; }",
"+ (sd === TV.side ? -0.35 : 0.35) + Math.random() * 0.5 + plus; if (!best || sc > best.sc) best = { k: 'side', x: x, y: y, z: z, sec: sec, sc: sc, sd: sd }; }\n    if (tunList().length) [0.9, 1.4, 1.9, 2.5, 3.2].forEach(function (ta) { var an = Math.min(N - 2, i0 + Math.round(C.clamp(V * ta, 18, 120) / ds)); if (!tunList().some(function (w) { return Math.abs(an - w.idx) <= (w.hp || 11) - 1; })) return; [-1, 1].forEach(function (sd) { [1.8, 3.4, 5].forEach(function (h) { var l = sd * (half - 0.9); tryAt(track.X[an] + track.TZ[an] * l, track.Y[an] + h, track.Z[an] - track.TX[an] * l, h, sd, 1.2); }); }); });       /* (a camera on the tunnel wall) */\n    return best; }")
rep("    var s = null, moving = ['low', 'front', 'crane']; TV.n++;", "    var s = null, moving = ['low', 'front', 'crane'], inT = TUN.w > 0.5; TV.n++;")
rep("var need = 0; if (TV.G.ok) { for (need", "var need = 0; if (TV.G.ok && !(TUN.w > 0)) { for (need")
rep("if (s.bad > 0.22 || (!air", "if (s.bad > (TUN.w > 0 ? 0.05 : 0.22) || (!air")
rep("if (TV.G.ok) for (var tr = 0; tr < 6; tr++)", "if (TV.G.ok && !inT) for (var tr = 0; tr < 6; tr++)")
open(f, 'w', encoding='utf8', newline='').write(s)
