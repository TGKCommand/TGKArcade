/* TGK SHARED WORLD, W2: THE GROUND GIVES WAY. Looks only.
   Every tire presses its own path into the ground: down where it rolls, up at the sides, deeper with every pass. Any game may use it: it takes the tire records of TGKGround (ground.js) and knows nothing about a game.
   THE RULE: it reads the driving, the driving never reads it. No random numbers, no clock: the same drive always leaves the same road.

   How it is kept
     1. the passes themselves: one short row per tire every few centimeters (place, direction, width, how deep, how loose ...), in the order they happened. They stay for the whole stage
     2. pressed into three height pictures round the camera (8, 32 and 128 m across). When the camera moves, only the strip that comes into view is pressed again, from the rows. So a stage of any length costs the same graphics memory
     3. a coarse copy of the heights for the wheels to stand on (5 cm squares)
   A pass does not ADD depth. It moves the ground part of the way to the shape this tire makes in this ground, so the first pass does most, later ones less, and a new line across an old one takes over from it: what happens to a real road.
   The pictures: R height (m), G how packed (0..1), B loose material heaped here (0..1), A how much driven on (0..1) */
(function (root) {
  'use strict';
  var api, VERSION = 'marks.1', RF = 16, cl = function (x, a, b) { return x < a ? a : x > b ? b : x; };
  /* HOW EACH GROUND GIVES WAY. In the order of TGKGround.MADE. A mix of grounds is mixed the same way.
     deep: the deepest groove a car makes in it (m). take: how much of the way one tire goes at once. lip: height of the heaped edge, against the depth. wide: width of that edge (m). tread: how well it keeps the print of the tread. loose: 1 = only its loose part gives way */
  var HOW = [
    { n: 'stone', deep: 0.062, take: 0.34, lip: 0.72, wide: 0.085, tread: 0.22, loose: 0.80 },
    { n: 'soil', deep: 0.024, take: 0.26, lip: 0.30, wide: 0.045, tread: 0.80, loose: 0.35 },
    { n: 'sand', deep: 0.055, take: 0.38, lip: 0.60, wide: 0.100, tread: 0.40, loose: 0.30 },
    { n: 'mud', deep: 0.075, take: 0.36, lip: 0.62, wide: 0.070, tread: 0.90, loose: 0 },
    { n: 'grass', deep: 0.020, take: 0.18, lip: 0.15, wide: 0.050, tread: 0.25, loose: 0 },
    { n: 'pave', deep: 0, take: 0, lip: 0, wide: 0.05, tread: 0, loose: 0 },
    { n: 'snow', deep: 0.062, take: 0.55, lip: 0.50, wide: 0.080, tread: 1.00, loose: 0 },
    { n: 'ice', deep: 0.004, take: 0.30, lip: 0.10, wide: 0.030, tread: 0.50, loose: 0 }];
  var KEY = ['deep', 'take', 'lip', 'wide', 'tread'];
  /* HOW STRONG. light (Jon, Dec 31: "keeping the tire tracks very light"): the tire prints its tread and moves a little loose stone. It cuts no rut, however many cars follow. deep: the first version, grooves.
     The first five are times the table above; packed and heaped: how much the pressed and the heaped ground changes color */
  var STRONG = { light: { deep: 0.34, take: 1.7, lip: 0.35, wide: 0.8, tread: 2.2, packed: 0.80, heaped: 0.55 }, deep: { deep: 1, take: 1, lip: 1, wide: 1, tread: 1, packed: 1, heaped: 1 } }, SG = STRONG.light, uT = { value: [0.80, 0.55] };
  function strength(k) { SG = STRONG[k] || SG; uT.value = [SG.packed, SG.heaped]; api.strong = k; }
  /** what one tire does to the ground it stands on. w: a tire record of TGKGround.wheels */
  function press(w, o) { var g = w.g, m = g.made, i, k, a = { deep: 0, take: 0, lip: 0, wide: 0, tread: 0 }, L = Math.sqrt(cl(w.load, 0, 2.6)); for (i = 0; i < 8; i++) if (m[i] > 0.002) { var H = HOW[i], gv = 1 - H.loose * (1 - cl(0.25 + 0.75 * g.loose, 0, 1)); for (k = 0; k < 5; k++) a[KEY[k]] += m[i] * H[KEY[k]] * (k < 2 ? gv : 1); }
    if (g.snow > 1) { var c = cl(g.snow / 25, 0, 1), S = HOW[6]; for (k = 0; k < 5; k++) a[KEY[k]] += (S[KEY[k]] - a[KEY[k]]) * c; a.deep = Math.max(a.deep, 0.0007 * g.snow); }
    if (!w.soft) for (k = 0; k < 5; k++) a[KEY[k]] *= SG[KEY[k]];       /* (a car on its roof scrapes as hard as ever) */
    o.deep = a.deep * (0.45 + 0.55 * L) * (1 + 0.55 * w.smear + 0.12 * g.damp); o.take = cl(a.take * (0.6 + 0.4 * L) * (1 + 0.6 * w.smear), 0, 0.85); o.lip = o.deep * a.lip * (1 + 0.5 * w.smear); o.wide = a.wide * (1 + 0.5 * w.smear); o.tread = a.tread * (1 - w.smear); o.side = w.side; o.smear = w.smear; o.hw = w.width / 2; o.thin = w.thin || 0; if (w.soft) { o.wide = Math.max(0.07, o.wide * 1.9); o.take = Math.min(0.8, o.take * 1.5); o.lip *= 0.6; o.deep *= 0.55; o.tread = 0; } return o; }       /* thin: 1 = runs out to nothing here. soft: a car body, not a tire: broad, with a soft edge */

  var VS = 'precision highp float; attribute vec2 aP; attribute vec4 aX; attribute vec4 aQ; attribute vec4 aR; uniform vec4 uWin; varying vec4 vX; varying vec4 vQ; varying vec4 vR; varying vec2 vP; void main() { vX = aX; vQ = aQ; vR = aR; vP = aP; gl_Position = vec4((aP - uWin.xy) / uWin.zw * 2.0 - 1.0, 0.0, 1.0); }';
  /* vX: across (m), rolled (m), half width, side. vQ: deep, take, lip height, lip width. vR: tread, smear, blocks per meter, how far it has run out (0..1) */
  var FS = ['precision highp float; varying vec4 vX; varying vec4 vQ; varying vec4 vR; varying vec2 vP; uniform float uTx;',
    'float hs(vec2 p) { p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }',
    'float ns(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hs(i), hs(i + vec2(1.0, 0.0)), f.x), mix(hs(i + vec2(0.0, 1.0)), hs(i + 1.0), f.x), f.y); }',
    'void main() { vec2 q = vP + 512.0; float x = vX.x, a = abs(x), hw = vX.z, sd = x > 0.0 ? 1.0 : -1.0, n1 = ns(q * 9.0), n2 = ns(q * 31.0), n3 = ns(q * 90.0), fine = 1.0 - smoothstep(0.006, 0.03, uTx);',
      /* the edge crumbles: more in loose ground than in firm */
      'float cr = (n2 - 0.5) * 0.030 + (n1 - 0.5) * 0.022, e = a - hw * (1.0 - 0.75 * vR.w * vR.w) - cr * clamp(vQ.w * 11.0, 0.15, 1.0), sf = max(0.007 + 0.12 * vQ.w, uTx * 0.8), inn = 1.0 - smoothstep(-sf, sf * 0.7, e);',
      /* the print of the tread: rows of blocks, the outer ones square, the middle ones slanted, as on the tire */
      'float cx = x / hw, rw = floor((cx + 1.0) * 2.0), lx = fract((cx + 1.0) * 2.0) - 0.5, sl = abs(cx) < 0.5 ? lx * 0.55 * sd : 0.0, ph = fract(vX.y * vR.z + sl + 0.5 * mod(rw, 2.0)) - 0.5; float gap = max(smoothstep(0.24, 0.36, abs(ph)), smoothstep(0.36, 0.46, abs(lx))); float drag = ns(vec2(x * 95.0, vX.y * 3.0));',
      'float print = vR.x * gap * fine * (0.55 + 0.6 * n1);',
      'float down = -vQ.x * (0.90 + 0.20 * n1) + min(0.010, vQ.x * 0.42) * print + vR.y * fine * (drag - 0.5) * min(0.012, vQ.x * 0.4) + (n3 - 0.5) * 0.0016 * fine;',
      /* what was there goes to the sides, in lumps, more to the side the tire is pushing toward */
      'float r = (e - vQ.w * 0.62) / vQ.w, hp = exp(-r * r * 1.7) * step(0.0, e + sf), lump = 0.35 + 0.85 * n1 + 0.45 * (n2 - 0.5), to = clamp(0.72 + 0.60 * vX.w * sd, 0.15, 1.4); float up = vQ.z * hp * lump * to;',
      'float w = max(inn * vQ.y, hp * (1.0 - inn) * vQ.y * 1.15 * clamp(lump, 0.0, 1.0)); w = clamp(w * (1.0 - vR.w * vR.w) * mix(1.0, 0.45 + 0.9 * n1, step(0.001, vR.w)), 0.0, 0.95); if (w < 0.002) discard;',
      'gl_FragColor = vec4(mix(up, down, inn), inn, (1.0 - inn) * clamp(hp * lump * to * 1.25, 0.0, 1.0), w); }'].join('\n');

  /** T: three.js, rn: its renderer, quality: low, medium, high */
  function create(T, rn, quality) {
    var lo = quality === 'low', hi = quality === 'high', LV = lo ? [[512, 1 / 64, 1], [512, 1 / 16, 4], [256, 1 / 2, 20]] : hi ? [[2048, 1 / 256, 1], [1024, 1 / 32, 2], [1024, 1 / 8, 10]] : [[1024, 1 / 128, 1], [1024, 1 / 32, 3], [512, 1 / 4, 16]], CAP = lo ? 60000 : hi ? 240000 : 140000;
    var R = new Float32Array(4096 * RF), n = 0, base = 0, IX = new Map(), CELL = 4, last = [null, null, null, null], tiles = new Map(), api = { VERSION: VERSION, LV: [], dirty: 0, drawn: 0, ms: 0, frames: 0 }, gl = rn.getContext(), okF = !!(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'));
    api.half = okF;
    LV.forEach(function (q, i) { var t = new T.WebGLRenderTarget(q[0], q[0], { type: okF ? T.HalfFloatType : T.UnsignedByteType, format: T.RGBAFormat, minFilter: T.LinearFilter, magFilter: T.LinearFilter, wrapS: T.RepeatWrapping, wrapT: T.RepeatWrapping, depthBuffer: false, stencilBuffer: false, generateMipmaps: false }); api.LV.push({ t: t, N: q[0], tx: q[1], size: q[0] * q[1], every: q[2], c: null, done: 0, wait: i * 2, snap: [0.5, 2, 8][i] }); });
    api.uni = { uMk0: { value: api.LV[0].t.texture }, uMk1: { value: api.LV[1].t.texture }, uMk2: { value: api.LV[2].t.texture }, uMkC: { value: [0, 1, 2].map(function () { return new T.Vector4(1e6, 1e6, 1, 0.01); }) }, uMkOn: { value: 0 }, uMkS: { value: new T.Vector3(0, 1, 0) }, uMkT: uT };
    /* the press: one mesh, filled anew for every strip */
    var MAX = 1536, VF = 14, D = new Float32Array(MAX * 6 * VF), ib = new T.InterleavedBuffer(D, VF).setUsage(T.DynamicDrawUsage), geo = new T.BufferGeometry(); geo.setAttribute('aP', new T.InterleavedBufferAttribute(ib, 2, 0)); geo.setAttribute('position', geo.attributes.aP);       /* (three.js draws nothing that has no 'position') */
    geo.setAttribute('aX', new T.InterleavedBufferAttribute(ib, 4, 2)); geo.setAttribute('aQ', new T.InterleavedBufferAttribute(ib, 4, 6)); geo.setAttribute('aR', new T.InterleavedBufferAttribute(ib, 4, 10));
    var mat = new T.RawShaderMaterial({ vertexShader: VS, fragmentShader: FS, uniforms: { uWin: { value: new T.Vector4() }, uTx: { value: 0.01 } }, depthTest: false, depthWrite: false, transparent: true, side: 2, blending: T.CustomBlending, blendSrc: T.SrcAlphaFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.OneFactor, blendDstAlpha: T.OneMinusSrcAlphaFactor, blendEquation: T.AddEquation }), mesh = new T.Mesh(geo, mat), sc = new T.Scene(), cam = new T.Camera(); mesh.frustumCulled = false; sc.add(mesh);

    function rowAt(id) { return (id % CAP) * RF; }
    function cellKey(a, b) { return (a + 32768) * 65536 + (b + 32768); }
    function file(id) { var o = rowAt(id), p = rowAt(id - 1), x0 = Math.min(R[o], R[p]) - 0.35, x1 = Math.max(R[o], R[p]) + 0.35, z0 = Math.min(R[o + 1], R[p + 1]) - 0.35, z1 = Math.max(R[o + 1], R[p + 1]) + 0.35, a, b, k, q; for (a = Math.floor(x0 / CELL); a <= Math.floor(x1 / CELL); a++) for (b = Math.floor(z0 / CELL); b <= Math.floor(z1 / CELL); b++) { k = cellKey(a, b); q = IX.get(k); if (!q) IX.set(k, q = []); q.push(id); } }
    /** one row. link: joined to the row before it of the same tire. Rows of four tires are kept apart by writing each piece as two rows */
    function row(x, z, nx, nz, u, p, blocks, join) { var o; if ((n + 1) * RF > R.length && R.length < CAP * RF) { var B = new Float32Array(Math.min(CAP * RF, R.length * 2)); B.set(R); R = B; } o = rowAt(n); R[o] = x; R[o + 1] = z; R[o + 2] = nx; R[o + 3] = nz; R[o + 4] = u; R[o + 5] = p.hw; R[o + 6] = p.deep; R[o + 7] = p.take; R[o + 8] = p.lip; R[o + 9] = p.wide; R[o + 10] = p.side; R[o + 11] = p.tread; R[o + 12] = p.smear; R[o + 13] = blocks; R[o + 14] = join ? 1 : 0; R[o + 15] = p.thin; n++; if (join) file(n - 1); if (n - base > CAP) base = n - CAP; return n - 1; }
    /* the wheels' own copy of the heights: 5 cm squares in tiles of 1.6 m, half a millimeter to a step */
    var CS = 0.05, TN = 32;
    function tile(a, b, make) { var k = cellKey(a, b), t = tiles.get(k); if (!t && make) tiles.set(k, t = new Int8Array(TN * TN)); return t; }
    function dent(x0, z0, x1, z1, nx, nz, p) { var L = Math.hypot(x1 - x0, z1 - z0), ns = Math.max(1, Math.ceil(L / CS)), out = p.hw + 1.6 * p.wide, na = Math.ceil(out / CS), i, j, seen = dent.s || (dent.s = new Set()); seen.clear(); for (i = 0; i <= ns; i++) for (j = -na; j <= na; j++) { var f = i / ns, lx = j * CS, x = x0 + (x1 - x0) * f + nx * lx, z = z0 + (z1 - z0) * f + nz * lx, cx = Math.floor(x / CS), cz = Math.floor(z / CS), id = cellKey(cx, cz); if (seen.has(id)) continue; seen.add(id); var e = Math.abs(lx) - p.hw, sd = lx > 0 ? 1 : -1, to, w; if (e <= 0.01) { to = -p.deep; w = p.take; } else { var r = (e - p.wide * 0.62) / p.wide, h = Math.exp(-r * r * 1.7); to = p.lip * h * 0.78 * cl(0.72 + 0.6 * p.side * sd, 0.15, 1.4); w = h * p.take * 0.9; }
        var ta = Math.floor(cx / TN), tb = Math.floor(cz / TN), t = tile(ta, tb, true), q = (cz - tb * TN) * TN + cx - ta * TN, v = t[q] / 2000; v += (to - v) * w; t[q] = Math.round(cl(v, -0.0635, 0.0635) * 2000); } }
    function cell(cx, cz) { var a = Math.floor(cx / TN), b = Math.floor(cz / TN), t = tile(a, b); return t ? t[(cz - b * TN) * TN + cx - a * TN] / 2000 : 0; }
    /** how far the ground has moved at a point, m (minus: pressed down) */
    api.height = function (x, z) { var u = x / CS - 0.5, v = z / CS - 0.5, a = Math.floor(u), b = Math.floor(v); u -= a; v -= b; return (cell(a, b) * (1 - u) + cell(a + 1, b) * u) * (1 - v) + (cell(a, b + 1) * (1 - u) + cell(a + 1, b + 1) * u) * v; };
    /* a tire's path is a chain of rows (0 to 3 are the tires, from 4 on parts of a car lying on the ground); the chains run at once, so each piece is stored with both its ends */
    var P = {};
    api.wheel = function (i, w, opt) { var q = last[i], lead = 0.09; if (!w.on || w.g.made[5] > 0.98 && w.g.snow < 1) { last[i] = null; return; } var dir = w.roll < -0.3 ? -1 : 1, x = w.x + w.hx * lead * dir, z = w.z + w.hz * lead * dir, vx, vz, d; if (!q) { last[i] = { x: x, z: z, nx: w.hz, nz: -w.hx, u: (opt && opt.u) || 0, p: Object.assign({}, press(w, P)) }; return; }
      vx = x - q.x; vz = z - q.z; d = Math.sqrt(vx * vx + vz * vz); if (d > 3) { last[i] = null; return; } if (d < 0.045) return; press(w, P); if (P.deep < 0.0004) { last[i] = null; return; }
      /* across the way it really moved; a tire that slides sideways sweeps wider than it is */
      var nx = vz / d, nz = -vx / d, c = Math.abs(nx * w.hz - nz * w.hx), hw = P.hw * c + (w.long || 0.15) * 0.5 * Math.sqrt(Math.max(0, 1 - c * c)); if (nx * w.hz - nz * w.hx < 0) { nx = -nx; nz = -nz; } P.hw = hw; var m = nx + q.nx, l = nz + q.nz, h = Math.hypot(m, l); if (h > 0.5) { m /= h; l /= h; } else { m = nx; l = nz; } var u = q.u + d * dir, bl = (opt && opt.blocks) || 16; row(q.x, q.z, q.nx, q.nz, q.u, q.p, bl, false); row(x, z, m, l, u, P, bl, true); dent(q.x, q.z, x, z, m, l, P); q.x = x; q.z = z; q.nx = m; q.nz = l; q.u = u; Object.assign(q.p, P); };
    api.wheels = function (W, opt) { for (var i = 0; i < 4; i++) api.wheel(i, W[i], opt); };
    api.lift = function () { last = []; };
    api.clear = function () { n = base = 0; IX.clear(); tiles.clear(); api.lift(); api.LV.forEach(function (L) { L.c = null; }); };
    api.count = function () { return n - base; };
    api.bytes = function () { var g = 0; api.LV.forEach(function (L) { g += L.N * L.N * (okF ? 8 : 4); }); return { graphics: g, rows: R.byteLength, wheels: tiles.size * TN * TN }; };

    function put(ids, L, win) { var o = 0, k, j; function flush() { if (!o) return; ib.updateRange.offset = 0; ib.updateRange.count = o * VF; ib.needsUpdate = true; geo.setDrawRange(0, o); mat.uniforms.uWin.value.set(win[0], win[1], win[2], win[3]); mat.uniforms.uTx.value = L.tx; rn.render(sc, cam); api.drawn += o / 6; o = 0; }
      for (k = 0; k < ids.length; k++) { var id = ids[k]; if (id - 1 < base) continue; var A = rowAt(id - 1), B = rowAt(id); if (o + 6 > MAX * 6) flush(); var W = [0, 0]; for (j = 0; j < 6; j++) { var s = j === 0 || j === 1 || j === 3 ? A : B, sd = j === 0 || j === 2 || j === 5 ? -1 : 1, out = R[s + 5] + 2.0 * R[s + 9] + 0.02, x = sd * out, v = o * VF; D[v] = R[s] + R[s + 2] * x; D[v + 1] = R[s + 1] + R[s + 3] * x; D[v + 2] = x; D[v + 3] = R[s + 4]; D[v + 4] = R[s + 5]; D[v + 5] = R[s + 10]; D[v + 6] = R[s + 6]; D[v + 7] = R[s + 7]; D[v + 8] = R[s + 8]; D[v + 9] = R[s + 9]; D[v + 10] = R[s + 11]; D[v + 11] = R[s + 12]; D[v + 12] = R[s + 13]; D[v + 13] = R[s + 15]; o++; } }
      flush(); }
    function inRect(x0, z0, x1, z1) { var S = new Set(), a, b, q, i; for (a = Math.floor(x0 / CELL); a <= Math.floor(x1 / CELL); a++) for (b = Math.floor(z0 / CELL); b <= Math.floor(z1 / CELL); b++) { q = IX.get(cellKey(a, b)); if (q) for (i = 0; i < q.length; i++) if (q[i] > base) S.add(q[i]); } return Array.from(S).sort(function (m, k) { return m - k; }); }
    /* a piece of the world in a picture that repeats: cut where the picture ends, each part pressed on its own */
    function part(L, x0, z0, x1, z1, ids, wipe) { var S = L.size, a, b, e = 1e-7; for (a = Math.floor(x0 / S + e); a * S < x1 - e; a++) for (b = Math.floor(z0 / S + e); b * S < z1 - e; b++) { var u0 = Math.max(x0, a * S), u1 = Math.min(x1, (a + 1) * S), v0 = Math.max(z0, b * S), v1 = Math.min(z1, (b + 1) * S), px = Math.round((u0 - a * S) / L.tx), pz = Math.round((v0 - b * S) / L.tx), pw = Math.round((u1 - u0) / L.tx), ph = Math.round((v1 - v0) / L.tx); if (pw < 1 || ph < 1) continue; L.t.viewport.set(px, pz, pw, ph); L.t.scissor.set(px, pz, pw, ph); L.t.scissorTest = true; rn.setRenderTarget(L.t); if (wipe) rn.clear(true, false, false); if (ids.length) put(ids, L, [u0, v0, u1 - u0, v1 - v0]); } }
    var KC = new T.Color();
    /** once per picture, before the scene is drawn. x, z: the point of the ground the camera looks at from nearby */
    api.update = function (x, z) { var t0 = performance.now(), rt = rn.getRenderTarget(), ac = rn.autoClear, ca = rn.getClearAlpha(), sh = rn.shadowMap.autoUpdate, xr, i, did = 0; rn.getClearColor(KC); rn.autoClear = false; rn.shadowMap.autoUpdate = false; rn.setClearColor(0, 0); api.drawn = 0;
      if (!api.warm) { api.warm = 1; D.fill(0, 0, 6 * VF); ib.updateRange.offset = 0; ib.updateRange.count = 6 * VF; ib.needsUpdate = true; geo.setDrawRange(0, 6); rn.setRenderTarget(api.LV[0].t); rn.render(sc, cam); }       /* the press's shader is made while the course loads. It used to be made at the first tire mark, just after the green light: a hitch */
      for (i = 0; i < 3; i++) { var L = api.LV[i], H = L.size / 2, cx = Math.round(x / L.snap) * L.snap, cz = Math.round(z / L.snap) * L.snap, far = !L.c || Math.abs(cx - L.c[0]) >= L.size - 0.01 || Math.abs(cz - L.c[1]) >= L.size - 0.01; if (far) { part(L, cx - H, cz - H, cx + H, cz + H, inRect(cx - H, cz - H, cx + H, cz + H), true); L.c = [cx, cz]; L.done = n; did++; }
        else { L.wait++; if (L.done < n && L.wait >= L.every) { var ids = [], k; for (k = Math.max(L.done, base) + 1; k < n; k++) if (R[rowAt(k) + 14] === 1) ids.push(k); part(L, L.c[0] - H, L.c[1] - H, L.c[0] + H, L.c[1] + H, ids, false); L.done = n; L.wait = 0; did++; }
          if (cx !== L.c[0] || cz !== L.c[1]) { if (L.done < n) { var id2 = []; for (k = Math.max(L.done, base) + 1; k < n; k++) if (R[rowAt(k) + 14] === 1) id2.push(k); part(L, L.c[0] - H, L.c[1] - H, L.c[0] + H, L.c[1] + H, id2, false); L.done = n; } var ox = L.c[0], oz = L.c[1], a0, a1; if (cx !== ox) { a0 = cx > ox ? ox + H : cx - H; a1 = cx > ox ? cx + H : ox - H; part(L, a0, cz - H, a1, cz + H, inRect(a0, cz - H, a1, cz + H), true); } if (cz !== oz) { a0 = cz > oz ? oz + H : cz - H; a1 = cz > oz ? cz + H : oz - H; part(L, cx - H, a0, cx + H, a1, inRect(cx - H, a0, cx + H, a1), true); } L.c = [cx, cz]; did++; } }
        api.uni.uMkC.value[i].set(L.c[0], L.c[1], 1 / L.size, L.tx); }
      rn.setRenderTarget(rt); rn.autoClear = ac; rn.shadowMap.autoUpdate = sh; rn.setClearColor(KC, ca); api.uni.uMkOn.value = 1; api.did = did; api.ms += performance.now() - t0; api.frames++; };
    api.dispose = function () { api.LV.forEach(function (L) { L.t.dispose(); }); geo.dispose(); mat.dispose(); };
    api.mirror = function (x, z) { return api.height(x, z); };
    return api; }

  /* THE SAME READING FOR EVERY MATERIAL. mkAt(place, size of a pixel on the ground): height, packed, heaped, driven. mkGrad: the slope of the ground's new shape. mkShade: how much of the sun a groove's own edge keeps out */
  var GLSL = ['uniform sampler2D uMk0; uniform sampler2D uMk1; uniform sampler2D uMk2; uniform vec4 uMkC[3]; uniform float uMkOn; uniform vec3 uMkS; uniform vec2 uMkT;',
    'float mkIn(vec2 p, vec4 c) { vec2 q = abs(p - c.xy) * c.z; return 1.0 - smoothstep(0.42, 0.485, max(q.x, q.y)); }',
    'vec4 mkAt(vec2 p, float px) { if (uMkOn < 0.5) return vec4(0.0); float a = mkIn(p, uMkC[0]) * (1.0 - smoothstep(1.5, 4.0, px / uMkC[0].w)), b = mkIn(p, uMkC[1]) * (1.0 - smoothstep(1.5, 4.0, px / uMkC[1].w)); vec4 r = vec4(0.0); if (a < 0.999) { r = texture2D(uMk2, p * uMkC[2].z) * mkIn(p, uMkC[2]); if (b > 0.001) r = mix(r, texture2D(uMk1, p * uMkC[1].z), b); } if (a > 0.001) r = mix(r, texture2D(uMk0, p * uMkC[0].z), a); return r; }',
    'vec2 mkGrad(vec2 p, float px) { float e = max(uMkC[0].w * 1.2, px * 0.8); if (mkIn(p, uMkC[0]) < 0.5) e = max(e, uMkC[1].w); return vec2(mkAt(p + vec2(e, 0.0), px).r - mkAt(p - vec2(e, 0.0), px).r, mkAt(p + vec2(0.0, e), px).r - mkAt(p - vec2(0.0, e), px).r) / (2.0 * e); }',
    'float mkShade(vec2 p, float h, float px) { float len = length(uMkS.xz), o = 0.0; if (len < 0.02 || mkIn(p, uMkC[0]) < 0.5) return 1.0; vec2 d = uMkS.xz / len; float t = uMkS.y / len; for (int i = 1; i <= 3; i++) { float s = 0.016 * float(i) * (1.0 + 0.45 * float(i)); o = max(o, mkAt(p + d * s, px).r - h - s * t); } return 1.0 - 0.55 * smoothstep(0.002, 0.016, o); }'].join('\n');
  api = { VERSION: VERSION, HOW: HOW, strength: strength, strong: 'light', press: press, create: create, GLSL: GLSL }; if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.TGKMarks = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
