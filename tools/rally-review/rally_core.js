  /* (RALLY 1, STAFF PREVIEW ONLY) a gravel stage and one shared rally setup. Everything here is behind t.rally === true, which no race day ever sets: Arcade, Realistic and Drift never reach it. */
  var DCAR_RALLY = Object.freeze(Object.assign({}, DCAR_GT3R7, { rly: 1, dig: 2.4, spin: 1.65, hbOff: 0.22, ccBack: 0.24, ccOpen: 0.76, s0: 0.24, s1: 0.46, d0: 0.28, d1: 0.50, hand: [9.5, 14], mass: 1300, cgH: 0.55, toe: 0.22, izK: 2.4, aero: undefined, tyre: undefined, downCl: 1.3, downFront: 0.42,
    /* gravel tire: see rallyTire. The grip builds over a wide slip range and hardly falls away past the peak, so a slide starts and ends gradually */
    muF: 1.34, muR: 1.47, loadSens: 0.06, srPeak: 0.20, saPeakF: 0.21, saPeakR: 0.20, relax: 0.50,
    /* engine: about 475 hp. The turbo has to spool (rallyDrive); anti-lag keeps half of it alive off the gas */
    pwr: 0.70, engineI: 0.13, engineBrake: 600, ebMax: 1500, shiftTime: 0.06, torque: [[1000, 620], [2000, 770], [4000, 790], [5500, 760], [7000, 690], [8000, 600]], final: 5.0, gears: [2.75, 2.00, 1.55, 1.24, 1.02, 0.85], shiftUp: 7000, shiftDown: 3700,
    /* driveline: 45/55 with a center coupling that locks on the gas, eases off the gas and on the brakes, and opens on the handbrake */
    awd: { f: 0.50, fb: 0.02, fs: 0.34, fr: 0.32, c: 330, max: 2300, d: 90, dm: 420 }, lsd: { pre: 90, pwr: 0.42, cst: 0.08, max: 2000 },
    brakeT: 10500, brkF: 0.55, ebd: 1.32, absSlip: 0.20, absSlipR: 0.28, absLat: 0.8, hbT: 3000, hbSt: 0.45,
    steerLow: 0.60, steerHigh: 0.10, steerSpeed: 12, steerRate: 4.6, hsTurn: undefined, csB0: 0.14, csB1: 0.34, csK: 0.2, selfAlign: 0.62, saDeep: 0.25,
    /* long, soft travel: 1.7 Hz, more damping on the way out than on the way in, stops only at the very end */
    kF: 41000, kR: 36000, cF: 3500, cR: 3100, arbF: 10000, arbR: 3000, bump: 0.15, droop: 0.13, bumpK: 5, susp: { rcF: 0.05, rcR: 0.08, ad: 0.05, as: 0.05, bump: 0.8, reb: 1.35 } }));
  /** the grip curve of a tire on gravel. x: how hard it is slipping (1 = nominal peak), q: how loose the ground is there (0 swept hard, 1 deep and loose).
      Two parts: rubber on the packed base, which comes quickly and then stays, and stones piling up in front of the sliding tread, which builds later and eases off slowly. */
  function rallyTire(x, q) { var b = x * (2.5 - 0.9 * q), r = x / (1 + 0.45 * q), pl = 0.18 + 0.20 * q; return ((1 - pl) * b / Math.sqrt(1 + b * b) + pl * 2 * r / (1 + r * r)); }
  /** once a step: turbo, clutch and center coupling. They all take time, so nothing in the driveline switches on or off at once */
  function rallyDrive(s, D, thr, brk, hb, dt) {
    if (s.dCc === undefined) { s.dCc = 1; s.dClu = 1; s.dBst = 0.6; s.dAv = 0; } var rp = s.dRpm || 1200;
    /* pedals and lever as a foot and a hand move them: a key or a thumb is all or nothing, so quick taps now give a real part throttle, and the rear brakes let go over about a fifth of a second instead of at once */
    if (s.dThF === undefined) { s.dThF = thr; s.dHbF = 0; } s.dThF += (thr - s.dThF) * (1 - Math.exp(-dt / (thr > s.dThF ? 0.09 : 0.06))); if (thr === 0 && s.dThF < 0.04) s.dThF = 0; s.dHbF = hb > s.dHbF ? hb : Math.max(hb, s.dHbF - dt / D.hbOff); thr = s.dThF; hb = s.dHbF;
    s.dEb = (s.dEb || 0) + ((thr > 0.05 ? 0 : 1) - (s.dEb || 0)) * (1 - Math.exp(-dt / (thr > 0.05 ? 0.05 : 0.13)));       /* engine braking builds after the lift: a quick tap off the gas leaves the car settled, a real lift turns it */
    s.dOv = thr > 0.05 ? Math.max(0, (s.dOv || 0) - 4 * dt) : Math.min(3, (s.dOv || 0) + dt);       /* how long the car has been off the gas: the drag of the engine is strongest just after the lift and fades as the revs and the boost die away */
    var bt = thr > 0.05 ? thr * smoothstep(1500, 3400, rp) : 0.45, bs = 1 - Math.exp(-dt / (bt > s.dBst ? 0.24 : 0.55)); s.dBst += (Math.max(0.35, bt) - s.dBst) * bs;
    var ct = hb > 0.05 ? 0 : thr > 0.05 ? (0.55 + 0.45 * thr) * (1 - D.ccOpen * smoothstep(D.s0, D.s1, Math.abs(s.dBeta || 0))) : brk > 0.05 ? 0.15 : 0.05; s.dCc += (ct - s.dCc) * (1 - Math.exp(-dt / (ct < s.dCc ? (hb > 0.05 ? 0.035 : 0.09) : (hb > 0 ? 0.20 : 0.10 + (D.ccBack - 0.10) * smoothstep(D.s0, D.s1, Math.abs(s.dBeta || 0))))));
  }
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
    var i, j, P = t.surf, N = t.N, H0 = [], q, n = 0, last = -99; t.rally = true; t.width = 8.4; ['kL', 'kR', 'eL', 'eR', 'roL', 'roR'].forEach(function (k) { if (P && P[k]) for (i = 0; i < P[k].length; i++) P[k][i] = k === 'roL' || k === 'roR' ? P.base : 0; });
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
