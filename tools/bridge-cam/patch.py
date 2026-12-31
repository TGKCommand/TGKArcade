#!/usr/bin/env python3
"""The chase camera stays on the road side of a bridge's walls (2026-12-31).
In a drift the camera swings wide behind the car; on a bridge it hung over the parapet, whose cap then covered a corner of the picture. Now it is kept between the two walls, blended in and out over 20 m at each end.
Every game, driving and chase-view replays. Trackside TV, hood, bumper, cockpit and free views are untouched. Drawing only. Usage: patch.py index.html"""
import sys
f = sys.argv[1]; s = open(f, encoding='utf8', newline='').read()
def rep(a, b):
    global s
    assert s.count(a) == 1, (s.count(a), a[:90]); s = s.replace(a, b)
if 'function briCam' in s: sys.exit('already there')
rep("  function tunStep(v) { ", """  /** ON A BRIDGE (looks only): the chase cameras stay between the two walls, not over them. BRI.k: the car's road sample, -1 when it is not on the road near a bridge */
  var BRI = { k: -1 };
  function briStep(v) { var L = (track && track.gorges) || [], q, k; BRI.k = -1; if (!v || !L.length) return; k = C.nearest(track, v.x, v.z); if (Math.abs(v.y - track.Y[k]) > 6 || Math.abs((v.x - track.X[k]) * track.TZ[k] - (v.z - track.Z[k]) * track.TX[k]) > track.width / 2 + 1) return; for (q = 0; q < L.length; q++) if (Math.abs(k - L[q].idx) < (L[q].hp || 8) + 16) BRI.k = k; }
  function briCam(p) { var L = track.gorges, b = 1e18, n = BRI.k, q, d, w = 0; for (q = Math.max(0, BRI.k - 12); q <= Math.min(track.N - 1, BRI.k + 12); q++) { d = (p[0] - track.X[q]) * (p[0] - track.X[q]) + (p[2] - track.Z[q]) * (p[2] - track.Z[q]); if (d < b) { b = d; n = q; } }
    var ds = track.ds || C.DS, al = ((p[0] - track.X[n]) * track.TX[n] + (p[2] - track.Z[n]) * track.TZ[n]) / ds; for (q = 0; q < L.length; q++) w = Math.max(w, Math.min(1, 1 - (Math.abs(n + al - L[q].idx) - (L[q].hp || 8) - 2) * ds / 20)); if (!(w > 0)) return; w = w * w * (3 - 2 * w);
    var lat = (p[0] - track.X[n]) * track.TZ[n] - (p[2] - track.Z[n]) * track.TX[n], m = track.width / 2 - 0.8, dl = (C.clamp(lat, -m, m) - lat) * w; p[0] += track.TZ[n] * dl; p[2] -= track.TX[n] * dl; }
  function tunStep(v) { briStep(v); """)
rep("  function placeCamera(px, py, pz, lx, ly, lz) { ", "  function placeCamera(px, py, pz, lx, ly, lz) { if (BRI.k >= 0 && !/^(hood|bumper|cockpit|free|tv)$/.test(camId())) { var pB = [px, py, pz]; briCam(pB); px = pB[0]; pz = pB[2]; }\n    ")
open(f, 'w', encoding='utf8', newline='').write(s)
