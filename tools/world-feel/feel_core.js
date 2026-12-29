  /* ===== WORLD FEEL (STAFF PREVIEW ONLY) =====
     Everything here is behind t.feel, which no race day sets. It adds three things and changes no engine, tire or gearing number:
       1. small bumps in the ground, on the road a little and off it a lot, the same for the wheels and for the picture (feelBump);
       2. for a car that has none of its own yet, one height and four springs that alone hold it up, on the ground and in the air (feelSpec, feelSprings);
       3. trees that break by how thick they are, low stones the wheels climb, and bushes that hold the car back (feelProps, feelTree, feelSoft). */
  function flH(i, k) { var h = Math.imul(i | 0, 374761393) + Math.imul(k | 0, 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
  function flN(x, z, k) { var i = Math.floor(x), j = Math.floor(z), f = x - i, g = z - j; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g); var q = Math.imul(j, 7919), p = Math.imul(j + 1, 7919), a = flH(i + q, k), b = flH(i + 1 + q, k), c = flH(i + p, k), d = flH(i + 1 + p, k); return (a * (1 - f) + b * f) * (1 - g) + (c * (1 - f) + d * f) * g - 0.5; }
  /* on: how uneven the paved road is, off: the ground beside it (m, roughly from the middle to a crest) */
  var FEEL = { forest: [0.007, 0.075], gorge: [0.007, 0.080], touge: [0.008, 0.075], mountain: [0.010, 0.085], alps: [0.008, 0.060], countryside: [0.010, 0.070], circuit: [0.003, 0.040], industrial: [0.008, 0.050], desert: [0.009, 0.080], canyon: [0.009, 0.090], beach: [0.006, 0.060] };
  function feelKind(t) { return FEEL[t.theme] || FEEL[t.look] || FEEL[t.biome] || FEEL.forest; }
  /** height of the ground over its smooth shape. u: how far outside the edge of the road (m), below zero on it. Long swells first, then humps a wheel can fall between, then stones and tufts */
  function feelBump(t, x, z, u) {
    var K = t._fk || (t._fk = feelKind(t)), w = smoothstep(0.1, 2.6, u), on = K[0] * (1 - w), off = K[1] * w, h = 0;
    if (on > 0) h += on * (1.5 * flN(x / 6.1, z / 6.1, 301) + 0.8 * flN(x / 2.3, z / 2.3, 302));
    if (off > 0) h += off * (1.15 * flN(x / 7.3, z / 7.3, 303) + 0.62 * flN(x / 2.7, z / 2.7, 304) + 0.20 * flN(x / 0.95, z / 0.95, 305));
    return h;
  }
  /** the car's own numbers, and what its suspension needs to be the only thing that holds it up. The springs are the car's. New: how far a wheel can hang (droop) and be pressed (bump), dampers that open on a sharp hit as a real racing damper does (knee, high), and a stop that catches the last of the travel without throwing the car back (stop) */
  function feelSpec(t) {
    var D = t.drift === true ? (t.drift2 === true ? (t.drift4 === true ? (t.drift9 === true ? DCAR_DRIFT9 : t.drift6 === true ? DCAR_DRIFT6 : t.drift5 === true ? DCAR_DRIFT5 : DCAR_DRIFT4) : DCAR_DRIFT2) : DCAR) : (t.gt3r7 === true ? DCAR_GT3R7 : t.gt3r5 === true ? DCAR_GT3R5 : t.gt3r4 === true ? DCAR_GT3R4 : t.gt3r3 === true ? DCAR_GT3R3 : t.gt3r2 === true ? DCAR_GT3R2 : t.gt3r1 === true ? DCAR_GT3R1 : t.race3 === true ? DCAR_RACE3 : (t.race2 === true ? DCAR_RACE2 : DCAR_RACE)), S = D.susp || { rcF: 0, rcR: 0, ad: 0, as: 0, bump: 1, reb: 1 };
    var f = function (c) { return Object.freeze({ bl: c * S.bump, bh: c * S.bump * 0.42, rl: c * S.reb, rh: c * S.reb * 0.95 }); };
    return Object.freeze(Object.assign({}, D, { feel: true, droop: 0.095, bump: 0.075, bumpK: 5, damp: Object.freeze({ knee: 0.22, f: f(D.cF), r: f(D.cR) }), stop: Object.freeze({ c: 7000, loss: 0.88, from: 0.040, zone: 0.05 }) }));
  }
  /** one sub-step of the four springs: loads on the tires (Fz) and forces on the body (dF). A wheel carries load while its leg is long enough to reach the ground and none when it is not; nothing here asks whether the car is in the air */
  function feelSprings(s, D, X, Y, h, k, n, dF, Fz, f0f, f0r) {
    var V = s.sGv, c, C = D.damp, S = D.stop;
    for (c = 0; c < 4; c++) { var hc = s.sZ - s.sTh * X[c] + s.sPh * Y[c], road = s.sG[c] - V[c] * (n - 1 - k) / n, d = road - hc, v = (d - s.sDp[c]) / h, F = c < 2; if (k === 0 && !s.sInit) v = 0; s.sDp[c] = d;
      var f = (F ? D.kF : D.kR) * d + damper(F ? C.f : C.r, C.knee, clamp(v, -8, 8)); if (d > D.bump) { var fb = (F ? D.kF : D.kR) * D.bumpK * (d - D.bump); f += v > 0 ? fb : fb * (1 - S.loss); } if (v > 0 && d > S.from) f += S.c * Math.min(v, 8) * Math.min(1, (d - S.from) / S.zone);
      dF[c] = f; s.sC[c] = d < -D.droop ? 0 : 1; s.sD[c] = d < -D.droop ? -D.droop : d; }
    var a = D.arbF * (s.sD[0] - s.sD[1]); dF[0] += a; dF[1] -= a; a = D.arbR * (s.sD[2] - s.sD[3]); dF[2] += a; dF[3] -= a; s.sInit = 1;
    for (c = 0; c < 4; c++) { var f0 = c < 2 ? f0f : f0r, fU = D.unsprung * 9.81; if (dF[c] < -(f0 - fU)) dF[c] = -(f0 - fU); Fz[c] = s.sC[c] ? f0 + dF[c] : 0; if (!s.sC[c]) dF[c] = -f0; }
    /* the floor: a car across a ridge, or one that has used all its travel, sits on it. It pushes at the middle, takes load off the wheels and drags (feelStep) */
    var pen = -s.sZ - 0.14; s.fBel = 0; if (pen > 0 && Math.abs(s.sPh) < 0.6) { s.fBel = Math.max(0, 260000 * pen - 9000 * clamp(s.sZv, -8, 8)); for (c = 0; c < 4; c++) dF[c] += s.fBel / 4; }
  }
/*@SHARED*/
  /** the trees of a course as thick as they are drawn: 26 to 60 cm across. The course's own numbers (76 to 120 cm) were chosen for the old models */
  function feelProps(t) { var P = t.props, i; if (!P || t.biome === 'industrial') return; for (i = 0; i < P.n; i++) if (P.kind[i] !== 1) P.r[i] = 0.13 + 0.17 * clamp((P.r[i] - 0.38) / 0.22, 0, 1); }
  /** what it takes to break a trunk (J): it grows with the cube of its thickness. A 10 cm sapling goes at walking speed, 26 cm at about 30 mph, 40 cm at about 55, 60 cm at about 100 */
  function feelTree(r) { return 5.0e7 * r * r * r; }
  /** a fence post or a board (Rally: sp 50, 53) is thin wood in soft ground, whatever its thickness says */
  function feelE(P, p) { return P.sp && (P.sp[p] === 50 || P.sp[p] === 53) ? 900 : feelTree(P.r[p]); }
  /** the car meets a tree: does it break? px, pz: where the body touches, from its middle; nx, nz: away from the tree. What counts is the speed of that corner and how much of the car stands behind it. A trunk that breaks takes its energy out of the car at that place, so a corner hit also turns the car; one that does not is left to the ordinary crash. Gives the hit (m/s), or 0 */
  function feelHit(s, P, p, nx, nz, px, pz) {
    var M = s.track.vehicle.mass, kz = CAR.kz, fx = DM.sin(s.yaw), fz = DM.cos(s.yaw), arm = pz * nx - px * nz, w = -((s.u * fx + s.v * fz) * nx + (s.u * fz - s.v * fx) * nz + s.r * arm), Me = M / (1 + arm * arm / kz), E = feelE(P, p); if (w <= 0 || 0.5 * Me * w * w <= E) return 0;
    var J = Me * (w - Math.sqrt(w * w - 2 * E / Me)) / M; s.u += J * (nx * fx + nz * fz); s.v += J * (nx * fz - nz * fx); s.r = clamp(s.r + arm * J / kz, -9, 9); s.felled[p] = 1; s.felledList.push(p); return J;
  }
  /** bushes beside the road, the same for everyone: they are drawn exactly where they are felt. x, z, r: how wide, h: how high, k: how much they hold (N over their width) */
  function feelSoft(t) {
    var S = { n: 0, x: [], z: [], r: [], h: [], k: [], q: [], grid: {} }, B = { forest: 1, gorge: 1, touge: 0.9, mountain: 0.6, alps: 0.35, countryside: 0.9, circuit: 0.15, industrial: 0.4, desert: 0.9, canyon: 0.7, beach: 0.9 }[t.theme || t.look || t.biome] || 0.7, i, sg, half = t.width / 2, P = t.props, g = {};
    for (i = t.startIdx + 12; i < t.finishIdx - 8; i++) for (sg = 0; sg < 2; sg++) { var q = i * 2 + sg; if (flH(q, 311) > 0.34 * B * (0.25 + 1.5 * (flN(i / 14, sg * 40, 312) + 0.5))) continue;
      var u = 3.4 + 15 * flH(q, 313) * flH(q, 314) + (t.rw ? 2.6 : 0), lat = (sg ? -1 : 1) * (half + u), a = flH(q, 315) * 3, j = Math.min(t.N - 1, i + 1), x = t.X[i] + t.TZ[i] * lat + t.TX[i] * a, z = t.Z[i] - t.TX[i] * lat + t.TZ[i] * a, n = nearest(t, x, z), r = 0.42 + 0.55 * flH(q, 316), ok = true, e;
      if (Math.abs(n - i) > 4 || (t.surf && !t.rally && (sg ? t.surf.roR : t.surf.roL)[i] !== t.surf.base && u < 11) || (t.cuts && t.cuts.length && cutDist(t, x, z) < 5)) continue;
      if (Math.abs(groundAt(t, x, z, n, g).gy - t.Y[n]) > 7 || (t.water && t.water.length && waterDepthAt(t, x, z) > 0)) continue;
      if (P && P.n) { var L, cx = Math.floor(x / PCELL), cz = Math.floor(z / PCELL), a1, b1; for (a1 = -1; a1 <= 1 && ok; a1++) for (b1 = -1; b1 <= 1 && ok; b1++) { L = P.grid[(cx + a1) + ',' + (cz + b1)]; if (L) for (e = 0; e < L.length; e++) if (DM.hypot(x - P.x[L[e]], z - P.z[L[e]]) < P.r[L[e]] + r + 0.3) { ok = false; break; } } } if (!ok) continue;
      e = S.n++; S.x.push(x); S.z.push(z); S.r.push(r); S.h.push(r * (1.15 + 0.6 * flH(q, 317))); S.k.push(2600 + 5200 * r * flH(q, 318)); S.q.push(flH(q, 319)); L = Math.floor(x / 8) + ',' + Math.floor(z / 8); (S.grid[L] || (S.grid[L] = [])).push(e); }
    /* the marker posts the game stands beside the road every 24 m (16 in the open biomes): thin plastic, but not air. t: 1 a post */
    S.t = []; for (i = 0; i < S.n; i++) S.t.push(0); if (!t.rally) { var gap = t.biome === 'desert' || t.biome === 'canyon' || t.biome === 'industrial' ? 16 : 24, s, id = 0; for (s = 14; s < t.S[t.N - 1] - 70; s += gap) { while (id < t.N - 1 && t.S[id] < s) id++; for (sg = -1; sg <= 1; sg += 2) { var px = t.X[id] + t.TZ[id] * sg * (half + 1.2), pz = t.Z[id] - t.TX[id] * sg * (half + 1.2), K; if (cutDist(t, px, pz) < 11 || waterDepthAt(t, px, pz) > 0) continue; e = S.n++; S.x.push(px); S.z.push(pz); S.r.push(0.08); S.h.push(1.1); S.k.push(0); S.q.push(0); S.t.push(1); K = Math.floor(px / 8) + ',' + Math.floor(pz / 8); (S.grid[K] || (S.grid[K] = [])).push(e); } } }
    return S;
  }
  /** once a tick: a bush under the nose or the sills holds the car back while it is being pushed over, on the side it is on; run down, it holds less. It never stops a car and never lifts it off its wheels */
  function feelStep(s, t, ev, dt) {
    var S = t.soft; if (!S || s.phase !== 'racing' && s.phase !== 'finished') return; if (!s.softDown) { s.softDown = {}; s.softList = []; } if (s.rb || s.y - s.gy > 1.0) return;
    var fx = DM.sin(s.yaw), fz = DM.cos(s.yaw), cx = Math.floor(s.x / 8), cz = Math.floor(s.z / 8), a, b, e, L, sp = DM.hypot(s.u, s.v), M = t.vehicle.mass, I = M * (t.vehicle.izK || 3.6); if (sp < 0.3) return;
    if (s.fBel > 0) { var db = Math.min(sp, 0.45 * s.fBel / M * dt); s.u -= db * s.u / sp; s.v -= db * s.v / sp; if (s.fBel > 4000 && sp > 5) ev.scrape = Math.max(ev.scrape || 0, sp * 0.6); }
    for (a = -1; a <= 1; a++) for (b = -1; b <= 1; b++) { L = S.grid[(cx + a) + ',' + (cz + b)]; if (L) for (var q = 0; q < L.length; q++) { e = L[q]; var dx = S.x[e] - s.x, dz = S.z[e] - s.z, lz = dx * fx + dz * fz, lx = dx * fz - dz * fx, r = S.r[e]; if (lz > 2.25 + r || lz < -2.3 - r || Math.abs(lx) > 0.95 + r) continue;
      if (S.t[e] === 1) { if (s.softDown[e] === undefined && lz > -1.5) { s.softDown[e] = s.tick; var J = Math.min(sp * 0.3, 900 / (M * Math.max(sp, 3))); s.u -= J * s.u / sp; s.v -= J * s.v / sp; s.r += J * clamp(lx, -1, 1) * M / I; ev.post = sp; } continue; }       /* a post: 900 J to bend it flat */
      var w = clamp((0.95 + r - Math.abs(lx)) / (2 * r), 0, 1), dn = s.softDown[e] === undefined ? 1 : 0.22, F = Math.min(S.k[e] * w * dn * (0.7 + sp / 30), M * sp / dt * 0.2), ux = s.u / sp, vx = s.v / sp; if (lz > -1.2 || dn < 1) { s.u -= F / M * ux * dt; s.v -= F / M * vx * dt; s.r += F * clamp(lx, -1, 1) * ux / I * dt; }
      if (dn === 1 && lz < 1.6) { s.softDown[e] = s.tick; s.softList.push(e); } if (dn === 1) ev.brush = Math.max(ev.brush || 0, sp * w * r); } }
  }
  /** switches a finished course to the new feel */
  function feelOn(t) { if (!t || t.feel) return t; t.feel = true; if (!t.vehicle) { t.vehicle = feelSpec(t); feelProps(t); } t.soft = feelSoft(t); return t; }
