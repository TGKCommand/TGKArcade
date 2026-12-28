  /* (RALLY 1, STAFF PREVIEW ONLY) a gravel stage and one shared rally setup. Everything here is behind t.rally === true, which no race day ever sets: Arcade, Realistic and Drift never reach it. */
  /** THE CAR AND THE ROAD (stage 5.2). The car has one height and one vertical speed, y and vy, and only the vehicle engine moves them. Before its tick the engine is told where the road is under each wheel, measured from the same height; after it, y and vy are read back. There is no grounded state to switch: grounded only reports whether any wheel carries load. */
  function vehRoad(s, D, gz, kb, dt) {
    var i, W = s.sGw, sG = s.sG, V = s.sGv || (s.sGv = [0, 0, 0, 0]), New = !W || s.vRec !== s.recoveries, g;
    if (!W) W = s.sGw = [0, 0, 0, 0]; for (i = 0; i < 4; i++) { sG[i] = gz[i] + kb[i]; g = sG[i] + s.gy; V[i] = New ? 0 : g - W[i]; W[i] = g; }
    s.sZ = s.y - s.gy; s.sZv = s.vy; s.dTrail = s.track.rlTrail === true;
    if (New && !s.vKeep) { s.sTh = -((sG[0] + sG[1]) - (sG[2] + sG[3])) / 2 / (D.a1 + D.a2); s.sPh = ((sG[0] + sG[2]) - (sG[1] + sG[3])) / 2 / D.track; s.sThv = s.sPhv = 0; }       // set down on the road (start, or put back by the driver): level with it
    if (New) s.sInit = 0; s.vKeep = false; s.vRec = s.recoveries;
  }
  /** after the tick: how fast the road came up to the car, if this is the end of a flight */
  function vehLand(s, ev, dt) {
    var C = s.sC, on = C[0] + C[1] + C[2] + C[3], i, g = 0; if (!on) { s.grounded = false; s.airTicks++; s.vFall = s.vy; return; }
    if (!s.grounded && s.airTicks > 12) { for (i = 0; i < 4; i++) if (C[i]) g += s.sGv[i] / dt / on; ev.land = Math.max(0, g - (s.vFall || 0)); } s.grounded = true; s.airTicks = 0;
  }
  /** share of the car's weight its wheels carry: only a wheel that stands on a slope is pushed down it */
  function vehShare(s, D) { var F = s.dFz; if (!F || !s.sGw) return 1; return (F[0] + F[1] + F[2] + F[3]) / (D.mass * 9.81 + 0.6 * D.downCl * (s.u * s.u + s.v * s.v)); }
  /** past what four springs can describe: tipped far over, or down on its floor with a side of it hanging over a drop */
  function vehGone(s) { var C = s.sC, d = s.sDp; return Math.abs(s.sTh) > 0.45 || Math.abs(s.sPh) > 0.4 || (C[0] + C[1] + C[2] + C[3] < 3 && Math.max(d[0], d[1], d[2], d[3]) > 0.22); }
  /** back from a tumble: the same height, speed, attitude and turning it had */
  function vehFromBody(s, B) { var R = B.R, J = B.J, L = B.L, wx = J[0] * L[0] + J[1] * L[1] + J[2] * L[2], wy = J[1] * L[0] + J[3] * L[1] + J[4] * L[2], wz = J[2] * L[0] + J[4] * L[1] + J[5] * L[2];
    s.sTh = -R[7] / Math.sqrt(R[6] * R[6] + R[8] * R[8]); s.sPh = R[1] / Math.sqrt(R[0] * R[0] + R[2] * R[2]); s.sThv = wx * R[0] + wy * R[1] + wz * R[2]; s.sPhv = wx * R[6] + wy * R[7] + wz * R[8]; s.sGw = null; s.vKeep = true; s.l4Off = 0; }
  /** the car waits at the start already standing on its springs, on the road as it is under each wheel. (Up to stage 5 the springs were worked out from the first tick after GO, and the body rose 4 to 10 cm as the car set off.) */
  function rallySeat(s) { var t = s.track, k, q = t._seat; if (!q) { var g = new Sim(t); g._sit = true; g.phase = 'racing'; g.tick = g.cdTicks + 1; g.raceTick = 1; var x = g.x, z = g.z, w = g.yaw; for (k = 0; k < 360; k++) { g.step(0); g.x = x; g.z = z; g.yaw = w; g.u = g.v = g.r = 0; } q = t._seat = { y: g.y, sGw: g.sGw, sZ: g.sZ, sTh: g.sTh, sPh: g.sPh, sD: g.sD, sDp: g.sDp, sG: g.sG, sPl: g.sPl }; }
    s.dCfg = t.vehicle; if (!s.sGo) s.sGo = [{}, {}, {}, {}]; driftInit(s, 0); for (k in q) s[k] = Array.isArray(q[k]) ? q[k].slice() : q[k]; s.sInit = 1; s.vRec = s.recoveries; s.sGv = [0, 0, 0, 0]; }
  function rlH(i, k) { var h = Math.imul(i | 0, 374761393) + Math.imul(k | 0, 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
  function rlN(x, k) { var i = Math.floor(x), f = x - i; f = f * f * (3 - 2 * f); return rlH(i, k) * (1 - f) + rlH(i + 1, k) * f; }
  function rlG(x) { x = 1 - x * x * 0.22; return x <= 0 ? 0 : x * x * x * x; }
  /** the gravel at s metres along, lat metres from the middle: o.h height over the road plane, o.rut 0..1, o.l2 lateral from the middle of the ruts. The picture and the wheels use this same function. */
  /** how many cars have been over the road: rut: how deep the wheel lanes are worn, sweep: how clean they are, side: how much stone lies heaped beside them, chat: how much the braking and exit places have broken up into ripples (m) */
  var WORN = { 1: { rut: 0.35, sweep: 0.40, side: 0.40, chat: 0 }, 10: { rut: 1, sweep: 1, side: 1, chat: 0.003 }, 40: { rut: 1.65, sweep: 1.10, side: 1.55, chat: 0.009 } };
  function rallyRelief(t, s, lat, o) {
    var hw = t.width / 2, a = Math.abs(lat), l2 = lat - (rlN(s * 0.05, 3) - 0.5) * 0.7, k = lat > 0 ? 1 : 2, rut = rlG((Math.abs(l2) - 0.82) / 0.32), rid = rlG(l2 / 0.36), berm = rlG((a - hw + 0.2 + (rlN(s * 0.13, 4 + k) - 0.5) * 0.4) / 0.5) * (0.5 + 0.7 * rlN(s * 0.3, k));
    var e = clamp((a - hw - 0.2) / 1.9, 0, 1), AG = t.worn || WORN[10], h = 0.10 - rut * AG.rut * (0.045 + 0.035 * rlN(s * 0.21, 9)) + rid * 0.03 * AG.rut + berm * 0.12 * (0.4 + 0.6 * AG.side) + (rlN(s * 0.45, 12) - 0.5) * 0.035 + (rlN(s * 0.31 + 50, 20 + k) - 0.5) * 0.035 + (rlN(s * 0.09 + 80, 24 + k) - 0.5) * 0.05;
    if (t.rough) for (var q = 0; q < t.rough.length; q++) { var g = t.rough[q]; if (s > g[0] && s < g[1]) h += 0.042 * (1 - DM.cos(6.28318 * (s - g[0]) / 4.6 + lat * 0.12)) * clamp((s - g[0]) / 3, 0, 1) * clamp((g[1] - s) / 3, 0, 1); }       // rolling bumps right across the road
    if (AG.chat && t.ripple) { var rp = t.ripple[clamp(Math.floor((s - t.S[0]) / 3), 0, t.ripple.length - 1)]; if (rp) h += AG.chat * rp * DM.sin(s * 7.4 + 1.3 * rlN(s * 0.7, 51)) * clamp(1.2 - a / hw, 0, 1); }       // washboard: ripples 85 cm apart where cars brake and pull away
    if (t.roads) { roadAt(t.roads, s, lat, _rr); var sm = (SMOOTH[_rr.A] || 0) * (1 - _rr.w) + (SMOOTH[_rr.B] || 0) * _rr.w; h = 0.10 + (h - 0.10) * (1 - sm); rut *= 1 - sm; }       // a paved road has no ruts to speak of
    o.h = h * (1 - e) - 0.03 * e; o.rut = rut * (1 - e); o.berm = berm; o.l2 = l2; return o;
  }
  var _rl = {}, _r2 = {}, _rr = {}, SMOOTH = { asphalt: 0.88, wetAsphalt: 0.88, cleared: 0.85, ice: 0.65, dirt: 0.25 };
  function rallySurf(t, idx, latS, s, o) {
    var out = Math.abs(latS) - t.width / 2, R = rallyRelief(t, s, latS, _rl), v = o.spd === undefined ? 1 : o.spd / (o.spd + 12), m = 1 + (rlN(s * 0.035, 31) - 0.5) * 0.08;
    var AG = t.worn || WORN[10], h0 = R.h, h1 = rallyRelief(t, s - 0.09, latS, _r2).h, h2 = rallyRelief(t, s + 0.09, latS, _r2).h;       // the tire stands on a footprint about 20 cm long, not on a point
    o.h = 0.5 * h0 + 0.25 * (h1 + h2); o.loose = clamp(0.75 - 0.75 * AG.sweep * R.rut + 0.5 * R.berm * AG.side + (rlN(s * 0.06, 33) - 0.5) * 0.35, 0, 1); o.mu = m; o.drag = (0.25 + 0.5 * R.berm) * v; o.kind = 11;
    var b = clamp((out - 1.4) / 2.2, 0, 1); var q = roadAt(t.roads, s, latS, _rr), pv = ((SMOOTH[q.A] || 0) > 0.8 ? 1 - q.w : 0) + ((SMOOTH[q.B] || 0) > 0.8 ? q.w : 0); if (pv > 0) o.loose += (clamp(0.05 + 0.40 * clamp((out + 1) / 1.2, 0, 1) + (rlN(s * 0.11, 35) - 0.5) * 0.16, 0, 0.6) - o.loose) * pv;       /* STAGE 5.5: a paved road is a hard surface with a little dust, and stones only along its edges. Up to stage 5.4 'how loose is it here' was read from the wheel ruts alone. A paved road has no ruts, so all of it counted as unswept: 11 to 16 mm of loose stone on the asphalt, under every wheel */
    o.g = groundRoad(o.g || {}, o.loose, q); o.drag *= 1 - 0.9 * pv; if (pv > 0.5) o.kind = 0; if (b > 0) { groundMix(o.g, o.g, GROUND[ROADS[q.w > 0.5 ? q.B : q.A][3]], b); o.drag += (RUNOFF[t.surf.base].drag * v - o.drag) * b; if (b > 0.5) o.kind = 10 + t.surf.base; }       // grass and ditch
    return o;
  }
  /** turns a finished course into a gravel stage: narrower, no kerbs or gravel traps, with crests to fly over */
  function makeRally(t) {
    var i, j, P = t.surf, N = t.N, H0 = [], q, n = 0, last = -99; t.rally = true; t.rlTrail = typeof window !== 'undefined' && window.__rlFoot === 'ease'; { var kit = RALLY_KIT[t.rlStage && t.rlStage.kit] || RALLY_KIT.gravel; var su9 = typeof window !== 'undefined' && window.__rlSetup; var x9 = typeof window !== 'undefined' && window.__rlX || ''; groundsOf((SETUP[su9] || {}).ground || (x9.indexOf('t') >= 0 && 'prog')); groundStudy(x9); t.vehicle = rallyCar(kit, t.rlStage && t.rlStage.ride, typeof window !== 'undefined' && window.__rlSetup, x9); var len = t.finishIdx - t.startIdx; t.roads = ((t.rlStage && t.rlStage.roads) || [[0, kit.road]]).map(function (r) { return [r[0] ? t.S[t.startIdx + Math.round(len * r[0])] : -1e9, r[1]]; }); t.hold = function (s) { var T = t.vehicle.tireF, m = 9; [-12, 0, 12].forEach(function (d) { var q = roadAt(t.roads, s + d, 0, {}), S = GROUND[ROADS[q.B][0]]; m = Math.min(m, T.mu * S.rub + S.hold * (1 + S.key * T.bite) + (T.stud || 0) * S.stud); }); return Math.min(1, m / 1.13); }; } t.width = 9.4; t.worn = WORN[(typeof window !== 'undefined' && window.__rlOrder) || 10]; ['kL', 'kR', 'eL', 'eR', 'roL', 'roR'].forEach(function (k) { if (P && P[k]) for (i = 0; i < P[k].length; i++) P[k][i] = k === 'roL' || k === 'roR' ? P.base : 0; });
    var pr = t.props; if (pr && pr.n) for (i = 0; i < pr.n; i++) { q = nearest(t, pr.x[i], pr.z[i]); H0.push([q, groundAt(t, pr.x[i], pr.z[i], q, {}).gy]); }
    rallyExtras(t); t.ripple = []; for (i = 0; i < N; i++) t.ripple.push(0); rallyNotes(t).forEach(function (n) { if (!n.dir || n.sev > 5) return; for (i = 1; i <= 9; i++) { if (n.i0 - i > 0) t.ripple[n.i0 - i] = Math.max(t.ripple[n.i0 - i], 1 - i / 10); if (n.i1 + i < N) t.ripple[n.i1 + i] = Math.max(t.ripple[n.i1 + i], 0.7 * (1 - i / 10)); } });
    if (pr && pr.n) for (i = 0; i < pr.n; i++) pr.y[i] += groundAt(t, pr.x[i], pr.z[i], H0[i][0], {}).gy - H0[i][1];
    rallyPools(t); t.things = rallyThings(t); return t;
  }
  /** the par run on a rally stage: left, right, gas and brake in short taps, looking at where the car is going and steering against a slide. It drives the player's own car through the player's own controls. */
  function rallyPar(t) {
    var best = null, S = t.rlStage && t.rlStage.pace ? (t.worn === WORN[10] && (typeof window === 'undefined' || window.__rlSetup !== 'grip') ? [t.rlStage.pace, t.rlStage.pace * 0.96, t.rlStage.pace * 0.92] : [t.rlStage.pace, t.rlStage.pace * 0.82, t.rlStage.pace * 0.68, t.rlStage.pace * 0.56]) : [0.85, 0.75, 0.65, 0.55, 0.45], q, N = t.N, i, j;
    for (q = 0; q < S.length; q++) { var V = [], sc = S[q], s = new Sim(t), log = [], last = -1, k, off = 0, duty = 0;
      var CR = []; (t.crests || []).forEach(function (c) { for (var z = c - 5; z <= c + 9; z++) CR[z] = 1; }); for (i = 0; i < N; i++) { var km = 0.003; for (j = -2; j <= 2; j++) km = Math.max(km, Math.abs(t.K[clamp(i + j, 0, N - 1)])); V.push(Math.min(CR[i] ? 23 : 48, t.vmax ? t.vmax[i] * (0.7 + 0.3 * sc) : 48, Math.sqrt(6.6 * sc * t.hold(t.S[i]) / km))); } for (i = N - 2; i >= 0; i--) V[i] = Math.min(V[i], Math.sqrt(V[i + 1] * V[i + 1] + 33 * sc * t.hold(t.S[i])));
      for (k = 1; k < COUNTDOWN_TICKS + 120 * 240 && s.phase !== 'finished'; k++) { var b = 0; if (s.phase === 'racing') { var sp = Math.sqrt(s.u * s.u + s.v * s.v), n = Math.min(N - 1, s.idx + Math.max(2, Math.round((5 + 0.42 * sp) / 3))), lo = t.line ? t.line[n] : 0, dx = t.X[n] + t.TZ[n] * lo - s.x, dz = t.Z[n] - t.TX[n] * lo - s.z, be = DM.atan2(s.v, Math.max(4, s.u)), e = DM.atan2(dx, dz) - s.yaw - be; e -= 2 * Math.PI * Math.round(e / (2 * Math.PI));
          if (k % 14 === 0) duty = clamp(2.4 * (2.6 * e + 0.55 * (2 * sp * DM.sin(e) / Math.max(5, Math.sqrt(dx * dx + dz * dz)) - s.r) + 1.25 * be), -1, 1); if (Math.abs(duty) > 0.12 && (k % 14) / 14 < Math.abs(duty)) b |= duty > 0 ? B_RIGHT : B_LEFT; var vt = V[Math.min(N - 1, s.idx + 3)]; if (sp > vt + 2.2) b |= B_BRK; else if (sp < vt) b |= B_THR; if (Math.abs(s.lat) > t.width / 2 + 1) off++; }
        if (b !== last) { log.push([k, b]); last = b; } s.step(b); }
      if (s.phase !== 'finished') continue; var run = { ms: s.finishMs, log: log, cd: COUNTDOWN_TICKS, t: 0, par: true, crashes: s.crashes, offTicks: off, slideTicks: 0, scale: sc, clean: s.crashes === 0 && off < 120 }; if (!best || (run.clean && !best.clean)) best = run; if (run.clean) break; }
    return (t._g3par = best);
  }
