  /* ============ THE TIRE (V1 stage 2): ONE FUNCTION, EVERY CAR ============
     A tire is a list of numbers, the ground is a list of numbers. Nothing in here knows what car it is on.
     TIRE    width, radius (m) . mu: grip of the rubber on dry asphalt at the rated load . F0: rated load (N) . n: how fast grip falls as load rises . kP, aP: slip ratio and slip angle (rad) at the peak on asphalt
             bite: tread, 0 slick to 1 gravel . lagX, lagY: metres of rolling for the force to build . trail: how far behind the middle of the patch the side force acts (m) . roll: rolling resistance, share of load . heat: numbers for temperature and camber, for tires that have them
     GROUND  rub: how much of the rubber's own grip counts here (all of it on asphalt, little on stones) . hold: the grip the ground itself gives, stone on stone . key: how much more of that a full tread takes . C: shape past the peak (1.5 falls to 71%, 1.2 to 95%) . spread: how much later the peak comes . depth (m) and dens (kg/m3) of loose material . push: the most it can push back, share of load */
  var GROUND = {
    asphalt: { rub: 1.00, hold: 0.00, key: 0.00, C: 1.50, spread: 1.00, depth: 0, dens: 0, push: 0 },
    packed: { rub: 0.15, hold: 0.71, key: 0.35, C: 1.44, spread: 1.15, depth: 0.005, dens: 1800, push: 0.30 },
    loose: { rub: 0.10, hold: 0.57, key: 0.45, C: 1.32, spread: 1.55, depth: 0.025, dens: 1700, push: 0.32 },
    deep: { rub: 0.05, hold: 0.42, key: 0.60, C: 1.22, spread: 1.95, depth: 0.055, dens: 1600, push: 0.34 },
    grass: { rub: 0.15, hold: 0.31, key: 0.50, C: 1.30, spread: 1.40, depth: 0.015, dens: 1300, push: 0.30 },
    sand: { rub: 0.05, hold: 0.36, key: 0.30, C: 1.20, spread: 2.10, depth: 0.070, dens: 1600, push: 0.34 }
  }, GKEY = ['rub', 'hold', 'key', 'C', 'spread', 'depth', 'dens', 'push'];
  function groundMix(o, a, b, k) { for (var i = 0; i < 8; i++) { var q = GKEY[i]; o[q] = a[q] + (b[q] - a[q]) * k; } return o; }
  /** gravel by how much loose stone lies on it: 0 swept hard, half loose, 1 deep */
  function groundGravel(o, l) { return l < 0.5 ? groundMix(o, GROUND.packed, GROUND.loose, l * 2) : groundMix(o, GROUND.loose, GROUND.deep, l * 2 - 1); }
  /** T tire, S ground, fz load, sr slip ratio, sa slip angle, vl, vc: how fast the tread runs over the ground along the wheel, and how fast the tire moves across it (m/s), k: temperature, camber and local grip. Writes o.f: friction, against the way the patch slides; o.px, o.py: what the loose material adds along and across; o.rho: how hard the tire is working (1 = peak); o.trail (m) */
  function tireForce(T, S, fz, sr, sa, vl, vc, k, o) {
    var sx = sr / (T.kP * S.spread), sy = sa / (T.aP * S.spread), rho = Math.sqrt(sx * sx + sy * sy); o.rho = rho; o.f = 0; o.pl = 0; o.px = 0; o.py = 0; o.trail = T.trail * clamp(1 - rho / 1.4, 0, 1); if (!(fz > 1) || rho < 1e-9) return o;
    // loose material: the tire has to throw it aside. More of it, a wider tire and more speed push back harder, up to what the heap can hold; the heap also carries part of the weight, so the rubber under it has less. Along the wheel it is the tread that digs. Across, it is the side of the tire that pushes the heap, and it does so whether the wheel spins, rolls or stands
    var fp = 0; if (S.depth > 0) { var most = S.push * fz, c = 0.5 * S.dens * S.depth * T.width / most, ql = c * vl * vl, qc = c * vc * vc; o.px = most * ql / (1 + ql); o.py = most * qc / (1 + qc); fp = Math.max(o.px, o.py); }
    var fr = fz - 0.5 * fp, mu = (T.mu * S.rub + S.hold * (1 + S.key * T.bite)) * (1 + T.n) / (1 + T.n * fr / T.F0) * k, h = Math.PI / (2 * S.C), B = DM.sin(h) / DM.cos(h);
    o.pl = fp; o.f = mu * fr * DM.sin(S.C * DM.atan(B * rho)); o.cap = mu * fr + fp; return o;
  }
  /** brakes: pedal to line pressure to pads to torque, the same for every car. BRAKE p: pressure at a full pedal (Pa) . front, rear: { mu, A: piston area on one side (m2), r: where the pads act (m) } . limiter: { knee, slope }: a valve that holds back the rear line under hard stops . lever: pressure of the handbrake */
  function brakeLines(B, pedal, lever, o) { var p = pedal * B.p, pr = p, V = B.limiter; if (V && pr > V.knee) pr = V.knee + (pr - V.knee) * V.slope; o.f = 2 * B.front.mu * B.front.A * B.front.r * p; o.r = 2 * B.rear.mu * B.rear.A * B.rear.r * pr; o.h = 2 * B.rear.mu * B.rear.A * B.rear.r * lever * B.lever; return o; }
  /** parts a car may have fitted. abs: { slip, gain, down, up, min }: opens a wheel's brake valve when the wheel slips too much, closes it again when it has recovered. tcs: { slip, lat, gain, down, up, min }: cuts engine torque when the driven wheels spin, sooner in a corner */
  function carUnits(s, D, u, brk, thr, dt) {
    var i, U = D.abs, T = D.tcs, w = s.dw; if (U) { if (!s.dAb) s.dAb = [1, 1, 1, 1]; for (i = 0; i < 4; i++) s.dAb[i] = brk > 0.02 && Math.abs(u) > 1.5 ? clamp(s.dAb[i] + clamp((U.slip + s.dSr[i]) * U.gain, -U.down, U.up) * dt, U.min, 1) : 1; }
    if (T) { if (s.dTq === undefined) s.dTq = 1; var wd = D.awd ? (w[0] + w[1] + w[2] + w[3]) / 4 : (w[2] + w[3]) / 2, sl = (Math.abs(wd) * D.wheelR - Math.abs(u)) / Math.max(Math.abs(u), 5), lim = T.slip * (1 - T.lat * Math.min(1, Math.abs(s.dAyF || 0) / 12)); s.dTq = thr > 0.02 ? clamp(s.dTq + clamp((lim - sl) * T.gain, -T.down, T.up) * dt, T.min, 1) : 1; }
  }
