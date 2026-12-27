
/* (RALLY 3.3, STAFF PREVIEW ONLY) the tracks the tires leave. Picture only: nothing here is read by the car.
   Every mark comes from the wheel's own contact in the physics: where it stands, its load, its slip along and across, how fast it turns, how much loose stone it is pushing, and the ground under it. */
/** the four wheels as the physics has them, placed under the drawn car. spin: tread speed minus road speed (m/s), slide: how fast the tread slides over the ground, roll: how fast the tread is laid down */
window.TGKRallyWheels = function (track, sim, view) {
  var D = track.vehicle, i, out = []; if (!D || !sim.dw || !sim.dFz || !sim.dSa) return null; var fx = Math.sin(view.yaw), fz = Math.cos(view.yaw), W0 = D.mass * 9.81 / 4;
  for (i = 0; i < 4; i++) { var X = i < 2 ? D.a1 : -D.a2, sd = i % 2 ? -1 : 1, Y = sd * D.track / 2, Ax = window.__rallyAxles, Xd = Ax ? Ax[i < 2 ? 0 : 1] : X, Yd = Ax ? sd * Ax[i < 2 ? 2 : 3] : Y, vx = sim.u - sim.r * Y, vy = sim.v + sim.r * X, de = i < 2 ? sim.dDel || 0 : 0, c = Math.cos(de), s = Math.sin(de), a = vx * c + vy * s, b = -vx * s + vy * c, tr = sim.dw[i] * D.wheelR, G = sim.dGr && sim.dGr[i];
    out.push({ i: i, x: view.x + fx * Xd + fz * Yd, z: view.z + fz * Xd - fx * Yd,       /* under the wheel as it is drawn */ y: view.y, on: sim.grounded && !sim.rolled && !sim.rb && sim.dFz[i] > 150 && (!sim.sC || !!sim.sC[i]), load: sim.dFz[i] / W0, spin: tr - a, roll: tr, across: b, slide: Math.hypot(tr - a, b), v: Math.hypot(a, b), hx: fx * c + fz * s, hz: fz * c - fx * s,
      width: (i < 2 ? D.tireF : D.tireR).width, depth: G ? G.depth : 0, stone: G ? Math.max(0, 1 - G.rub / 0.15 * 0.55) : 0, loose: G ? Math.min(1, G.depth / 0.03) : 0, plow: sim.dPl && sim.dFz[i] > 1 ? sim.dPl[i] / sim.dFz[i] : 0, grass: sim.sKind && sim.sKind[i] !== 11 ? 1 : 0 }); }
  return out;
};
window.TGKRallyTracks = function (T, world, track, C, sim, view, qn, groundY) {
  /* a stage is about 3 km. Each wheel has a ring of blocks: rows are written once, sent to the graphics chip once, and stay until the stage is run again or the ring comes round */
  var S = world._rlTrk, ROWS = 256, BL = qn === 'low' ? 14 : qn === 'medium' ? 26 : 44, step = qn === 'low' ? 0.9 : qn === 'medium' ? 0.55 : 0.35, w, k;
  if (!S) { var ix = []; for (k = 0; k < ROWS - 1; k++) ix.push(k * 2, k * 2 + 1, k * 2 + 2, k * 2 + 1, k * 2 + 3, k * 2 + 2);
    /* the mark darkens or lightens the road that is already drawn (twice the product of the two), so sun, shadow and haze are the road's own */
    var m = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: 2, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, blending: T.CustomBlending, blendSrc: T.DstColorFactor, blendDst: T.SrcColorFactor, blendEquation: T.AddEquation, uniforms: { uTread: { value: qn === 'low' ? 0 : 1 } },
      vertexShader: 'attribute vec4 aA; attribute vec4 aB; varying vec4 vA; varying vec4 vB; varying float vD; void main() { vA = aA; vB = aB; vec4 q = modelViewMatrix * vec4(position, 1.0); vD = -q.z; gl_Position = projectionMatrix * q; }',
      /* aA: across (m from the middle), tread laid down (m), half width of the mark (m), strength. aB: smear 0..1, side the ground is pushed to -1..1, how loose the ground is, grass */
      fragmentShader: ['varying vec4 vA; varying vec4 vB; varying float vD; uniform float uTread;', 'float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }', 'float n2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1.0, 0.0)), f.x), mix(h2(i + vec2(0.0, 1.0)), h2(i + 1.0), f.x), f.y); }',
        'void main() { float s = clamp(vA.w, 0.0, 1.0); if (s < 0.015) discard; float hw = max(vA.z, 0.05), x = vA.x, a = abs(x), nz = n2(vec2(x * 38.0, vA.y * 9.0)), n1 = n2(vec2(x * 9.0 + 7.0, vA.y * 2.3)), far = smoothstep(16.0, 45.0, vD);',
        'float e = 0.018 + 0.03 * vB.z, inn = 1.0 - smoothstep(hw - e, hw + e * 0.6, a + (nz - 0.5) * 0.05 * (0.4 + vB.z));',
        /* the tread: staggered blocks with grooves between them, pressed in only where the tire rolls. A sliding tire wipes them away and drags lines instead */
        'float row = vA.y / 0.052, col = x / hw * 2.0 + 0.5, cf = abs(fract(col) - 0.5), rf = abs(fract(row + 0.5 * mod(floor(col), 2.0) + (x > 0.0 ? 0.18 : -0.18) * col) - 0.5); float block = smoothstep(0.10, 0.20, cf < 0.5 ? 0.5 - cf : 0.0) * smoothstep(0.08, 0.20, 0.5 - rf);',
        'float near = uTread * (1.0 - smoothstep(5.0, 15.0, vD)); float tread = mix(0.6, block, near) * (1.0 - vB.x), drag = vB.x * (0.55 + 0.55 * n2(vec2(x * 70.0, vA.y * 0.8)));',
        'float dark = inn * (0.42 + 0.42 * tread + 0.45 * drag) * (0.78 + 0.44 * n1);',
        /* what was pushed out lies along the edges, more on the side the tire slid toward */
        'float side = x > 0.0 ? 1.0 : -1.0, r = (a - hw - 0.035) / (0.030 + 0.05 * vB.z), ridge = exp(-r * r) * vB.z * (0.45 + 0.9 * max(0.0, vB.y * side)) * (0.55 + 0.9 * nz) * (1.0 - smoothstep(0.07, 0.125, a - hw)) * 0.85;',
        'vec3 base = mix(vec3(0.52, 0.49, 0.46), vec3(0.50, 0.42, 0.30), vB.w); vec3 c = vec3(1.0) - dark * s * (vec3(1.0) - base) * 1.15; c += ridge * s * vec3(0.34, 0.32, 0.28) * (1.0 - inn * 0.7); c = mix(c, vec3(1.0) + (c - 1.0) * 0.72, far);',
        'c = mix(c, vec3(1.0), smoothstep(150.0, 260.0, vD)); gl_FragColor = vec4(clamp(c, 0.0, 2.0) * 0.5, 1.0); }'].join('\n') });
    S = world._rlTrk = { m: m, ix: new T.BufferAttribute(new Uint16Array(ix), 1), W: [], tk: 0, g: new T.Group(), rows: 0 }; S.g.name = 'rallyTracks'; world.root.add(S.g); for (w = 0; w < 4; w++) S.W.push({ B: [], b: 0, n: 0, last: null, roll: 0, st: 0 }); }
  var V = S.v || (S.v = new T.Vector3());
  function block(q) { var b = q.B[q.b]; if (!b) { var g = new T.BufferGeometry(); b = q.B[q.b] = { p: new T.BufferAttribute(new Float32Array(ROWS * 6), 3), a: new T.BufferAttribute(new Float32Array(ROWS * 8), 4), c: new T.BufferAttribute(new Float32Array(ROWS * 8), 4), g: g }; [b.p, b.a, b.c].forEach(function (x) { x.setUsage(T.DynamicDrawUsage); }); g.setAttribute('position', b.p); g.setAttribute('aA', b.a); g.setAttribute('aB', b.c); g.setIndex(S.ix); g.boundingSphere = new T.Sphere(new T.Vector3(), 1e5); b.o = new T.Mesh(g, S.m); b.o.renderOrder = 0.7; b.o.name = 'rallyTrack'; S.g.add(b.o); }
    return b; }
  function clear() { S.W.forEach(function (q) { q.B.forEach(function (b) { b.g.setDrawRange(0, 0); b.o.visible = false; }); q.b = q.n = 0; q.last = q.end = null; }); S.rows = 0; }
  var tk = sim.raceTick | 0; if (tk < S.tk) clear(); S.tk = tk;
  /* height of the drawn road at a point: the same triangles that are on the screen, so a mark is neither buried nor floating */
  var R = world._rlRoad;
  function roadY(x, z) { var i0 = Math.max(1, Math.min(track.N - 3, C.nearest(track, x, z, sim.idx))), i = i0, j, lat = 0, a = 0, f = 0, tx, tz, l;
    for (j = 0; j < 4; j++) { a = Math.max(0, Math.min(track.N - 2, Math.floor(i))); f = i - a; tx = track.TX[a] + (track.TX[a + 1] - track.TX[a]) * f; tz = track.TZ[a] + (track.TZ[a + 1] - track.TZ[a]) * f; l = Math.hypot(tx, tz) || 1; tx /= l; tz /= l; var dx = x - (track.X[a] + (track.X[a + 1] - track.X[a]) * f), dz = z - (track.Z[a] + (track.Z[a + 1] - track.Z[a]) * f); lat = dx * tz - dz * tx; i = Math.max(0, Math.min(track.N - 1.001, i + (dx * tx + dz * tz) / 3)); }
    if (!R || Math.abs(lat) >= R.W - 0.02) return groundY(x, z, sim.idx) + 0.02; var q = i * R.per, q0 = Math.floor(q), u = (lat / R.W + 1) / 2 * R.nl, u0 = Math.min(R.nl - 1, Math.floor(u)), n = R.nl + 1, A = R.H[q0 * n + u0], A1 = R.H[q0 * n + u0 + 1], B = R.H[(q0 + 1) * n + u0], B1 = R.H[(q0 + 1) * n + u0 + 1]; q -= q0; u -= u0; if (!(A + A1 + B + B1 === A + A1 + B + B1)) return groundY(x, z, sim.idx) + 0.02;
    return q + u <= 1 ? A + (B - A) * q + (A1 - A) * u : B1 + (B - B1) * (1 - u) + (A1 - B1) * (1 - q); }
  function put(q, x, z, nx, nz, hw, roll, st, sm, sd, lo, gr) { if (q.n >= ROWS) { q.b = (q.b + 1) % BL; q.n = 0; }
    var b = block(q), k = q.n * 2, e = hw + 0.13, P = b.p.array, A = b.a.array, K = b.c.array; for (var s = -1; s <= 1; s += 2, k++) { var px = x + nx * e * s, pz = z + nz * e * s; P[k * 3] = px; P[k * 3 + 1] = roadY(px, pz) + 0.012; P[k * 3 + 2] = pz; A[k * 4] = e * s; A[k * 4 + 1] = roll; A[k * 4 + 2] = hw; A[k * 4 + 3] = st; K[k * 4] = sm; K[k * 4 + 1] = sd; K[k * 4 + 2] = lo; K[k * 4 + 3] = gr; }
    if (q.n === 0) { b.o.visible = true; b.g.boundingSphere.center.set(x, P[q.n * 6 + 1], z); b.g.boundingSphere.radius = 3; } b.g.boundingSphere.radius = Math.max(b.g.boundingSphere.radius, 3 + b.g.boundingSphere.center.distanceTo(V.set(x, P[q.n * 6 + 1], z))); [[b.p, 3], [b.a, 4], [b.c, 4]].forEach(function (y) { var o = q.n * 2 * y[1], c = 2 * y[1], r = y[0].updateRange; if (r.count > 0) { var lo9 = Math.min(r.offset, o); r.count = Math.max(r.offset + r.count, o + c) - lo9; r.offset = lo9; } else { r.offset = o; r.count = c; } y[0].needsUpdate = true; });
    q.n++; S.rows++; b.g.setDrawRange(0, Math.max(0, (q.n - 1) * 6)); }
  if (sim.phase !== 'racing' && sim.phase !== 'finished') { return; } var L = window.TGKRallyWheels(track, sim, view); if (!L) return;
  L.forEach(function (o) { var q = S.W[o.i], l = q.last; function stop() { if (l && !l.fresh) q.end = l; q.last = null; } if (!o.on) { stop(); return; } if (!l) { q.last = { x: o.x, z: o.z, t: tk, fresh: 1 }; return; }
    var dx = o.x - l.x, dz = o.z - l.z, d = Math.hypot(dx, dz), sm = Math.max(0, Math.min(1, (o.slide / Math.max(o.v, Math.abs(o.roll), 1.5) - 0.06) / 0.34)); if (d > 12) { stop(); return; } if (d < (sm > 0.3 ? Math.min(step, 0.28) : step)) return;
    var tx = dx / d, tz = dz / d, nx = tz, nz = -tx, ca = Math.abs(tx * o.hx + tz * o.hz), sa = Math.sqrt(Math.max(0, 1 - ca * ca)), hw = (o.width * ca + 0.20 * sa) / 2;       /* a tire dragged sideways wipes a path as wide as its footprint is long */
    var dig = Math.min(1, Math.max(0, o.spin) / 9), st = Math.min(1, (0.34 + 0.26 * o.loose + 0.7 * o.plow + 0.45 * sm + 0.35 * dig) * Math.min(1.35, 0.35 + 0.65 * o.load)); if (o.grass) st *= 0.8; var push = Math.max(-1, Math.min(1, -(tx * o.hz - tz * o.hx) * 3)), lo = Math.min(1, 0.25 + 0.75 * o.loose + 0.4 * sm);
    q.roll += Math.max(-1, Math.min(6, o.roll * (tk - l.t) / 120)); if (q.roll > 900) q.roll -= 900;       /* the print follows the tread, not the road: a locked wheel lays down none, a spinning one smears many */
    if (l.fresh && q.end) { var E = q.end; put(q, E.x - E.nz * 0.15, E.z + E.nx * 0.15, E.nx, E.nz, E.hw, E.roll, 0, E.sm, E.push, E.lo, E.gr); q.end = null; }       /* a jump leaves a gap */
    if (l.fresh) put(q, l.x, l.z, nx, nz, hw, q.roll, 0, sm, push, lo, o.grass);
    if (q.n >= ROWS) { q.b = (q.b + 1) % BL; q.n = 0; if (!l.fresh) put(q, l.x, l.z, l.nx, l.nz, l.hw, l.roll, l.st, l.sm, l.push, l.lo, l.gr); }       /* the next block starts where the last one ended */
    put(q, o.x, o.z, nx, nz, hw, q.roll, st, sm, push, lo, o.grass); q.last = { x: o.x, z: o.z, t: tk, nx: nx, nz: nz, hw: hw, roll: q.roll, st: st, sm: sm, push: push, lo: lo, gr: o.grass }; });
};
