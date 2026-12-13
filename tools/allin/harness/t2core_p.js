  /* ===== TERRAIN2 STAFF PILOT (staff preview only, behind ?terrain2; never in the live game or the server) =====
     An analytic road-corridor profile laid on top of the existing 12 m terrain, one course only (Cedar Touge, 12 Dec 2026).
     Uphill side: shoulder, V-shaped drainage ditch, cut-in bank (max ~32 deg), bench that rounds into the existing hillside.
     Downhill side: gravel shoulder, fill embankment down to a natural toe line that runs back into the existing slope.
     Everything is computed from the generated course (deterministic for its seed) AFTER the course is built, so the road,
     its width and height, checkpoints, shortcuts and boundaries are exactly those of the normal course. */
  var T2 = { S: 0.62, UE: 26, FL: 6, GS: 0.055 };
  /* BIOME PROFILES (staff all-in build): data that drives the Terrain2 corridor and the RD2 crown/bank per course. Selection = terrain biome base, then the environmental look on top
     (track.biome and track.look/theme are separate). The Touge look is the exact reference values (the original pilot), so the Touge course is unchanged. */
  var BP_REF = { S: 0.62, UE: 26, FL: 6, GS: 0.055, D0: 0.45, hbK: 0.72, hbMax: 3.4, WI: 2.1, Df: 0.32, crown: -0.02, bmin: 0.03, bmax: 0.08, r0: 260, r1: 180 };
  var BP_BIOME = { mountain: { S: 0.66, UE: 28, D0: 0.48, hbK: 0.78, hbMax: 3.6, bmin: 0.035, bmax: 0.085 }, canyon: { S: 0.80, UE: 28, D0: 0.34, hbK: 0.9, hbMax: 4.0, WI: 1.8, bmax: 0.07 },
    forest: { S: 0.55, UE: 22, D0: 0.55, hbK: 0.7, WI: 2.3, Df: 0.38, bmax: 0.06 }, countryside: { S: 0.40, UE: 22, D0: 0.60, hbK: 0.5, hbMax: 2.2, WI: 2.8, Df: 0.45, GS: 0.04, crown: -0.025, bmin: 0.02, bmax: 0.05 },
    desert: { S: 0.34, UE: 24, D0: 0.30, hbK: 0.45, hbMax: 1.8, WI: 3.2, Df: 0.22, GS: 0.03, crown: -0.015, bmin: 0.02, bmax: 0.04 }, industrial: { S: 0.50, UE: 18, D0: 0.42, hbK: 0.5, hbMax: 2.0, WI: 1.9, Df: 0.30, bmin: 0.01, bmax: 0.03 } };
  var BP_LOOK = { touge: { S: 0.62, UE: 26, D0: 0.45, hbK: 0.72, hbMax: 3.4, WI: 2.1, Df: 0.32, crown: -0.02, bmin: 0.03, bmax: 0.08 }, alps: { S: 0.72, UE: 30, D0: 0.5, hbK: 0.8, hbMax: 3.8 },
    beach: { S: 0.28, D0: 0.20, WI: 3.4, Df: 0.18, crown: -0.015, bmin: 0.015, bmax: 0.03 }, circuit: { S: 0.45, UE: 20, D0: 0.28, WI: 2.6, Df: 0.20, bmin: 0.04, bmax: 0.09, r0: 320, r1: 200 } };
  function t2Profile(t) { var o = {}, k, b = BP_BIOME[t.biome] || {}, l = BP_LOOK[t.theme] || {}; for (k in BP_REF) o[k] = BP_REF[k]; for (k in b) o[k] = b[k]; for (k in l) o[k] = l[k]; o.name = (t.biome || '?') + (t.theme ? '+' + t.theme : ''); if (typeof window !== 'undefined' && window.__bpForce && BP_LOOK[window.__bpForce]) { for (k in BP_REF) o[k] = BP_REF[k]; for (k in BP_LOOK[window.__bpForce]) o[k] = BP_LOOK[window.__bpForce][k]; o.name = 'forced:' + window.__bpForce; } if (t.__bpForce) { o = {}; for (k in BP_REF) o[k] = BP_REF[k]; for (k in BP_LOOK.touge) o[k] = BP_LOOK.touge[k]; o.name = 'touge-ref (forced)'; } return o; }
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
    var g = function (a) { return a[i] + (a[j] - a[i]) * f; }, c = g(A.c), hb = g(A.hb), r = g(A.r), D = g(A.D), us = g(A.us), Y = sf.y + (t.rd2 ? rdDH(t, sf, sf.lat) : 0), S = P.pr.S;       // (RD2: the corridor starts from the road's own edge height)
    var rS = -0.08 - 0.035 * u, rSu = -0.08 - 0.035 * us;                                   // shoulder: a slight fall away from the tarmac
    // the ditch: an inner face falling gently over 2.1 m (about 12 degrees, so a car that stops in it can drive back out), an outer face climbing at the bank slope, a rounded bottom
    var WI = P.pr.WI, ub = us + WI, Li = rSu - (D + rSu) * (u - us) / WI, Lo = -D + S * (u - ub);
    var Ld = u < us ? rS : t2smax(Li, Lo, 0.28);
    // uphill (cut): the outer face carries on up to a rounded crest, then the ground keeps climbing gently back into the existing hillside (never below it)
    var uc = ub + (hb + D) / S + 0.6, Lb = hb + 0.18 * Math.sin(sf.s * 0.047 + P.ph) + (r - hb) * clamp((u - uc) / Math.max(2, ue - 2 - uc), 0, 1), cap = Math.max(Lb, e - Y), Tup = Y + (u < us ? rS : t2smin(Ld, cap, 0.9));
    // downhill (fill): a wider shoulder, then a recoverable 1:4 slope for its first ~1.1 m of fall, steepening to about 29 degrees, down to a toe line that runs back up into the existing slope; never above the existing ground
    var usd = Math.max(us + 0.6, 2.6), xe = u - usd, Le = u < usd ? rS : (-0.08 - 0.035 * usd) - 0.25 * xe - 0.3 * 0.8 * Math.log(1 + Math.exp((xe - 4.4) / 0.8)), Lt = r + P.pr.GS * (ue - u), Tdn = t2smin(e, Y + t2smax(Le, Lt, 0.5), 0.3);
    // in between: a shallow swale that runs back up to the existing ground
    var Df = P.pr.Df, Lfi = rSu - (Df + rSu) * (u - us) / WI, Lfo = -Df + 0.4 * (u - ub), Tf = t2smin(Y + (u < us ? rS : t2smax(Lfi, Lfo, 0.3)), e, 0.25);
    var wu = smoothstep(0.25, 0.75, c), wd = smoothstep(0.25, 0.75, -c), wf = Math.max(0, 1 - wu - wd);
    var T = wu * Tup + wd * Tdn + wf * Tf;
    var fade = (1 - smoothstep(ue - P.pr.FL, ue, u)) * smoothstep(0.25, 0.7, u);
    return (T - e) * fade * en;
  }
  function t2Ground(t, x, z, out) { var h = terrainH0(t, x, z); return t.t2 ? h + t2D(t, out, h) : h; }
  /** switch the profile on for a generated course (after it is built, so nothing about the course itself changes) */
  function t2Air(t) { if (!t) return false; t.air2 = true; air2Install(); return true; }
  function t2Enable(t) {
    if (!t || t.t2 || !t.terrain) return false; var PR = t2Profile(t);
    var N = t.N, half = t.width / 2, S = t.surf, tmp = {}, ph = (hashSeed(t.seedStr + ':t2') % 6283) / 1000, sides = [], sd, i, k;
    var blur = function (a, r) { var o = new Float64Array(N); for (var q = 0; q < N; q++) { var s = 0, w = 0; for (var m = Math.max(0, q - r); m <= Math.min(N - 1, q + r); m++) { var ww = r + 1 - Math.abs(m - q); s += a[m] * ww; w += ww; } o[q] = s / w; } return o; };
    var minf = function (a, r) { var o = new Float64Array(N); for (var q = 0; q < N; q++) { var m0 = 1e9; for (var m = Math.max(0, q - r); m <= Math.min(N - 1, q + r); m++) m0 = Math.min(m0, a[m]); o[q] = m0; } return o; };
    var stats = { maskCliff: 0, maskCut: 0, maskWater: 0, maskGravel: 0, maskClear: 0, maskRamp: 0 };
    for (sd = 0; sd < 2; sd++) {
      var sg = sd === 0 ? 1 : -1, en0 = new Float64Array(N), ue0 = new Float64Array(N), r0 = new Float64Array(N), us0 = new Float64Array(N);
      for (i = 0; i < N; i++) {
        var nx = t.TZ[i], nz = -t.TX[i], ok = 1, clear = PR.UE + 12;
        for (var u = 1; u <= PR.UE + 12; u += 1) { var x = t.X[i] + nx * sg * (half + u), z = t.Z[i] + nz * sg * (half + u), kn = nearest(t, x, z, i), kf = nearest(t, x, z);
          if (Math.abs(kn - i) > 6 || Math.abs(kf - i) > 6) { clear = u - 1; break; } }
        if (clear < PR.UE + 12) stats.maskClear += clear < 14 ? 1 : 0;
        var ue = Math.min(PR.UE, clear - 1);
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
      for (i = 0; i < N; i++) { cA[i] = clamp(rA[i] / 1.6, -1, 1); hbA[i] = clamp(PR.hbK * rA[i], 0.5, PR.hbMax); DA[i] = PR.D0 + 0.06 * DM.sin(t.S[i] * 0.021 + ph * 2 + sd) + 0.03 * DM.sin(t.S[i] * 0.083 + ph); }
      sides.push({ en: en, ue: ueA, r: rA, c: blur(cA, 3), hb: blur(hbA, 3), D: DA, us: usA });
    }
    t.t2 = { side: sides, uMax: PR.UE + 0.5, ph: ph, stats: stats, pr: PR };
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

  /* ===== AIR2 STAFF EXPERIMENT (staff preview only; track.air2): airborne attitude, landings with consequences, and cliff falls without the mid-air reset.
     Physics changes, so ranked-incompatible by design: never on a ranked course, never on the server. */
  var AIR2 = { installed: false }, _a2a = {};
  function air2Install() {
    if (AIR2.installed) return; AIR2.installed = true; var step0 = Sim.prototype.step;
    Sim.prototype.step = function (bits) {
      var t = this.track; if (!t || !t.air2) return step0.call(this, bits);
      var wasG = this.grounded, air0 = this.airTicks || 0, rolled0 = this.rolled;
      var ev = step0.call(this, bits);
      if (this.phase !== 'racing' || ev.fell || ev.oob || ev.recovered) { this.aOn = false; return ev; }
      var fx = DM.sin(this.yaw), fz = DM.cos(this.yaw), A0 = groundAt(t, this.x, this.z, this.idx, _a2a).gy, Af = groundAt(t, this.x + fx * 1.2, this.z + fz * 1.2, this.idx, _a2a).gy, Ar = groundAt(t, this.x + fz * 0.9, this.z - fx * 0.9, this.idx, _a2a).gy;
      var gP = DM.atan((Af - A0) / 1.2), gR = DM.atan((Ar - A0) / 0.9), steep = (A0 - Af) / 1.2;       // falling away ahead of the car
      // a face steeper than the tyres can hold (about 42 degrees): the car does not drive down it, it leaves it and falls
      if (this.grounded && steep > 0.9 && Math.abs(this.lat) > t.width / 2 + 1) { this.grounded = false; this.y += 0.05; this.aSteep = (this.aSteep || 0) + 1; }
      if (!wasG && this.grounded && air0 > 12 && !rolled0) {                // a landing: judged on the speed into the ground and how far the body is from the ground's own angle
        var iv = Math.max(0, ev.land || 0), dP = (this.aP || gP) - gP, dR = (this.aR || gR) - gR; this.aLast = { iv: +iv.toFixed(2), dP: +dP.toFixed(2), dR: +dR.toFixed(2) };
        if (Math.abs(dR) > 0.75 || iv > 24) { this.lean = clamp(dR, -1.2, 1.2); this.leanV = dR * 2; this.tip(dR >= 0 ? 1 : -1, ev); this.aLast.out = 'tumble'; }
        else if (dP < -0.85 && iv > 8) { this.tipPitch(ev, iv, Math.abs(this.u)); this.aLast.out = 'nose-in flip'; }
        else { var hard = clamp((iv - 7) / 14, 0, 1), side = clamp(Math.abs(dR) / 0.75, 0, 1), nose = clamp(Math.abs(dP) / 0.85, 0, 1);
          /* FOUR-CORNER LANDING (four-corner cars): the body arrives at its own attitude, so the corners meet the ground in turn. The body is handed to the
             car's own four springs and dampers already pitched and rolled the way it landed and moving down at the landing speed: the low corner compresses
             first and hardest, the others follow, and the dampers settle it (the model's own travel limits stop any corner going through its bump stop). */
          if (this.sZv !== undefined && this.sD) { var Dd = DCAR_RACE, hT = Dd.track / 2, Xc = [Dd.a1, Dd.a1, -Dd.a2, -Dd.a2], Yc = [hT, -hT, hT, -hT], hcs = [];
            for (var cq = 0; cq < 4; cq++) hcs.push(Math.sin(dP) * Xc[cq] + Math.sin(dR) * Yc[cq]);
            var ord = [0, 1, 2, 3].sort(function (a, b) { return hcs[a] - hcs[b]; });
            this.sZv = clamp(this.sZv - Math.min(3, iv * 0.32), -3, 3); this.sTh = clamp(-dP, -0.07, 0.07); this.sThv = clamp(this.sThv - (this.aPr || 0) * 0.8 - dP * 4, -4, 4); this.sPh = clamp(dR, -0.09, 0.09); this.sPhv = clamp(this.sPhv + (this.aRr || 0) * 0.8 + dR * 4, -4, 4);
            this.aLast.first = ['FL', 'FR', 'RL', 'RR'][ord[0]]; this.aLast.order = ord.map(function (q) { return ['FL', 'FR', 'RL', 'RR'][q]; }).join('>'); this.aLand = { t: 0, peak: [0, 0, 0, 0] }; }
          if (dP < -0.15) { this.u *= 1 - 0.12 * hard; } else if (dP > 0.15) { this.u *= 1 + 0.0 * hard; }       // nose-first digs in and costs more; tail-first rolls on
          this.u *= 1 - 0.35 * hard - 0.15 * nose * hard; this.v *= 1 - 0.3 * hard;
          if (side > 0.2) this.r = clamp(this.r + (dR > 0 ? 1 : -1) * side * (0.4 + 0.04 * Math.abs(this.u)), -3, 3);       // landing on one side: the car is knocked off its line
          if (hard > 0) { this.damage = (this.damage || 0) + hard * 0.25; ev.crash = Math.max(ev.crash || 0, hard * 10); }
          this.aLast.out = hard > 0.5 ? 'hard' : hard > 0 ? 'firm' : 'clean'; }
        this.aPr = 0; this.aRr = 0; this.aOn = false;
      }
      if (this.grounded && !this.rolled) {                                   // on the ground the body follows the ground; remember how fast that attitude is changing
        if (this.aGP === undefined) { this.aGP = gP; this.aGR = gR; }
        var kq = Math.min(1, DT / 0.08); this.aPr = (this.aPr || 0) + ((gP - this.aGP) / DT - (this.aPr || 0)) * kq; this.aRr = (this.aRr || 0) + ((gR - this.aGR) / DT - (this.aRr || 0)) * kq;
        this.aGP = gP; this.aGR = gR; this.aP = gP; this.aR = gR; this.aOn = false;
      } else if (!this.grounded && !this.rolled) {                          // in the air: the attitude carries on at the rate it had when the wheels left the ground (a little air damping), it is not frozen
        if (!this.aOn) { this.aOn = true; this.aP = this.aGP === undefined ? gP : this.aGP; this.aR = this.aGR === undefined ? gR : this.aGR; this.aPr = clamp(this.aPr || 0, -1.0, 1.0); this.aRr = clamp(this.aRr || 0, -1.0, 1.0); this.aStats = (this.aStats || 0) + 1;
          /* going off an edge, the wheels still on it act as a pivot while the rest of the car is already over the drop: the slower the car crosses the edge, the longer gravity turns it
             (about g x CG distance / (k^2 + a^2) for the time the wheelbase takes to clear the edge, ~11/speed rad/s). A car going fast barely rotates; one rolling off slowly tips well over. */
          var spd = Math.max(4, Math.abs(this.u)), edgeK = Math.min(1.6, 11 / spd), dropF = (A0 - Af) / 1.2, dropR = (A0 - Ar) / 0.9, dropL = (A0 - groundAt(t, this.x - fz * 0.9, this.z + fx * 0.9, this.idx, _a2a).gy) / 0.9;
          if (dropF > 0.5 || dropR > 0.5 || dropL > 0.5) { this.aPr = 0; this.aRr = 0; } else { this.aPr = clamp(this.aPr, -0.6, 0.6); this.aRr = clamp(this.aRr, -0.6, 0.6); }       // an edge: its own rotation replaces the ground-following rate (which only saw the edge as a spike)
          if (dropF > 0.5) this.aPr -= edgeK * clamp((dropF - 0.5) / 0.8, 0, 1);
          if (dropR > 0.5) this.aRr -= edgeK * 0.6 * clamp((dropR - 0.5) / 0.8, 0, 1); else if (dropL > 0.5) this.aRr += edgeK * 0.6 * clamp((dropL - 0.5) / 0.8, 0, 1);
          this.aLaunch = { u: +spd.toFixed(1), pitchRate: +this.aPr.toFixed(2), rollRate: +this.aRr.toFixed(2) }; }
        this.aPr -= 0.35 * this.aPr * DT; this.aRr -= 0.35 * this.aRr * DT; this.aP += this.aPr * DT; this.aR += this.aRr * DT;
      }
      if (this.aLand && this.sD) { this.aLand.t += DT; for (var cz = 0; cz < 4; cz++) this.aLand.peak[cz] = Math.max(this.aLand.peak[cz], this.sD[cz]); if (this.aLand.t > 0.6) { if (this.aLast) this.aLast.peak = this.aLand.peak.map(function (v) { return +v.toFixed(3); }); this.aLand = null; } }
      // below the road after a fall: once the car has come to rest (or after 6 s in the air) it is put back on the road, instead of being reset in mid-air
      var half = t.width / 2, sfY = this.surf && this.surf.y !== undefined ? this.surf.y : this.gy;
      if (Math.abs(this.lat) > half && this.y < sfY - 14) {
        if (!this.grounded && (this.airTicks || 0) > 720) { this.recover(); ev.fell = true; this.aFall = 0; return ev; }
        if (this.grounded && Math.hypot(this.u, this.v) < 1.0) { this.aFall = (this.aFall || 0) + 1; if (this.aFall > 300) { this.recover(); ev.fell = true; this.aFall = 0; } } else this.aFall = 0;
      } else this.aFall = 0;
      return ev;
    };
  }
  /* ===== end AIR2 ===== */

  /* ===== RD2 STAFF EXPERIMENT (staff preview only; track.rd2; ?rd2 in the address): a crowned road with banked corners, ONE surface for drawing and driving.
     Straights: 2% crossfall each way from a centre crown. Corners: the road turns into a single banked plane, 3-8% depending on the radius (tighter = more,
     only where the bend is a real one), raised on the outside, pivoting about the centre line so the road's centre height (its profile along the course) is
     unchanged. The change from crown to bank runs smoothly over about 30 m either side. groundAt() returns this surface on the tarmac; every drawn piece that
     sits on the road (road mesh, kerbs, run-offs, the terrain under the road, the wheel seating) reads the same function. */
  function rdEnable(t) {
    if (!t || t.rd2) return false; var N = t.N, sL = new Float64Array(N), sR = new Float64Array(N), i, k, PR = t2Profile(t), CROWN = PR.crown;
    var e = new Float64Array(N), ins = new Float64Array(N);
    for (i = 0; i < N; i++) { var j = Math.min(N - 1, i + 2), q = Math.max(0, i - 2), turn = (t.TX[j] - t.TX[q]) * t.TZ[i] - (t.TZ[j] - t.TZ[q]) * t.TX[i];
      var K = Math.abs(t.K[i]), R = K > 1e-6 ? 1 / K : 1e9; ins[i] = turn > 0 ? 1 : -1;       // +1: the inside of the bend is the +lat side
      e[i] = R < PR.r0 ? clamp(PR.bmin + (PR.bmax - PR.bmin) * clamp((PR.r1 - R) / 140, 0, 1), PR.bmin, PR.bmax) * smoothstep(PR.r0, PR.r0 - 60, R) : 0; }
    var blurA = function (a, r) { var o = new Float64Array(N); for (var q2 = 0; q2 < N; q2++) { var sm = 0, w = 0; for (var m = Math.max(0, q2 - r); m <= Math.min(N - 1, q2 + r); m++) { var ww = r + 1 - Math.abs(m - q2); sm += a[m] * ww; w += ww; } o[q2] = sm / w; } return o; };
    var bankR = new Float64Array(N), bankL = new Float64Array(N);
    for (i = 0; i < N; i++) { var b = e[i] / 0.08 > 0 ? 1 : 0, eo = e[i]; bankR[i] = b ? (ins[i] > 0 ? -eo : eo) : CROWN; bankL[i] = b ? (ins[i] > 0 ? eo : -eo) : CROWN; }
    sR = blurA(bankR, 10); sL = blurA(bankL, 10);       // ~30 m each way: crown to bank to crown with no sudden change
    t.rd2 = { sL: sL, sR: sR, crown: CROWN, pr: PR }; return true;
  }
  function rdDHAt(t, i, f, lat) { var P = t.rd2; if (!P) return 0; var half = t.width / 2, j = Math.min(t.N - 1, i + 1), a = Math.min(Math.abs(lat), half), sl = lat >= 0 ? P.sR[i] + (P.sR[j] - P.sR[i]) * f : P.sL[i] + (P.sL[j] - P.sL[i]) * f; return sl * a; }
  function rdDH(t, sf, lat) { var i = sf.idx, j = sf.along >= 0 ? Math.min(t.N - 1, i + 1) : Math.max(0, i - 1), f = Math.min(1, Math.abs(sf.along) / DS), P = t.rd2, half = t.width / 2, a = Math.min(Math.abs(lat), half);
    var sl = lat >= 0 ? P.sR[i] + (P.sR[j] - P.sR[i]) * f : P.sL[i] + (P.sL[j] - P.sL[i]) * f; return sl * a; }
  /* ===== end RD2 ===== */
  /* ===== end TERRAIN2 STAFF PILOT ===== */
