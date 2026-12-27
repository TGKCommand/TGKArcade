  /* (RALLY 1, STAFF PREVIEW ONLY) a gravel stage and one shared rally setup. Everything here is behind t.rally === true, which no race day ever sets: Arcade, Realistic and Drift never reach it. */
  var DCAR_RALLY = Object.freeze(Object.assign({}, DCAR_GT3R7, { mass: 1300, cgH: 0.52, izK: 2.5, aero: undefined, tyre: undefined, downCl: 1.5, downFront: 0.44,
    muF: 1.62, muR: 1.71, loadSens: 0.08, srPeak: 0.16, saPeakF: 0.17, saPeakR: 0.19, shapeC: 1.18, shapeB: 4.12, relax: 0.38,       /* gravel: the grip peak is broad and far out, and a slide keeps most of it */
    pwr: 0.70, engineI: 0.13, shiftTime: 0.05, torque: [[1000, 620], [2000, 770], [4000, 790], [5500, 760], [7000, 690], [8000, 600]], final: 5.0, gears: [2.75, 2.00, 1.55, 1.24, 1.02, 0.85], shiftUp: 7000, shiftDown: 3600, tcSlip: 0.22, tcLat: 0.25,
    awd: { f: 0.50, c: 420, max: 2600, d: 260, dm: 900 }, lsd: { pre: 200, pwr: 0.5, cst: 0.4, max: 2200 },
    brakeT: 13000, brkF: 0.60, ebd: 1.10, absSlip: 0.20, absSlipR: 0.17, absLat: 0.5, hbT: 3600,
    steerLow: 0.66, steerHigh: 0.11, steerSpeed: 12, steerRate: 5.0, hsTurn: undefined, hbSt: 0.6,
    kF: 62000, kR: 52000, cF: 5600, cR: 4900, arbF: 5000, arbR: 7000, bump: 0.12, droop: 0.12, bumpK: 4, susp: { rcF: 0.055, rcR: 0.090, ad: 0.15, as: 0.12, bump: 0.8, reb: 1.2 } }));
  function rlH(i, k) { var h = Math.imul(i | 0, 374761393) + Math.imul(k | 0, 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
  function rlN(x, k) { var i = Math.floor(x), f = x - i; f = f * f * (3 - 2 * f); return rlH(i, k) * (1 - f) + rlH(i + 1, k) * f; }
  function rlG(x) { x = 1 - x * x * 0.22; return x <= 0 ? 0 : x * x * x * x; }
  /** the gravel at s metres along, lat metres from the middle: o.h height over the road plane, o.rut 0..1, o.l2 lateral from the middle of the ruts. The picture and the wheels use this same function. */
  function rallyRelief(t, s, lat, o) {
    var hw = t.width / 2, a = Math.abs(lat), l2 = lat - (rlN(s * 0.05, 3) - 0.5) * 0.7, k = lat > 0 ? 1 : 2, rut = rlG((Math.abs(l2) - 0.82) / 0.32), rid = rlG(l2 / 0.36), berm = rlG((a - hw + 0.2 + (rlN(s * 0.13, 4 + k) - 0.5) * 0.4) / 0.5) * (0.5 + 0.7 * rlN(s * 0.3, k));
    var e = clamp((a - hw - 0.2) / 1.9, 0, 1), h = 0.085 - rut * (0.045 + 0.035 * rlN(s * 0.21, 9)) + rid * 0.03 + berm * 0.12 + (rlN(s * 0.45, 12) - 0.5) * 0.035 + (rlN(s * 0.31 + 50, 20 + k) - 0.5) * 0.03;
    o.h = h * (1 - e) - 0.03 * e; o.rut = rut * (1 - e); o.berm = berm; o.l2 = l2; return o;
  }
  var _rl = {};
  function rallySurf(t, idx, latS, s, o) {
    var out = Math.abs(latS) - t.width / 2, R = rallyRelief(t, s, latS, _rl), v = o.spd === undefined ? 1 : o.spd / (o.spd + 12), m = 0.90 + 0.10 * R.rut - 0.05 * R.berm + (rlN(s * 0.035, 31) - 0.5) * 0.07;
    o.h = R.h; o.mu = m; o.drag = (0.25 + 0.5 * R.berm) * v; o.kind = 11;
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
