  /* OFF-ROAD DRIVING 1 (t.off1, STAFF PREVIEW). Acts only on a wheel, or a car, that is beyond the road's edge: with all four wheels on the road nothing here changes a single number.
     mu: grip on this ground in g, for a wide racing tire. drag: what the ground takes from a rolling wheel (m/s2 with the car's normal weight on it), vk: how fast that builds with speed. plow: what it takes when the wheel is dragged sideways through it.
     pk: loose ground lets go later and more gently than asphalt. bump: height of the unevenness (m) */
  var OFF1 = { grass: { mu: 0.66, drag: 0.6, vk: 6, plow: 0.8, pk: 1.25, bump: 0.020 }, dirt: { mu: 0.76, drag: 0.5, vk: 6, plow: 1.2, pk: 1.45, bump: 0.026 }, gravel: { mu: 0.68, drag: 6.2, vk: 14, plow: 3.0, pk: 1.6, bump: 0.018 }, sand: { mu: 0.66, drag: 3.4, vk: 12, plow: 2.4, pk: 1.6, bump: 0.026 }, rock: { mu: 0.95, drag: 0.3, vk: 3, plow: 0.2, pk: 1.1, bump: 0.030 }, concrete: null, asphalt: null };
  function offBump(x, z) { return 0.62 * DM.sin(x * 1.27 + 1.6 * DM.sin(z * 0.41)) * DM.sin(z * 1.09 + 1.3 * DM.sin(x * 0.37)) + 0.38 * DM.sin(x * 2.9 + z * 0.8) * DM.sin(z * 2.6 - x * 0.6); }
  /** one wheel: how far it is off the road (0..1), and its ground */
  function offWheel(s, t, i, wx, wz, lat, kb) {
    if (i === 0) s.oB = 0; var out = Math.abs(lat) - t.width / 2, K = t.surf ? (lat > 0 ? t.surf.kL : t.surf.kR)[s.idx] : 0, e = out - (K && KERB[K] ? KERB[K].w : 0), b = smoothstep(0.1, 1.1, e); if (!(b > 0)) { if (s.oPk && s.dPk) s.oPk[i] = 0; return; }
    if (s.offroad < b) b = Math.min(b, Math.max(0, s.offroad * 6)); if (!(b > 0)) return;       // a marked short cut is a track of its own and stays as it is
    s.oB += b / 4; var G = OFF1[l4Ground(t, s.idx, lat, s.sGo[i].onRamp)]; if (!G) return;
    var D = s.dCfg || DCAR, m0 = i < 2 ? D.muF : D.muR, wet = s.wMu ? s.wMu[i] : 1, v = Math.abs(s.u), sa = s.dSa ? Math.abs(DM.sin(s.dSa[i])) : 0;
    s.dMuW[i] += (G.mu / m0 * wet - s.dMuW[i]) * b; s.dDrW[i] += (G.drag * v / (v + G.vk) + G.plow * sa + (s.wDr ? s.wDr[i] : 0) - s.dDrW[i]) * b;
    if (!s.dPk) s.dPk = [1, 1, 1, 1]; s.dPk[i] = 1 + (Math.max(G.pk, s.dPk[i]) - 1) * b; kb[i] += G.bump * offBump(wx, wz) * b; }
  /** the hill: gravity along a slope is g sin, not g tan, and the tires are pressed on with g cos; over a brow the car goes light, in a dip it is heavy */
  function offHill(s, dt) {
    var b = s.oB || 0, q = s.gx * s.gx + s.gz * s.gz, v = Math.sqrt(s.u * s.u + s.v * s.v), fx = DM.sin(s.yaw), fz = DM.cos(s.yaw), gv = (s.u * fx + s.v * fz) * s.gx + (s.u * fz - s.v * fx) * s.gz;
    if (s.oV === undefined || !(b > 0)) { s.oV = gv; s.oA = 0; } var p = s.oV; s.oV += (gv - s.oV) * Math.min(1, dt / 0.09); s.oA += (clamp((s.oV - p) / dt, -20, 25) - s.oA) * Math.min(1, dt / 0.05);
    if (!(b > 0)) { s.oLd = 0; return 1; } var c = 1 / Math.sqrt(1 + q); s.oLd = (clamp(c * (1 + s.oA / 9.81), 0.05, 2.4) - 1) * b; return 1 - b + b * c * c; }
  /** a tree that breaks takes the energy it needs to break, no more: a slow hit nearly stops the car, a fast one goes through. The push acts where it touched */
  function offSnap(s, vn, vb, nx, nz, cx, cz) { var j = vn - Math.sqrt(Math.max(0, vn * vn - 0.8 * vb * vb)), fx = DM.sin(s.yaw), fz = DM.cos(s.yaw), arm = clamp((cz - nz * 0.98 - s.z) * nx - (cx - nx * 0.98 - s.x) * nz, -2, 2), m = 1 + arm * arm / CAR.kz; j /= m;
    s.u += j * (nx * fx + nz * fz); s.v += j * (nx * fz - nz * fx); s.r = clamp(s.r + arm * j / CAR.kz, -6, 6); offKick(s, j, nx, nz); }
  /** a hit pushes on the car below its middle of mass, and the body goes on over it: the nose dips in a head-on hit, the car leans over the side that was hit, and the springs take it from there */
  function offKick(s, j, nx, nz) { if (s.sThv === undefined || s.rb || !(j > 0)) return; var fx = DM.sin(s.yaw), fz = DM.cos(s.yaw), a = nx * fx + nz * fz, c = nx * fz - nz * fx; s.sThv = clamp(s.sThv - a * j * 0.13, -3, 3); s.sPhv = clamp(s.sPhv + c * j * 0.22, -3.5, 3.5); }
