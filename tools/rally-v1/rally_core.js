  /* (RALLY 1, STAFF PREVIEW ONLY) a gravel stage and one shared rally setup. Everything here is behind t.rally === true, which no race day ever sets: Arcade, Realistic and Drift never reach it. */
  /** the rally car: numbers about a physical car and nothing else. INTERIM: rules carried over from preview 5.1, each with the stage that removes it */
  var SPEC_RALLY = {
    /* body */ mass: 1300, a1: 1.20, a2: 1.40, track: 1.62, cgH: 0.50, izK: 2.08, iPitch: 27720 / 13, iRoll: 6336 / 13, unsprung: 42, steerLock: 1.05,
    /* tires */ gravelTire: true, muF: 1.34, muR: 1.47, loadSens: 0.06, srPeak: 0.20, saPeakF: 0.21, saPeakR: 0.20, relax: 0.50, toe: 0.22, wheelR: 0.33, wheelI: 1.7,
    /* engine, about 475 hp, and six gears */ pwr: 0.70, torque: [[1000, 620], [2000, 770], [4000, 790], [5500, 760], [7000, 690], [8000, 600]], turbo: { r0: 1500, r1: 3400, up: 0.24, down: 0.55, off: 0.45, min: 0.35 }, rpmIdle: 1500, rpmLimit: 9000, engineI: 0.13, engineBrake: 600, gears: [2.75, 2.00, 1.55, 1.24, 1.02, 0.85], final: 5.0, reverse: 3.2, eff: 0.90, shiftUp: 7000, shiftDown: 3700, shiftTime: 0.06,
    /* driveline */ awd: { f: 0.50, c: 330, max: 2300, d: 90, dm: 420 }, lsd: { pre: 90, pwr: 0.42, cst: 0.08, max: 2000 },
    /* brakes */ brakeT: 11550, brkF: 0.74, brakeBias: 0.62, hbT: 3000,
    /* suspension */ kF: 41000, kR: 36000, cF: 3500, cR: 3100, arbF: 10000, arbR: 3000, bump: 0.15, droop: 0.13, bumpK: 5, heave: [-0.11, 0.22], susp: { rcF: 0.05, rcR: 0.08, ad: 0.05, as: 0.05, bump: 0.8, reb: 1.35 }, suspTau: 0.11,
    /* aero */ downCl: 1.3, downFront: 0.42, rollRes: 0.2,
    interim: { /* stage 2 */ dig: 2.4, d0: 0.28, d1: 0.50, /* stage 3 */ fs: 0.34, fr: 0.32, s0: 0.24, s1: 0.46, ccOpen: 0.76, ccBack: 0.24, fb: 0.02, ebMax: 1500 } };
  /** the grip curve of a tire on gravel. x: how hard it is slipping (1 = nominal peak), q: how loose the ground is there (0 swept hard, 1 deep and loose).
      Two parts: rubber on the packed base, which comes quickly and then stays, and stones piling up in front of the sliding tread, which builds later and eases off slowly. */
  function rallyTire(x, q) { var b = x * (2.5 - 0.9 * q), r = x / (1 + 0.45 * q), pl = 0.18 + 0.20 * q; return ((1 - pl) * b / Math.sqrt(1 + b * b) + pl * 2 * r / (1 + r * r)); }
  /** the ground pushing up through the car (dips) or falling away under it (crests), and what is left of a landing for the springs to take */
  function rallyGround(s, sf, gv, dt) {
    if (s.rGv === undefined) { s.rGv = gv; s.dAv = 0; if (s.rbEnd || s.rGs === undefined) s.rGs = gv; } s.rGs += (gv - s.rGs) * Math.min(1, dt / 0.12); if (s.rLt > 0) s.rLt -= dt; var fx = DM.sin(s.yaw), fz = DM.cos(s.yaw), sl = s.gx * fx + s.gz * fz;
    if (!s.grounded && s.y <= sf.gy && s.airTicks > 3) {       /* touchdown: the wheels are hanging, the body still carries its fall */
      var hit = clamp(gv - s.vy, 0, 6); s.sZ = 0.15; s.sZv = -Math.min(3, hit * 0.8); s.sTh = clamp(sl - (s.rSl || 0), -0.07, 0.07); s.sThv = 0; s.rGv = gv; s.dAv = 0; s.rHit = hit; s.rLt = 0.7; return; }
    if (s.grounded && s.y <= sf.gy) s.rSl = sl;
    var g0 = s.rGv; s.rGv += (gv - s.rGv) * Math.min(1, dt / 0.07); var a = s.y > sf.gy ? -9.81 : clamp((s.rGv - g0) / dt, -9.81, 16); s.dAv += (a - s.dAv) * Math.min(1, dt / 0.035);
  }
  function rlH(i, k) { var h = Math.imul(i | 0, 374761393) + Math.imul(k | 0, 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
  function rlN(x, k) { var i = Math.floor(x), f = x - i; f = f * f * (3 - 2 * f); return rlH(i, k) * (1 - f) + rlH(i + 1, k) * f; }
  function rlG(x) { x = 1 - x * x * 0.22; return x <= 0 ? 0 : x * x * x * x; }
  /** the gravel at s metres along, lat metres from the middle: o.h height over the road plane, o.rut 0..1, o.l2 lateral from the middle of the ruts. The picture and the wheels use this same function. */
  function rallyRelief(t, s, lat, o) {
    var hw = t.width / 2, a = Math.abs(lat), l2 = lat - (rlN(s * 0.05, 3) - 0.5) * 0.7, k = lat > 0 ? 1 : 2, rut = rlG((Math.abs(l2) - 0.82) / 0.32), rid = rlG(l2 / 0.36), berm = rlG((a - hw + 0.2 + (rlN(s * 0.13, 4 + k) - 0.5) * 0.4) / 0.5) * (0.5 + 0.7 * rlN(s * 0.3, k));
    var e = clamp((a - hw - 0.2) / 1.9, 0, 1), h = 0.10 - rut * (0.045 + 0.035 * rlN(s * 0.21, 9)) + rid * 0.03 + berm * 0.12 + (rlN(s * 0.45, 12) - 0.5) * 0.035 + (rlN(s * 0.31 + 50, 20 + k) - 0.5) * 0.035 + (rlN(s * 0.09 + 80, 24 + k) - 0.5) * 0.05;
    o.h = h * (1 - e) - 0.03 * e; o.rut = rut * (1 - e); o.berm = berm; o.l2 = l2; return o;
  }
  var _rl = {};
  function rallySurf(t, idx, latS, s, o) {
    var out = Math.abs(latS) - t.width / 2, R = rallyRelief(t, s, latS, _rl), v = o.spd === undefined ? 1 : o.spd / (o.spd + 12), m = 0.92 + 0.10 * R.rut + 0.04 * R.berm + (rlN(s * 0.035, 31) - 0.5) * 0.08;
    o.h = R.h; o.loose = clamp(0.75 - 0.75 * R.rut + 0.5 * R.berm + (rlN(s * 0.06, 33) - 0.5) * 0.35, 0, 1); o.mu = m; o.drag = (0.25 + 0.5 * R.berm) * v; o.kind = 11;
    if (out > 0.6) { var b = clamp((out - 0.6) / 1.4, 0, 1), G = RUNOFF[t.surf.base]; o.mu += (Math.min(m, G.mu) * 0.92 - m) * b; o.drag += (G.drag * v - o.drag) * b; if (b > 0.5) o.kind = 10 + t.surf.base; }       // grass and ditch
    return o;
  }
  /** turns a finished course into a gravel stage: narrower, no kerbs or gravel traps, with crests to fly over */
  function makeRally(t) {
    var i, j, P = t.surf, N = t.N, H0 = [], q, n = 0, last = -99; t.rally = true; t.vehicle = SPEC_RALLY; t.width = 8.4; ['kL', 'kR', 'eL', 'eR', 'roL', 'roR'].forEach(function (k) { if (P && P[k]) for (i = 0; i < P[k].length; i++) P[k][i] = k === 'roL' || k === 'roR' ? P.base : 0; });
    var pr = t.props; if (pr && pr.n) for (i = 0; i < pr.n; i++) { q = nearest(t, pr.x[i], pr.z[i]); H0.push([q, groundAt(t, pr.x[i], pr.z[i], q, {}).gy]); }
    t.crests = []; for (i = t.startIdx + 45; i < t.finishIdx - 85; i++) { if (i - last < 48) continue; var mx = 0; for (j = -8; j <= 24; j++) mx = Math.max(mx, Math.abs(t.K[i + j])); if (mx > 0.0092) continue;
      var amp = [1.0, 0.95, 0.95, 1.0][n % 4]; for (j = -6; j <= 7; j++) { var u = j < 0 ? 1 + j / 6 : 1 - j / 7, e = u * u * (3 - 2 * u); t.Y[i + j] += amp * e; } t.crests.push(i); last = i; n++; }
    if (pr && pr.n) for (i = 0; i < pr.n; i++) pr.y[i] += groundAt(t, pr.x[i], pr.z[i], H0[i][0], {}).gy - H0[i][1];
    return t;
  }
  /** the par run on a rally stage: left, right, gas and brake in short taps, looking at where the car is going and steering against a slide. It drives the player's own car through the player's own controls. */
  function rallyPar(t) {
    var best = null, S = [0.85, 0.75, 0.65], q, N = t.N, i, j;
    for (q = 0; q < S.length; q++) { var V = [], sc = S[q], s = new Sim(t), log = [], last = -1, k, off = 0, duty = 0;
      for (i = 0; i < N; i++) { var km = 0.003; for (j = -2; j <= 2; j++) km = Math.max(km, Math.abs(t.K[clamp(i + j, 0, N - 1)])); V.push(Math.min(48, Math.sqrt(11.5 * sc / km))); } for (i = N - 2; i >= 0; i--) V[i] = Math.min(V[i], Math.sqrt(V[i + 1] * V[i + 1] + 42 * sc));
      for (k = 1; k < COUNTDOWN_TICKS + 120 * 170 && s.phase !== 'finished'; k++) { var b = 0; if (s.phase === 'racing') { var sp = Math.sqrt(s.u * s.u + s.v * s.v), n = Math.min(N - 1, s.idx + Math.max(2, Math.round((5 + 0.42 * sp) / 3))), dx = t.X[n] - s.x, dz = t.Z[n] - s.z, be = DM.atan2(s.v, Math.max(4, s.u)), e = DM.atan2(dx, dz) - s.yaw - be; e -= 2 * Math.PI * Math.round(e / (2 * Math.PI));
          if (k % 14 === 0) duty = clamp(2.4 * (2.6 * e + 0.55 * (2 * sp * DM.sin(e) / Math.max(5, Math.sqrt(dx * dx + dz * dz)) - s.r) + 1.25 * be), -1, 1); if (Math.abs(duty) > 0.12 && (k % 14) / 14 < Math.abs(duty)) b |= duty > 0 ? B_RIGHT : B_LEFT; var vt = V[Math.min(N - 1, s.idx + 3)]; if (sp > vt + 2.2) b |= B_BRK; else if (sp < vt) b |= B_THR; if (Math.abs(s.lat) > t.width / 2 + 1) off++; }
        if (b !== last) { log.push([k, b]); last = b; } s.step(b); }
      if (s.phase !== 'finished') continue; var run = { ms: s.finishMs, log: log, cd: COUNTDOWN_TICKS, t: 0, par: true, crashes: s.crashes, offTicks: off, slideTicks: 0, scale: sc, clean: s.crashes === 0 && off < 120 }; if (!best || (run.clean && !best.clean)) best = run; if (run.clean) break; }
    return (t._g3par = best);
  }
