#!/usr/bin/env python3
"""Kerbs 4: drawing only. The kerb lies on the road's own plane instead of 10 cm above it, its outer edge runs down into the ground as a bank instead of a square block, and the car's body no longer jumps up onto it. usage: patch.py <in> <out>"""
import sys
s = open(sys.argv[1], encoding='utf-8').read()
def rp(a, b, n=1):
    global s
    assert s.count(a) == n, (s.count(a), a[:110]); s = s.replace(a, b)

rp("gy = out > 0 ? C.groundAt(track, px, pz, i, gtmp).gy + (fl ? 0.025 : 0.1) : -1e9; var ry", "gy = out > 0 ? C.groundAt(track, px, pz, i, gtmp).gy + (fl ? 0.025 : KERB4 ? 0.03 : 0.1) : -1e9; var ry")
# the ground itself is built up to the kerb's outer edge (same mesh, same material) and runs down again over 1.3 m; one row past each end it is back to normal, so the ends taper too
rp("  function kerbMesh2(THREE, track, side, low) {\n", """  /* (kerbs 4) drawing only, ?kerb4=0 puts the old look back. Before, every kerb was drawn on a base 10 cm above the ground, with a square outer face, and the drawn car jumped that 10 cm when a wheel met it */
  var KERB4 = !/[?&]kerb4=0\\b/.test(typeof location !== 'undefined' ? location.search : '');
  function kerbBankW(track, side, i) { var P = track.surf; if (!P || i < 1 || i >= track.N) return 0; var A = side > 0 ? P.kL : P.kR, KT = C.internals.KERB, a = A[i - 1], b = A[i]; if (gkSkip(track, i) || !a && !b) return 0; return Math.max(a ? KT[a].w : 0, b ? KT[b].w : 0); }
  function kerbStripOn(track, side, i) { var H = track._kbOn || (track._kbOn = {}), key = side > 0 ? i : -i - 1; return H[key] === undefined ? (H[key] = kerbStripOn0(track, side, i)) : H[key]; }
  function kerbStripOn0(track, side, i) { var wB = kerbBankW(track, side, i) || 1, laB = side * (track.width / 2 + wB + 1.2), dB = track.Y[i] + (track.rd2 ? C.rdDHAt(track, i, 0, laB) : 0) - C.groundAt(track, track.X[i] + track.TZ[i] * laB, track.Z[i] - track.TX[i] * laB, i, {}).gy; if (dB > 1.4) return false; var A = track.t2 && track.t2.side[side > 0 ? 0 : 1], q, RO = track.surf && (side > 0 ? track.surf.roL : track.surf.roR); if (RO && (RO[i] === 1 || RO[i] === 3)) return true; if (!A) return false; for (q = Math.max(0, i - 3); q <= Math.min(track.N - 1, i + 4); q++) if (A.en[q] > 0.003) return true; return false; }
  /* how much the drawn ground is built up at sample i, u metres past the road edge. gy: the ground there, ry: the road's own plane carried on to there */
  function kerbBank(track, side, i, u, gy, ry) { if (!KERB4) return 0; var w = kerbBankW(track, side, i); if (!w) return 0; var d = ry - 0.03 - gy, bw = Math.max(1.2, Math.min(3, d * 2.6)); if (u > w + bw) return 0; return d > 0 && kerbStripOn(track, side, i) ? Math.min(d, 1.2) * (u <= w + 0.12 ? 1 : 1 - C.smoothstep(w + 0.12, w + bw, u)) : 0; }
  if (typeof window !== 'undefined') window.__kerbBank = kerbBank;
  function kerbMesh2(THREE, track, side, low) {
""")
rp("y = C.groundAt(track, x, z, k, tmp).gy; if (!window.__noEdgeBlend)", "y = C.groundAt(track, x, z, k, tmp).gy, kbU = kerbBank(track, sg, k, u, y, track.Y[k] + (track.rd2 ? C.rdDHAt(track, k, 0, lat) : 0)); if (!window.__noEdgeBlend)")
rp("y += (thE - y) * ss(ueK - 7, ueK + 0.3, u); }", "y += (thE - y) * ss(ueK - 7, ueK + 0.3, u); } y += kbU;")
rp("      if (soft) outs = outs.concat([K.w + 0.3]);", "      var kbS = KERB4 && kerbStripOn(track, side, i); if (soft && kbS) outs = outs.concat([K.w + 0.12]); else if (soft) outs = outs.concat([K.w + 0.3]); var slp = KERB4 && soft && !kbS;")
rp("if (o === outs.length - 2 && !window.__noKerbSkirt) { var SK = 0.55, SKB = skirtDepth(B2, i, SK), SKD = skirtDepth(D, i, SK),", "if (o === outs.length - 2 && !window.__noKerbSkirt) { var SK = kbS ? 0.12 : 0.55, SKB = kbS ? SK : skirtDepth(B2, i, KERB4 ? 0.1 : SK), SKD = kbS ? SK : skirtDepth(D, i, KERB4 ? 0.1 : SK),")
rp("if (!window.__noKerbCap) {", "if (!window.__noKerbCap && !kbS) {")
rp("return [px, Math.max(ry, Math.min(gy, ry + 0.3)) + h, pz]; }", "if (KERB4 && fl) return [px, Math.max(ry - 0.045, Math.min(gy, ry + 0.27)), pz]; return [px, Math.max(ry, Math.min(gy, ry + 0.3)) + h, pz]; }")
rp("+ 0.035 : C.groundAt(track, x, z, i, tmp).gy + 0.085; var rf", "+ 0.035 : C.groundAt(track, x, z, i, tmp).gy + 0.085; if (KERB4 && !(r === 0 && !kw)) y = Math.max(y, y - 0.085 + kerbBank(track, side, i, kw + rows[r] * (1 - kw / 9.5), y - 0.085, track.Y[i] + (track.rd2 ? C.rdDHAt(track, i, 0, lat) : 0))); var rf")
# where the ground beside the kerb is not a strip that can be built up: a slope in the ground's own color for a small drop, the plain wall only above a real one
rp("sk = [B2, [B2[0], B2[1] - SKB, B2[2]], D, D, [B2[0], B2[1] - SKB, B2[2]], [D[0], D[1] - SKD, D[2]]];", "so = slp && Math.max(SKB, SKD) < 0.95 ? 1 : 0, soB = so * SKB * 1.7, soD = so * SKD * 1.7, sb4 = [B2[0] + track.TZ[i] * side * soB, B2[1] - SKB, B2[2] - track.TX[i] * side * soB], sd4 = [D[0] + track.TZ[i] * side * soD, D[1] - SKD, D[2] - track.TX[i] * side * soD], sk = [B2, sb4, D, D, sb4, sd4];")
rp("var dk = (vi === 1 || vi === 4 || vi === 5) ? 0.45 : 0.7; if (", "var dk = (vi === 1 || vi === 4 || vi === 5) ? 0.45 : 0.7; if (so) { colS.push(gcK2.r * 0.94, gcK2.g * 0.94, gcK2.b * 0.94); return; } if (")
rp("colS.push(ca.r * sh * CAPK, ca.g * sh * CAPK, ca.b * sh * CAPK); }); }); }", "if (KERB4) colS.push(gcK2.r * 0.86, gcK2.g * 0.86, gcK2.b * 0.86); else colS.push(ca.r * sh * CAPK, ca.g * sh * CAPK, ca.b * sh * CAPK); }); }); }")
# the surface the drawn wheels stand on: the same shape as the drawn kerb, with no step at the road edge. body: how much of the kerb's height the body follows (its springs take the rest)
rp("  function glowGroundY(x, z, hint) {\n", "  var KERB4 = !/[?&]kerb4=0\\b/.test(typeof location !== 'undefined' ? location.search : '');       /* (kerbs 4) drawing only */\n  function glowGroundY(x, z, hint, body) {\n")
rp("var ldr = glowGroundY(vx, vz, s.idx) - 0.008 - lgo.gy;", "var ldr = glowGroundY(vx, vz, s.idx, true) - 0.008 - lgo.gy;")
rp("return Math.max((track.rd2 && o.ry !== undefined ? o.ry : track.Y[o.idx]) + 0.04, gy + 0.1) + Math.max(0, _gS.h, _gS.kind === 4 ? K.h * 0.9 : 0) + 0.015; } }", "if (KERB4) { var ry4 = (track.rd2 && o.ry !== undefined ? o.ry : track.Y[o.idx]) + 0.04; return Math.max(ry4, Math.min(gy + 0.03, ry4 + 0.3)) + Math.max(0, _gS.h, _gS.kind === 4 ? K.h * 0.9 : 0) * (body ? 0.35 : 1); } return Math.max((track.rd2 && o.ry !== undefined ? o.ry : track.Y[o.idx]) + 0.04, gy + 0.1) + Math.max(0, _gS.h, _gS.kind === 4 ? K.h * 0.9 : 0) + 0.015; } }")
rp("gq = glowGroundY(X + lx * cy + lz * sy, Z - lx * sy + lz * cy, hn); G.push(gq);", "gq = glowGroundY(X + lx * cy + lz * sy, Z - lx * sy + lz * cy, hn, true); G.push(gq);")
rp("_w4.h = (mg - _w4.s * mz) - glowGroundY(X, Z, hn);", "_w4.h = (mg - _w4.s * mz) - glowGroundY(X, Z, hn, true);")
rp("    var base = gy + (track.t2 && out > 0.25 ? 0.012 : (out < 0.4 ? 0.1 : 0.06));", "    if (KERB4 && track.surf && out < 4.4 && window.__kerbBank) { var sd4 = o.lat > 0 ? 1 : -1, j4 = o.along >= 0 ? o.idx : o.idx - 1; if (j4 >= 0 && j4 < track.N - 1) { var f4 = C.clamp((o.along >= 0 ? o.along : 3 + o.along) / 3, 0, 1), r4 = (track.rd2 && o.ry !== undefined ? o.ry : track.Y[o.idx]); gy += window.__kerbBank(track, sd4, j4, out, gy, r4) * (1 - f4) + window.__kerbBank(track, sd4, j4 + 1, out, gy, r4) * f4; } }       /* the wheels stand on the built-up ground beside a kerb */\n    var base = gy + (track.t2 && out > 0.25 ? 0.012 : (out < 0.4 ? 0.1 : 0.06));")
# the body is still kept clear of the ground, but it is raised and lowered over a few frames, like a car on springs, not in a single one
rp("try { bodyAbove(carObj, gpitch, groll, atRest ? -1 : sim.idx); }", "try { var by4 = carObj.body.position.y; bodyAbove(carObj, gpitch, groll, atRest ? -1 : sim.idx); if (KERB4) { var li4 = carObj.body.position.y - by4, l4 = carObj._ly4; if (atRest || !sim.grounded || l4 === undefined || !(dt > 0)) l4 = li4; else l4 += (li4 - l4) * (1 - Math.exp(-(li4 > l4 ? 16 : 7) * dt)); l4 = Math.max(li4 - 0.05, Math.min(li4 + 0.05, l4)); carObj._ly4 = l4; carObj.body.position.y = by4 + l4; } }")
open(sys.argv[2], 'w', encoding='utf-8').write(s); print('ok', sys.argv[2])
