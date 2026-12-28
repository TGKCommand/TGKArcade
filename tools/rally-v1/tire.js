  /* ============ THE TIRE (V1 stage 2): ONE FUNCTION, EVERY CAR ============
     A tire is a list of numbers, the ground is a list of numbers. Nothing in here knows what car it is on.
     TIRE    width, radius (m) . mu: grip of the rubber on dry asphalt at the rated load . F0: rated load (N) . n: how fast grip falls as load rises . kP, aP: slip ratio and slip angle (rad) at the peak on asphalt
             bite: tread, 0 slick to 1 gravel . edge: how suddenly it lets go past its peak, 1 as the ground alone would have it (left out: 1), less for a tall soft carcass that lets go little by little . stud: steel studs, 0 none to 1 a full rally set (left out: none) . lagX, lagY: metres of rolling for the force to build . trail: how far behind the middle of the patch the side force acts (m) . roll: rolling resistance, share of load . heat: numbers for temperature and camber, for tires that have them
     GROUND  rub: how much of the rubber's own grip counts here (all of it on asphalt, little on stones) . hold: the grip the ground itself gives, stone on stone . stud: what a full set of studs adds by cutting into it (ice and packed snow; nothing on stones) . key: how much more of that a full tread takes . C: shape past the peak (1.5 falls to 71%, 1.2 to 95%) . spread: how much later the peak comes . depth (m) and dens (kg/m3) of loose material . push: the most it can push back, share of load */
  var GROUND = {
    asphalt: { rub: 1.00, hold: 0.00, key: 0.00, C: 1.50, spread: 1.00, depth: 0, dens: 0, push: 0 },
    packed: { rub: 0.15, hold: 0.652, key: 0.35, C: 1.44, spread: 1.15, depth: 0.005, dens: 1800, push: 0.30 },
    loose: { rub: 0.10, hold: 0.506, key: 0.45, C: 1.32, spread: 1.55, depth: 0.025, dens: 1700, push: 0.32 },
    deep: { rub: 0.05, hold: 0.357, key: 0.60, C: 1.22, spread: 1.95, depth: 0.055, dens: 1600, push: 0.34 },
    grass: { rub: 0.15, hold: 0.31, key: 0.50, C: 1.30, spread: 1.40, depth: 0.015, dens: 1300, push: 0.30 },
    sand: { rub: 0.05, hold: 0.31, key: 0.30, C: 1.20, spread: 2.10, depth: 0.070, dens: 1600, push: 0.34 }
    ,wetPacked: { rub: 0.12, hold: 0.53, key: 0.35, C: 1.36, spread: 1.25, depth: 0.006, dens: 1900, push: 0.30 },
    wetLoose: { rub: 0.08, hold: 0.43, key: 0.48, C: 1.28, spread: 1.65, depth: 0.028, dens: 1850, push: 0.33 },
    mud: { rub: 0.03, hold: 0.29, key: 0.65, C: 1.20, spread: 2.05, depth: 0.060, dens: 1750, push: 0.35 },
    wetGrass: { rub: 0.08, hold: 0.24, key: 0.60, C: 1.28, spread: 1.50, depth: 0.020, dens: 1400, push: 0.30 },
    ice: { rub: 0.08, hold: 0.20, key: 0.40, C: 1.30, spread: 1.20, depth: 0.004, dens: 400, push: 0.25, stud: 0.62 },       /* packed snow, polished to ice in the wheel lanes */
    snow: { rub: 0.05, hold: 0.25, key: 0.60, C: 1.24, spread: 1.55, depth: 0.040, dens: 380, push: 0.32, stud: 0.46 },
    deepSnow: { rub: 0.03, hold: 0.20, key: 0.70, C: 1.18, spread: 2.00, depth: 0.140, dens: 320, push: 0.38, stud: 0.26 },
    dirt: { rub: 0.30, hold: 0.52, key: 0.35, C: 1.40, spread: 1.10, depth: 0.003, dens: 1600, push: 0.30 },
    asphaltDust: { rub: 0.82, hold: 0.04, key: 0.10, C: 1.42, spread: 1.10, depth: 0.002, dens: 1500, push: 0.20 },
    wetAsphalt: { rub: 0.80, hold: 0.00, key: 0.00, C: 1.46, spread: 1.00, depth: 0, dens: 0, push: 0 },
    glare: { rub: 0.05, hold: 0.10, key: 0.30, C: 1.36, spread: 1.05, depth: 0, dens: 0, push: 0, stud: 0.60 },       /* bare lake ice: only studs hold on it */
    dryPacked: { rub: 0.15, hold: 0.59, key: 0.35, C: 1.40, spread: 1.20, depth: 0.008, dens: 1700, push: 0.30 }
  }, GKEY = ['rub', 'hold', 'key', 'C', 'spread', 'depth', 'dens', 'push', 'stud', 'pave', 'snow', 'ice', 'mud', 'grass', 'soil', 'sand', 'wet', 'roll'];
  /** what each ground is made of, 0 to 1 (the rest is stone). No force reads these. They are mixed together with the numbers above, so a picture of a wheel's track shows the very ground that wheel stands on */
  var MADE = { asphalt: { pave: 1 }, asphaltDust: { pave: 1 }, wetAsphalt: { pave: 1, wet: 1 }, grass: { grass: 1 }, wetGrass: { grass: 1, wet: 1 }, sand: { sand: 1 }, wetPacked: { mud: 0.45, wet: 1 }, wetLoose: { mud: 0.65, wet: 1 }, mud: { mud: 1, wet: 1 }, ice: { ice: 0.6, snow: 0.4 }, snow: { snow: 1 }, deepSnow: { snow: 1 }, glare: { ice: 1 }, dirt: { soil: 1 }, dryPacked: { sand: 0.3 } };
  (function () { for (var k in GROUND) for (var i = 8; i < GKEY.length; i++) if (GROUND[k][GKEY[i]] === undefined) GROUND[k][GKEY[i]] = (MADE[k] && MADE[k][GKEY[i]]) || 0; })();
  /** what a road is made of: where the wheels have swept it, where it lies loose, where it is heaped up, and what is beside it */
  var ROADS = { gravel: ['packed', 'loose', 'deep', 'grass'], wet: ['wetPacked', 'wetLoose', 'mud', 'wetGrass'], snow: ['ice', 'snow', 'deepSnow', 'deepSnow'], dry: ['dryPacked', 'loose', 'sand', 'sand'], sandy: ['dryPacked', 'loose', 'sand', 'grass'], dirt: ['dirt', 'dirt', 'deep', 'grass'], asphalt: ['asphalt', 'asphaltDust', 'loose', 'grass'], wetAsphalt: ['wetAsphalt', 'wetAsphalt', 'wetLoose', 'wetGrass'], ice: ['glare', 'ice', 'snow', 'deepSnow'], cleared: ['wetAsphalt', 'wetAsphalt', 'snow', 'deepSnow'], thaw: ['wetPacked', 'mud', 'mud', 'deepSnow'] };
  /** a road can change along the way. L: [[where it starts (m), road], ...]. Writes the two roads at s and how far it has gone from the first to the second; they run into each other over 14 m, along a ragged edge */
  function roadAt(L, s, lat, o) { var i = L.length - 1, q; s += 5 * (rlN(lat * 0.45 + 7, 41) - 0.5) + 3 * (rlN(s * 0.2 + lat * 0.7, 43) - 0.5); while (i > 0 && s < L[i][0] - 7) i--; q = i ? (s - L[i][0] + 7) / 14 : 1; o.A = L[i ? i - 1 : 0][1]; o.B = L[i][1]; o.w = q >= 1 ? 1 : q * q * (3 - 2 * q); return o; }
  /** the same roads with the grip, peak and fall-off of the reference guide (28 Dec 2026). Friction is written in 'hold' for a gravel tire; stud adds what a studded one cuts out. C: how much is left far past the peak (1.41: 80%, 1.26: 92%, 1.15: 97%). roll: rolling resistance of the ground itself, on top of the tire's 0.015 and the 0.02 of loose stone that every gravel road here already has: 0.04 to 0.05 in all */
  var GUIDE_GROUND = (function () { var g = function (hold, C, spread, roll, o) { return Object.assign({ rub: 0, hold: hold, key: 0, C: C, spread: spread, roll: roll, stud: 0 }, o || {}); }, a = function (r) { return { rub: r, hold: 0, key: 0, C: 1.41, spread: 1, roll: 0 }; };
    return { asphalt: a(1), asphaltDust: a(0.92), wetAsphalt: a(0.82), packed: g(0.78, 1.26, 2.0, 0.005), dirt: g(0.78, 1.26, 2.0, 0.004), dryPacked: g(0.76, 1.24, 2.05, 0.005), wetPacked: g(0.72, 1.24, 2.1, 0.006), loose: g(0.63, 1.15, 2.5, 0.010), wetLoose: g(0.61, 1.15, 2.5, 0.012), deep: g(0.58, 1.12, 2.7, 0.014), mud: g(0.56, 1.12, 2.7, 0.015), sand: g(0.55, 1.12, 2.7, 0.015), grass: g(0.52, 1.24, 2.0, 0.008), wetGrass: g(0.42, 1.24, 2.0, 0.008),
      ice: g(0.25, 1.35, 1.7, 0.004, { stud: 0.47 }), snow: g(0.27, 1.35, 1.8, 0.008, { stud: 0.42 }), deepSnow: g(0.25, 1.24, 2.1, 0.012, { stud: 0.33 }), glare: g(0.10, 1.35, 1.6, 0.000, { stud: 0.55 }) }; })();
  /** THE PROGRESSIVE GRAVEL TIRE (stage 5.9 experiment T). The rubber's own share stays as it was; what the ground gives is lower than the hard road, never above it, and the peak comes later: hard gravel at about 14 degrees, loose at 19, deep at 22, studs in snow at 14. The rest of the numbers are untouched */
  var PROG_GROUND = { packed: { hold: 0.66, key: 0.25, C: 1.40, spread: 1.65 }, dirt: { hold: 0.55, key: 0.25, C: 1.40, spread: 1.60 }, dryPacked: { hold: 0.60, key: 0.25, C: 1.38, spread: 1.70 }, wetPacked: { hold: 0.54, key: 0.25, C: 1.36, spread: 1.75 }, loose: { hold: 0.54, key: 0.25, C: 1.26, spread: 2.2 }, wetLoose: { hold: 0.47, key: 0.28, C: 1.24, spread: 2.25 }, deep: { hold: 0.44, key: 0.35, C: 1.18, spread: 2.55 }, mud: { hold: 0.36, key: 0.38, C: 1.18, spread: 2.6 }, ice: { spread: 1.55 }, snow: { spread: 1.75 }, deepSnow: { spread: 2.2 } };
  var OWN_GROUND = JSON.parse(JSON.stringify(GROUND));
  function groundsOf(guide) { for (var k in OWN_GROUND) Object.assign(GROUND[k], OWN_GROUND[k], guide === 'prog' ? PROG_GROUND[k] : guide ? GUIDE_GROUND[k] : null); }
  var _gm = {};
  function groundRoad(o, l, q) { groundGravel(o, l, ROADS[q.B]); if (q.w < 1) groundMix(o, groundGravel(_gm, l, ROADS[q.A]), o, q.w); return o; }
  function groundMix(o, a, b, k) { for (var i = 0; i < GKEY.length; i++) { var q = GKEY[i]; o[q] = a[q] + (b[q] - a[q]) * k; } return o; }
  /** gravel by how much loose stone lies on it: 0 swept hard, half loose, 1 deep */
  function groundGravel(o, l, R) { R = R || ROADS.gravel; return l < 0.5 ? groundMix(o, GROUND[R[0]], GROUND[R[1]], l * 2) : groundMix(o, GROUND[R[1]], GROUND[R[2]], l * 2 - 1); }
  /** T tire, S ground, fz load, sr slip ratio, sa slip angle, vl, vc: how fast the tread runs over the ground along the wheel, and how fast the tire moves across it (m/s), k: temperature, camber and local grip. Writes o.f: friction, against the way the patch slides; o.px, o.py: what the loose material adds along and across; o.rho: how hard the tire is working (1 = peak); o.trail (m) */
  function tireForce(T, S, fz, sr, sa, vl, vc, k, o) {
    var sx = sr / (T.kP * S.spread), sy = sa / (T.aP * S.spread), rho = Math.sqrt(sx * sx + sy * sy); o.rho = rho; o.f = 0; o.pl = 0; o.px = 0; o.py = 0; o.trail = T.trail * clamp(1 - rho / 1.4, 0, 1); if (!(fz > 1) || rho < 1e-9) return o;
    // loose material: the tire has to throw it aside. More of it, a wider tire and more speed push back harder, up to what the heap can hold; the heap also carries part of the weight, so the rubber under it has less. Along the wheel it is the tread that digs. Across, it is the side of the tire that pushes the heap, and it does so whether the wheel spins, rolls or stands
    var fp = 0; if (S.depth > 0) { var most = S.push * fz, c = 0.5 * S.dens * S.depth * T.width / most, ql = c * vl * vl, qc = c * vc * vc; o.px = most * ql / (1 + ql); o.py = most * qc / (1 + qc); fp = Math.max(o.px, o.py); }
    var fr = fz - 0.5 * fp, mu = (T.mu * S.rub + S.hold * (1 + S.key * T.bite) + (T.stud || 0) * S.stud) * (1 + T.n) / (1 + T.n * fr / T.F0) * k, Cx = T.edge === undefined ? S.C : 1 + (S.C - 1) * T.edge, h = Math.PI / (2 * Cx), B = DM.sin(h) / DM.cos(h);
    o.pl = fp; o.f = mu * fr * DM.sin(Cx * DM.atan(B * rho)); o.cap = mu * fr + fp; return o;
  }
  /** brakes: pedal to line pressure to pads to torque, the same for every car. BRAKE p: pressure at a full pedal (Pa) . front, rear: { mu, A: piston area on one side (m2), r: where the pads act (m) } . limiter: { knee, slope }: a valve that holds back the rear line under hard stops . lever: pressure of the handbrake */
  function brakeLines(B, pedal, lever, o) { var p = pedal * B.p, pr = p, V = B.limiter; if (V && pr > V.knee) pr = V.knee + (pr - V.knee) * V.slope; o.f = 2 * B.front.mu * B.front.A * B.front.r * p; o.r = 2 * B.rear.mu * B.rear.A * B.rear.r * pr; o.h = 2 * B.rear.mu * B.rear.A * B.rear.r * lever * B.lever; return o; }
  /** parts a car may have fitted. abs: { slip, gain, down, up, min }: opens a wheel's brake valve when the wheel slips too much, closes it again when it has recovered. tcs: { slip, lat, gain, down, up, min }: cuts engine torque when the driven wheels spin, sooner in a corner */
  function carUnits(s, D, u, brk, thr, dt) {
    var i, U = D.abs, T = D.tcs, w = s.dw; if (U) { if (!s.dAb) s.dAb = [1, 1, 1, 1]; for (i = 0; i < 4; i++) s.dAb[i] = brk > 0.02 && Math.abs(u) > 1.5 ? clamp(s.dAb[i] + clamp((U.slip + s.dSr[i]) * U.gain, -U.down, U.up) * dt, U.min, 1) : 1; }
    if (T) { if (s.dTq === undefined) s.dTq = 1; var wd = D.awd ? (w[0] + w[1] + w[2] + w[3]) / 4 : (w[2] + w[3]) / 2, sl = (Math.abs(wd) * D.wheelR - Math.abs(u)) / Math.max(Math.abs(u), 5), lim = T.slip * (1 - T.lat * Math.min(1, Math.abs(s.dAyF || 0) / 12)); s.dTq = thr > 0.02 ? clamp(s.dTq + clamp((lim - sl) * T.gain, -T.down, T.up) * dt, T.min, 1) : 1; }
  }
