  /* ===== TERRAIN2 STAFF PILOT (staff preview only, behind ?terrain2; never in the live game or the server) =====
     An analytic road-corridor profile laid on top of the existing 12 m terrain, one course only (Cedar Touge, 12 Dec 2026).
     Uphill side: shoulder, V-shaped drainage ditch, cut-in bank (max ~32 deg), bench that rounds into the existing hillside.
     Downhill side: gravel shoulder, fill embankment down to a natural toe line that runs back into the existing slope.
     Everything is computed from the generated course (deterministic for its seed) AFTER the course is built, so the road,
     its width and height, checkpoints, shortcuts and boundaries are exactly those of the normal course. */
  var T2 = { S: 0.62, UE: 26, FL: 6, GS: 0.055 };
  function t2smax(a, b, k) { var h = clamp(0.5 + 0.5 * (a - b) / k, 0, 1); return b + (a - b) * h + k * h * (1 - h); }
  function t2smin(a, b, k) { return -t2smax(-a, -b, k); }
  function terrainH(t, x, z) { var h = terrainH0(t, x, z); return t.t2 ? h + t2D(t, surface(t, x, z, undefined, _t2s), h) : h; }
  var _t2s = {};
  /** the change in ground height at a point (sf: surface() of the point, e: the existing terrain height there) */
  function t2D(t, sf, e) {
    var P = t.t2, half = t.width / 2, u = Math.abs(sf.lat) - half; if (u <= 0.25 || u >= P.uMax) return 0;
    var A = P.side[sf.lat > 0 ? 0 : 1], i = sf.idx, j = sf.along >= 0 ? Math.min(t.N - 1, i + 1) : Math.max(0, i - 1), f = Math.min(1, Math.abs(sf.along) / DS);
    var en = A.en[i] + (A.en[j] - A.en[i]) * f; if (en <= 0.002) return 0;
    var ue = A.ue[i] + (A.ue[j] - A.ue[i]) * f; if (u >= ue) return 0;
    var g = function (a) { return a[i] + (a[j] - a[i]) * f; }, c = g(A.c), hb = g(A.hb), r = g(A.r), D = g(A.D), us = g(A.us), Y = sf.y, S = T2.S;
    var rS = -0.08 - 0.035 * u, rSu = -0.08 - 0.035 * us;                                   // shoulder: a slight fall away from the tarmac
    // the ditch: an inner face falling gently over 2.1 m (about 12 degrees, so a car that stops in it can drive back out), an outer face climbing at the bank slope, a rounded bottom
    var WI = 2.1, ub = us + WI, Li = rSu - (D + rSu) * (u - us) / WI, Lo = -D + S * (u - ub);
    var Ld = u < us ? rS : t2smax(Li, Lo, 0.28);
    // uphill (cut): the outer face carries on up to a rounded crest, then the ground keeps climbing gently back into the existing hillside (never below it)
    var uc = ub + (hb + D) / S + 0.6, Lb = hb + 0.18 * Math.sin(sf.s * 0.047 + P.ph) + (r - hb) * clamp((u - uc) / Math.max(2, ue - 2 - uc), 0, 1), cap = Math.max(Lb, e - Y), Tup = Y + (u < us ? rS : t2smin(Ld, cap, 0.9));
    // downhill (fill): a wider shoulder, then a recoverable 1:4 slope for its first ~1.1 m of fall, steepening to about 29 degrees, down to a toe line that runs back up into the existing slope; never above the existing ground
    var usd = Math.max(us + 0.6, 2.6), xe = u - usd, Le = u < usd ? rS : (-0.08 - 0.035 * usd) - 0.25 * xe - 0.3 * 0.8 * Math.log(1 + Math.exp((xe - 4.4) / 0.8)), Lt = r + T2.GS * (ue - u), Tdn = t2smin(e, Y + t2smax(Le, Lt, 0.5), 0.3);
    // in between: a shallow swale that runs back up to the existing ground
    var Df = 0.32, Lfi = rSu - (Df + rSu) * (u - us) / WI, Lfo = -Df + 0.4 * (u - ub), Tf = t2smin(Y + (u < us ? rS : t2smax(Lfi, Lfo, 0.3)), e, 0.25);
    var wu = smoothstep(0.25, 0.75, c), wd = smoothstep(0.25, 0.75, -c), wf = Math.max(0, 1 - wu - wd);
    var T = wu * Tup + wd * Tdn + wf * Tf;
    var fade = (1 - smoothstep(ue - T2.FL, ue, u)) * smoothstep(0.25, 0.7, u);
    return (T - e) * fade * en;
  }
  function t2Ground(t, x, z, out) { var h = terrainH0(t, x, z); return t.t2 ? h + t2D(t, out, h) : h; }
  /** switch the profile on for a generated course (after it is built, so nothing about the course itself changes) */
  function t2Enable(t) {
    if (!t || t.t2 || !t.terrain) return false;
    var N = t.N, half = t.width / 2, S = t.surf, tmp = {}, ph = (hashSeed(t.seedStr + ':t2') % 6283) / 1000, sides = [], sd, i, k;
    var blur = function (a, r) { var o = new Float64Array(N); for (var q = 0; q < N; q++) { var s = 0, w = 0; for (var m = Math.max(0, q - r); m <= Math.min(N - 1, q + r); m++) { var ww = r + 1 - Math.abs(m - q); s += a[m] * ww; w += ww; } o[q] = s / w; } return o; };
    var minf = function (a, r) { var o = new Float64Array(N); for (var q = 0; q < N; q++) { var m0 = 1e9; for (var m = Math.max(0, q - r); m <= Math.min(N - 1, q + r); m++) m0 = Math.min(m0, a[m]); o[q] = m0; } return o; };
    var stats = { maskCliff: 0, maskCut: 0, maskWater: 0, maskGravel: 0, maskClear: 0, maskRamp: 0 };
    for (sd = 0; sd < 2; sd++) {
      var sg = sd === 0 ? 1 : -1, en0 = new Float64Array(N), ue0 = new Float64Array(N), r0 = new Float64Array(N), us0 = new Float64Array(N);
      for (i = 0; i < N; i++) {
        var nx = t.TZ[i], nz = -t.TX[i], ok = 1, clear = T2.UE + 12;
        for (var u = 1; u <= T2.UE + 12; u += 1) { var x = t.X[i] + nx * sg * (half + u), z = t.Z[i] + nz * sg * (half + u), kn = nearest(t, x, z, i), kf = nearest(t, x, z);
          if (Math.abs(kn - i) > 6 || Math.abs(kf - i) > 6) { clear = u - 1; break; } }
        if (clear < T2.UE + 12) stats.maskClear += clear < 14 ? 1 : 0;
        var ue = Math.min(T2.UE, clear - 1);
        for (k = 0; k < (t.cliffs || []).length; k++) { var cl = t.cliffs[k]; if (cl.side * sg > 0 && i >= cl.i0 - 10 && i <= cl.i1 + 10) { ok = 0; stats.maskCliff++; } }
        if (S && ((sg > 0 ? S.roL : S.roR)[i])) { ok = 0; stats.maskGravel++; }
        for (u = 0; ok && u <= ue + 6; u += 2) { var x2 = t.X[i] + nx * sg * (half + u), z2 = t.Z[i] + nz * sg * (half + u);
          if (cutDist(t, x2, z2) < 11) { ok = 0; stats.maskCut++; }
          for (k = 0; ok && k < t.water.length; k++) { var w = t.water[k], wu2 = (x2 - w.x) * w.c + (z2 - w.z) * w.s, ww2 = -(x2 - w.x) * w.s + (z2 - w.z) * w.c; if ((wu2 / w.rx) * (wu2 / w.rx) + (ww2 / w.rz) * (ww2 / w.rz) < 2.6) { ok = 0; stats.maskWater++; } }
          for (k = 0; ok && k < t.ramps.length; k++) { var rp = t.ramps[k]; if (DM.hypot(x2 - rp.x, z2 - rp.z) < 40) { ok = 0; stats.maskRamp++; } } }
        if (ue < 14) ok = 0;
        en0[i] = ok; ue0[i] = Math.max(14, ue);
        var sr = 0; for (u = ue - 4; u <= ue; u += 2) { var x3 = t.X[i] + nx * sg * (half + u), z3 = t.Z[i] + nz * sg * (half + u); sr += terrainH0(t, x3, z3) - t.Y[i]; } r0[i] = sr / 3;
        var kw = S ? KERB[(sg > 0 ? S.kL : S.kR)[i]] : null; us0[i] = Math.max(1.0, kw ? kw.w + 0.35 : 0);
      }
      var en = blur(minf(en0, 7), 6), ueA = blur(minf(ue0, 8), 5), rA = blur(r0, 6), usA = blur(minf(us0.map(function (v) { return -v; }), 4).map(function (v) { return -v; }), 3);
      var cA = new Float64Array(N), hbA = new Float64Array(N), DA = new Float64Array(N);
      for (i = 0; i < N; i++) { cA[i] = clamp(rA[i] / 1.6, -1, 1); hbA[i] = clamp(0.72 * rA[i], 0.5, 3.4); DA[i] = 0.45 + 0.06 * DM.sin(t.S[i] * 0.021 + ph * 2 + sd) + 0.03 * DM.sin(t.S[i] * 0.083 + ph); }
      sides.push({ en: en, ue: ueA, r: rA, c: blur(cA, 3), hb: blur(hbA, 3), D: DA, us: usA });
    }
    t.t2 = { side: sides, uMax: T2.UE + 0.5, ph: ph, stats: stats };
    // trees and rocks stand on the new ground (same positions, same sizes)
    var P = t.props, moved = 0, dmax = 0; if (P) for (k = 0; k < P.x.length; k++) { var y0 = P.y[k], y1 = terrainH(t, P.x[k], P.z[k]); if (Math.abs(y1 - y0) > 1e-4) { P.y[k] = y1; moved++; dmax = Math.max(dmax, Math.abs(y1 - y0)); } }
    stats.propsMoved = moved; stats.propsMaxDy = +dmax.toFixed(2);
    var on = [0, 0]; for (sd = 0; sd < 2; sd++) for (i = 0; i < N; i++) if (sides[sd].en[i] > 0.5) on[sd]++; stats.coverage = [+(on[0] / N).toFixed(3), +(on[1] / N).toFixed(3)];
    return true;
  }

  /** (staff preview only) the race AI with a recovery step. On the tarmac, or whenever it is moving, it is exactly strongPilot.
      Off the road and stalled (or pointing well away from the road) it backs up, steering so the nose swings toward the road,
      for up to 2 s, then drives on with strongPilot. Not used by the game, the server or course generation. */
  function t2Pilot(s, t, st) {
    var b = strongPilot(s, t), half = t.width / 2, off = Math.abs(s.lat) - half;
    var j = Math.min(t.N - 1, s.idx + 4), dx = t.X[j] - s.x, dz = t.Z[j] - s.z, fx = DM.sin(s.yaw), fz = DM.cos(s.yaw), ang = DM.atan2(dx * fz - dz * fx, dx * fx + dz * fz);
    if (st.cool > 0) st.cool--;
    if (st.rev > 0) { st.rev--; if ((Math.abs(ang) < 1.0 && st.rev > 10) || (s.u < -3.5 && st.rev > 10)) st.rev = 10; if (st.rev === 0) st.cool = 360; return B_BRK | (ang > 0 ? B_LEFT : B_RIGHT); }       // reversing: opposite lock swings the nose toward the road
    if (off > 0.5 && Math.abs(s.u) < 0.6 && (b & B_THR)) st.slow = (st.slow || 0) + 1; else st.slow = 0;                    // stalled off the road with the throttle down
    if (off > 0.5 && Math.abs(s.u) < 1.5 && Math.abs(ang) > 2.2) st.away = (st.away || 0) + 1; else st.away = 0;            // crawling off the road with the nose pointing away from it
    if (!(st.cool > 0) && (st.slow > 180 || st.away > 180)) { st.slow = 0; st.away = 0; st.rev = 240; st.tries = (st.tries || 0) + 1; return B_BRK | (ang > 0 ? B_LEFT : B_RIGHT); }
    return b;
  }
  /* ===== end TERRAIN2 STAFF PILOT ===== */
