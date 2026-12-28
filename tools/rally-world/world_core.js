  /* ===== RALLY WORLD (STAFF PREVIEW ONLY): the land a stage is cut through. Everything here is behind t.rw, which only a stage with 'world' in its entry gets. =====
     The road is not laid on the land: the land is cut away for it on the high side, built up under it on the low side, and drained by a ditch where water would run. One function, rwG, gives the height
     of the ground at a point. The wheels stand on it and the picture is drawn from it, so what is seen is what is driven on. Nothing here knows about the car. */
  function rwN2(x, z, k) { var i = Math.floor(x), j = Math.floor(z), f = x - i, g = z - j; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g); var a = rlH(i + Math.imul(j, 7919), k), b = rlH(i + 1 + Math.imul(j, 7919), k), c = rlH(i + Math.imul(j + 1, 7919), k), d = rlH(i + 1 + Math.imul(j + 1, 7919), k); return (a * (1 - f) + b * f) * (1 - g) + (c * (1 - f) + d * f) * g; }
  /** what a kind of country is like. W: road width (m), rel: how much the land rolls (m), tilt: how much higher one side of the road lies than the other, both: how deep the road lies in the land, dit: ditch depth, cut: how steep a cut bank stands (rise over run), ver: gravel verge (m), bal: land falls toward the outside */
  var RW_LAND = {
    forest: { W: 9.0, rel: 7.5, tilt: 3.6, both: 1.5, base: 0.55, dit: 0.48, cut: 0.70, fill: 0.42, ver: 0.7, crown: 0.026, near: 5.0, gap: 3.5 }
  };
  function rwInit(t, kind) {
    var L = RW_LAND[kind], N = t.N, i, k, sd, u, o = t.rw = { L: L, kind: kind, side: [] }, half; t.width = L.W; half = t.width / 2; t.t2 = null; t.ramps = []; t.cuts = []; t.caves = []; t.cave = undefined; t.cliffs = []; t.solids = null;
    var sm = function (a, r) { var q, m, b = new Float64Array(N); for (q = 0; q < N; q++) { var s = 0, w = 0; for (m = Math.max(0, q - r); m <= Math.min(N - 1, q + r); m++) { var g = r + 1 - Math.abs(m - q); s += a[m] * g; w += g; } b[q] = s / w; } return b; }, low = function (a, r) { var q, m, b = new Float64Array(N); for (q = 0; q < N; q++) { b[q] = 1e9; for (m = Math.max(0, q - r); m <= Math.min(N - 1, q + r); m++) b[q] = Math.min(b[q], a[m]); } return b; };
    for (sd = 0; sd < 2; sd++) { var sg = sd ? -1 : 1, ue = new Float64Array(N), R = new Float64Array(N), V = new Float64Array(N), D = new Float64Array(N), C = new Float64Array(N);
      for (i = 0; i < N; i++) { var nx = t.TZ[i] * sg, nz = -t.TX[i] * sg, clear = 40; for (u = 1; u <= 40; u += 1.5) { var x = t.X[i] + nx * (half + u), z = t.Z[i] + nz * (half + u); if (Math.abs(nearest(t, x, z) - i) > 6) { clear = Math.max(1, u - 1.5); break; } } ue[i] = clear; }
      ue = sm(low(ue, 4), 3);
      for (i = 0; i < N; i++) { var s = i * 3, room = smoothstep(5, 26, ue[i]), x2 = t.X[i] + t.TZ[i] * sg * (half + 13), z2 = t.Z[i] - t.TX[i] * sg * (half + 13), own = clamp(terrainH0(t, x2, z2) - t.Y[i], -3, 3), start = 1 - 0.85 * Math.max(1 - clamp(Math.abs(i - t.startIdx - 4) / 16, 0, 1), 1 - clamp(Math.abs(i - t.finishIdx) / 14, 0, 1));
        var tl = (rlN(s / 105, 61) + 0.5 * rlN(s / 41, 62) - 0.75) / 0.75, bo = (rlN(s / 150, 63) + 0.4 * rlN(s / 47, 64) - 0.7) / 0.7;
        R[i] = clamp((L.base + L.both * bo * 1.4 + sg * L.tilt * clamp(tl * 1.7, -1.2, 1.2) + 0.45 * own + 0.9 * (rlN(s / 23, 65 + sd) - 0.5)) * (0.25 + 0.75 * room) * start, -4.6, 5.4);
        V[i] = L.ver * (0.45 + 1.2 * rlN(s / 31, 67 + sd)); D[i] = L.dit * (0.45 + 0.9 * rlN(s / 58, 69 + sd)) * start; C[i] = L.cut * (0.72 + 0.5 * rlN(s / 37, 71 + sd)); }
      o.side.push({ ue: ue, r: sm(R, 3), v: sm(V, 1), d: sm(D, 2), c: sm(C, 2) }); }
    /* the road's own fall: a crown on the straights, all to one side in the bends, and never quite the same twice */
    if (t.rd2) for (i = 0; i < N; i++) { var w1 = 0.022 * (rlN(i * 3 / 26, 73) - 0.5), w2 = 0.022 * (rlN(i * 3 / 19, 74) - 0.5); t.rd2.sL[i] += w1; t.rd2.sR[i] += w2 - (w1 > 0 ? 0 : 0); }
    o.crown = true; return o;
  }
  var _rwE = {};
  /** what the side of the road is like at a point: sf from surface(). v: how wide the verge is, r: how high the land beside the road lies over it, d: ditch, c: how steep a bank stands, ue: how far out this road decides the ground */
  function rwSide(t, sf, o) { var A = t.rw.side[sf.lat > 0 ? 0 : 1], i = sf.idx, j = sf.along >= 0 ? Math.min(t.N - 1, i + 1) : Math.max(0, i - 1), f = Math.min(1, Math.abs(sf.along) / DS); o.v = A.v[i] + (A.v[j] - A.v[i]) * f; o.r = A.r[i] + (A.r[j] - A.r[i]) * f; o.d = A.d[i] + (A.d[j] - A.d[i]) * f; o.c = A.c[i] + (A.c[j] - A.c[i]) * f; o.ue = A.ue[i] + (A.ue[j] - A.ue[i]) * f; return o; }
  /** the land as it lies away from any road */
  function rwLand(t, x, z, d) {
    var h = terrainH0(t, x, z), L = t.rw.L, k, m = smoothstep(9, 60, d); if (m <= 0) return h + 0.35 * (rwN2(x / 5.5, z / 5.5, 86) - 0.5);
    for (k = 0; k < (t.water || []).length; k++) { var w = t.water[k]; if (w.pool) continue; var p = (x - w.x) * w.c + (z - w.z) * w.s, q = -(x - w.x) * w.s + (z - w.z) * w.c, e = Math.sqrt((p / w.rx) * (p / w.rx) + (q / w.rz) * (q / w.rz)); m *= smoothstep(1.35, 2.6, e); }
    return h + m * L.rel * ((rwN2(x / 95, z / 95, 81) - 0.45) * 1.5 + (rwN2(x / 38, z / 38, 82) - 0.5) * 0.62 + (rwN2(x / 15, z / 15, 83) - 0.5) * 0.2) + 0.35 * (rwN2(x / 5.5, z / 5.5, 86) - 0.5);
  }
  /** the height of the ground, road included */
  function rwG(t, x, z, sf) {
    var half = t.width / 2, a = Math.abs(sf.lat), ry = sf.y + (t.rd2 ? rdDH(t, sf, sf.lat) : 0), u = a - half; if (u <= 0) return ry;
    var dx = x - t.X[sf.idx], dz = z - t.Z[sf.idx], far = Math.sqrt(dx * dx + dz * dz), E = rwSide(t, sf, _rwE), w = smoothstep(0.4 * E.ue, E.ue, Math.max(u, far - half - 2)); if (w >= 1) return rwLand(t, x, z, far - half);
    var cu = smoothstep(0.25, 1.0, E.r), fi = smoothstep(0.25, 1.0, -E.r), fl = 1 - cu - fi, us = E.v, g0 = -0.03 - 0.05 * u, g1 = -0.03 - 0.05 * us, T = 0, q;
    if (u <= us) T = g0; else {
      if (cu > 0 || fl > 0) { var D = E.d * (cu + 0.55 * fl), wi = 1.9, b = us + wi; q = u < b ? g1 - (D + g1) * (0.5 - 0.5 * DM.cos(Math.PI * (u - us) / wi)) : -D + (u - b - 0.3 > 0 ? (u - b - 0.3) * (E.c * cu + 0.34 * fl) : 0); T += (cu + fl) * t2smin(q, E.r + 0.05 * (u - b) * cu, 0.55 + 0.35 * cu); }
      if (fi > 0) T += fi * t2smax(g1 - 0.10 * (Math.min(u, us + 0.6) - us) - Math.max(0, u - us - 0.6) * t.rw.L.fill, E.r, 0.6);
      var gr = smoothstep(us + 0.5, us + 4, u); if (gr > 0) T += gr * (0.50 * (rwN2(x / 4.7, z / 4.7, 84) - 0.5) + 0.22 * (rwN2(x / 1.6, z / 1.6, 85) - 0.5) + 0.8 * cu * (rwN2(x / 8.5, z / 8.5, 87) - 0.5));
    }
    return (ry + T) * (1 - w) + (w > 0 ? rwLand(t, x, z, far - half) * w : 0);
  }
  /** how thickly the forest stands: 0 a clearing, 1 closed. The picture and the solid trunks both ask here */
  function rwWood(t, x, z) { var c = rwN2(x / 62, z / 62, 91), e = rwN2(x / 21, z / 21, 92); return smoothstep(0.20, 0.36, c * 0.72 + e * 0.28); }
  /** what grows here: 0-2 pine, 3-5 fir, 6-8 young fir, 9 birch. q: 0..1 drawn for this one, edge: how close to the open */
  function rwKind(x, z, q, r, edge) { var p = rwN2(x / 85, z / 85, 93), b = rwN2(x / 44, z / 44, 94); if (q < 0.16 + 0.40 * edge) return r < 0.4 ? 6 : r < 0.72 ? 7 : 8; if (b > 0.70 && r < 0.5) return 9; if (p + 0.35 * (r - 0.5) > 0.5) return Math.floor(r * 2.999); var v = Math.floor(((r * 7) % 1) * 5.999); return 3 + (v < 3 ? 0 : v < 5 ? 1 : 2); }
  var RW_TR = [0.15, 0.16, 0.15, 0.15, 0.16, 0.15, 0.05, 0.045, 0.04, 0.10];
  /** trunks, boulders, stumps and stacked timber beside the road, all solid: the same list is drawn */
  function rwProps(t) {
    var P = { n: 0, x: [], z: [], y: [], r: [], h: [], kind: [], sc: [], rot: [], grid: {}, sp: [] }, half = t.width / 2, seen = {}, G = t.rw.L.gap, sf = {}, i, l, E = {}, piles = [], N = t.N; t.rw.piles = piles;
    function put(x, z, r, h, kind, sc, rot, sp) { var n = P.n++, key; P.x.push(x); P.z.push(z); P.r.push(r); P.h.push(h); P.kind.push(kind); P.sc.push(sc); P.rot.push(rot); P.sp.push(sp); P.y.push(rwG(t, x, z, surface(t, x, z, undefined, sf))); key = Math.floor(x / PCELL) + ',' + Math.floor(z / PCELL); (P.grid[key] || (P.grid[key] = [])).push(n); return n; }
    /* timber stacked at the roadside, on level verge outside the corners' line */
    for (i = t.startIdx + 45; i < t.finishIdx - 30; i++) { if (rlH(i, 101) > 0.10 || piles.length > 3 || piles.some(function (p) { return Math.abs(p.i - i) < 70; })) continue; var bs = -1; for (l = 0; l < 2; l++) { var A = t.rw.side[l], ok = A.ue[i] > 16; for (var q = i - 2; q <= i + 2; q++) if (Math.abs(A.r[q]) > 1.1 || Math.abs(t.K[q]) > 0.010) ok = false; if (ok) bs = l; } if (bs < 0) continue; piles.push({ i: i, sd: bs ? -1 : 1, lat: (bs ? -1 : 1) * (half + 8.2), n: 5 + Math.floor(rlH(i, 102) * 3) }); }
    piles.forEach(function (p) { for (var q = -2; q <= 2; q++) { var c = rallyAt(t, p.i + q * 0.55, p.lat); put(c.x, c.z, 0.95, 1.3, 1, 1, 0, 40); } });
    /* what people have put beside the road: a pasture fence, a power line, the ends of drain pipes, warning boards. Posts are thin and snap; the poles, pipes and headwalls do not give */
    var M = t.rw.made = { fence: [], poles: [], pipes: [], boards: [] }; function sideAt(i, sg, v) { var A = t.rw.side[sg > 0 ? 0 : 1], b = Math.max(0, Math.min(N - 1, Math.round(i))); return rallyAt(t, i, sg * (half + A.v[b] + v)); }
    function flat(i, l) { var B = t.rw.side[l]; return Math.abs(B.r[i]) < 1.5 && B.ue[i] > 18; }
    (function () { var best = null, l, a, b; for (l = 0; l < 2; l++) for (a = t.startIdx + 40; a < t.finishIdx - 40; a++) { b = a; while (b < t.finishIdx - 40 && flat(b, l)) b++; if (b - a > 9 && (!best || b - a > best[1] - best[0])) best = [a, Math.min(b, a + 34), l]; a = b; } if (!best) return; var sg = best[2] ? -1 : 1, run = []; for (a = best[0]; a <= best[1]; a += 0.95) { var c = sideAt(a, sg, 5.4); run.push(put(c.x, c.z, 0.055, 1.15, 0, 1, DM.atan2(c.tx, c.tz), 50)); } M.fence.push(run); M.fenceAt = [best[0], best[1], sg]; })();
    (function () { var from = t.startIdx + Math.round((t.finishIdx - t.startIdx) * 0.60), a, sg = 1, run = []; for (a = from; a < from + 90 && a < t.finishIdx - 20; a += 13) { if (a > from + 45) sg = -1; var ok = -1, d; for (d = 0; d < 5; d++) if (t.rw.side[sg > 0 ? 0 : 1].r[a + d] > -2 && t.rw.side[sg > 0 ? 0 : 1].ue[a + d] > 14) { ok = a + d; break; } if (ok < 0) continue; var c = sideAt(ok, sg, 7.0); run.push([put(c.x, c.z, 0.40, 8, 0, 1, DM.atan2(c.tx, c.tz), 51), ok]); } M.poles = run; })();
    (function () { var a, last = -99; for (a = t.startIdx + 25; a < t.finishIdx - 20; a++) { if (a - last < 85) continue; var lowest = t.Y[a] <= t.Y[a - 6] && t.Y[a] <= t.Y[a + 6]; if (!lowest && rlH(a, 118) > 0.03) continue; var l = t.rw.side[0].r[a] < t.rw.side[1].r[a] ? 0 : 1; if (t.rw.side[l].r[a] < -2.6 || t.rw.side[l].ue[a] < 12) continue; var sg = l ? -1 : 1, c = sideAt(a, sg, 1.0); M.pipes.push({ i: a, sg: sg, p: put(c.x, c.z, 0.001, -100, 1, 1, DM.atan2(c.tx, c.tz), 52) }); last = a; } })();
    [[t.finishIdx - 34, 'y', 1], [t.finishIdx - 34, 'y', -1], [t.finishIdx - 2, 'r', 1], [t.finishIdx - 2, 'r', -1]].forEach(function (b) { var c = sideAt(b[0], b[2], 2.6); M.boards.push({ k: b[1], p: put(c.x, c.z, 0.05, 1.5, 0, 1, DM.atan2(c.tx, c.tz), 53) }); });
    function made(i, lat, u) { var F = M.fenceAt; if (F && i >= F[0] - 1 && i <= F[1] + 1 && lat * F[2] > 0 && u < 7.6) return true; return M.pipes.some(function (p) { return Math.abs(p.i - i) < 2 && lat * p.sg > 0 && u < 4; }) || M.poles.some(function (p) { return Math.abs(p[1] - i) < 1.5 && u < 11 && u > 5; }); }
    /* rock standing out of the deepest cuts, and trunks the wind has thrown over: solid along their whole length */
    var crags = t.rw.crags = [], logs = t.rw.logs = []; for (i = t.startIdx + 20; i < t.finishIdx - 20; i++) for (l = 0; l < 2; l++) { var B = t.rw.side[l], sg = l ? -1 : 1; if (B.r[i] < 3.0 || B.ue[i] < 16 || rlH(i * 2 + l, 103) > 0.22 || crags.some(function (c) { return Math.abs(c.i - i) < 5 && c.sg === sg; })) continue; var c = rallyAt(t, i, sg * (half + B.v[i] + 5.6)), s2 = 0.62 + 0.4 * rlH(i, 104); crags.push({ i: i, sg: sg, x: c.x, z: c.z, y: rwG(t, c.x, c.z, surface(t, c.x, c.z, i, sf)), s: s2, rot: DM.atan2(-c.tz * sg, c.tx * sg) + (sg > 0 ? 0 : 0) + (rlH(i, 105) - 0.5) * 0.5 }); for (var q = -1; q <= 1; q++) { var c2 = rallyAt(t, i + q * 0.45 * s2, sg * (half + B.v[i] + 5.9)); put(c2.x, c2.z, 1.15 * s2, 2.4 * s2, 1, 1, 0, 41); } }
    for (i = t.startIdx + 18; i < t.finishIdx - 14; i++) { if (rlH(i, 106) > 0.085) continue; var sl = rlH(i, 107) < 0.5 ? 1 : -1, c = rallyAt(t, i, sl * (half + 9 + 10 * rlH(i, 108))), bg = rlH(i, 109) < 0.45, s2 = bg ? 1.1 + 0.4 * rlH(i, 110) : 1.6 + 0.9 * rlH(i, 110), ro = 6.283 * rlH(i, 100), hl = (bg ? 2.0 : 1.5) * s2, ya = 0, yb = 0; surface(t, c.x, c.z, undefined, sf); if (Math.abs(sf.idx - i) > 4 || rwWood(t, c.x, c.z) < 0.3) continue; var ex = DM.cos(ro) * hl, ez = -DM.sin(ro) * hl; surface(t, c.x + ex, c.z + ez, undefined, sf); ya = rwG(t, c.x + ex, c.z + ez, sf); if (Math.abs(sf.lat) < half + 6.2) continue; surface(t, c.x - ex, c.z - ez, undefined, sf); yb = rwG(t, c.x - ex, c.z - ez, sf); if (Math.abs(sf.lat) < half + 6.2 || Math.abs(ya - yb) > 1.6 * hl) continue; logs.push({ x: c.x, z: c.z, y: Math.min((ya + yb) / 2, rwG(t, c.x, c.z, surface(t, c.x, c.z, undefined, sf)) + 0.1), rot: ro, s: s2, big: bg, tilt: DM.atan2(ya - yb, 2 * hl) }); for (var q = -3; q <= 3; q++) put(c.x + ex * q / 3, c.z + ez * q / 3, (bg ? 0.36 : 0.14) * s2, (bg ? 0.62 : 0.26) * s2, 1, 1, 0, 42); }
    for (i = 0; i < N; i++) for (l = -30; l <= 30; l += 1.6) { var X = t.X[i] + t.TZ[i] * l, Z = t.Z[i] - t.TX[i] * l, gx = Math.floor(X / G), gz = Math.floor(Z / G), k = gx + ',' + gz; if (seen[k]) continue; seen[k] = 1;
      var e = rlH(gx + Math.imul(gz, 7919), 111), x = (gx + 0.12 + 0.76 * rlH(gx + Math.imul(gz, 7919), 112)) * G, z = (gz + 0.12 + 0.76 * rlH(gx + Math.imul(gz, 7919), 113)) * G; surface(t, x, z, undefined, sf); var u = Math.hypot ? Math.sqrt((x - t.X[sf.idx]) * (x - t.X[sf.idx]) + (z - t.Z[sf.idx]) * (z - t.Z[sf.idx])) - half : 0; if (u < 1.9 || u > 24) continue; rwSide(t, sf, E);
      var r2 = rlH(gx + Math.imul(gz, 7919), 114), r3 = rlH(gx + Math.imul(gz, 7919), 115), open = Math.max(1 - clamp(Math.abs(sf.idx - t.startIdx - 6) / 13, 0, 1), 1 - clamp(Math.abs(sf.idx - t.finishIdx) / 10, 0, 1)) > 0.02 && u < 11, wood = rwWood(t, x, z), edge = 1 - smoothstep(3, 10, u); if (open || made(sf.idx, sf.lat, u) || crags.some(function (c) { return Math.abs(c.x - x) < 2.6 && Math.abs(c.z - z) < 2.6; })) continue; if (piles.some(function (p) { return Math.abs(p.i - sf.idx) < 5 && sf.lat * p.sd > 0 && u < 10; })) continue;
      /* nothing grows on the verge or in the ditch; how near the first trunks stand changes along the road */
      var bare = E.v + t.rw.L.near + 4.5 * rwN2(x / 26, z / 26, 95) * rwN2(x / 11, z / 11, 96) * 2; if (u > bare && e < 0.90 * wood * (0.62 + 0.38 * smoothstep(2, 9, u))) { var kd = rwKind(x, z, r2, r3, edge * (wood < 0.9 ? 1 : 0.7)), sc = kd === 9 ? 1.6 + 0.8 * r2 : kd > 5 ? 0.45 + 0.6 * r3 : 1.0 + 0.45 * r2; put(x, z, RW_TR[kd] * sc * (kd === 9 ? 0.55 : 1), kd > 5 && kd < 9 ? 3 : 6.5, 0, sc, r3 * 40, kd); }
      else if (u > E.v + t.rw.L.near + 1.5 && e > 0.965) { var rr = 0.30 + 0.62 * r2 * r2; put(x, z, rr, rr * 0.95, 1, rr, r3 * 6.283, 20 + Math.floor(r3 * 10.99)); }
      else if (u > E.v + t.rw.L.near + 1.5 && e > 0.945) put(x, z, 0.34, 0.42, 1, 0.62 + 0.3 * r2, r3 * 6.283, 31 + (r3 > 0.5 ? 1 : 0)); }
    return P;
  }
  /** what gives way when it is hit hard: young trees, birches, posts and boards. A grown trunk stops a car */
  function rwSnaps(k) { return k === 50 || k === 53 || (k > 5 && k < 10); }
  function rwStart(t) { rwInit(t, t.rlStage.world); }
  /** after the crests and dips are in the road: everything that stands on the ground */
  function rwDress(t) { t.obs = t.obs.filter(function (o) { return o.k !== 'narrow'; }); t._rnotes = null; t.props = rwProps(t); }
  /** how much of the edge is gravel verge: 0 on the road, 1 on what grows beside it. The wheels' grip and the picture both ask here */
  function rwEdge(t, s, lat) { var out = Math.abs(lat) - t.width / 2, i = clamp((s - t.S[0]) / 3, 0, t.N - 1.001), a = Math.floor(i), A = t.rw.side[lat > 0 ? 0 : 1], v = A.v[a] + (A.v[a + 1] - A.v[a]) * (i - a); return clamp((out - v + 0.15) / 0.75, 0, 1); }
