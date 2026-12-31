/* TGK SHARED WORLD, W2: THE ROAD CLOSE TO THE CAR. Looks only.
   A game draws its road coarsely (Rally: a row of points every meter). Close to the car that is not enough: the road the tires stand on has ruts and lumps finer than that, and marks.js bends it further.
   So a piece of road round the car is drawn again, with points every 2.5 to 5 cm, from the exact ground of the game and the marks on top. The coarse road leaves out that piece. At its rim it runs into the coarse road, so there is no step.
   On it lie stones: real ones, in 3D. Where a tire has packed the ground only a few are left, pressed in; along the edge of the groove they pile up.

   It does not know a game. It asks a source:
     src.W            half the width it may cover (m).  src.s0, src.s1: first and last meter of road
     src.row(k, out)  one row across, at s = k * src.ds, src.NC places from -W to W, 24 numbers each: x, y, z, yCoarse | aA(4) | aB(4) | aS(3), 0 | aM(2), 0, 0 | coarse normal(3), 0
     src.material     the game's own ground material. It is used as it is, so near and far look the same */
(function (root) {
  'use strict';
  var Q = { low: null, medium: { cell: 0.045, along: 9, across: 6.3, ds: 0.33, dl: 0.18, stones: 6000, reach: 4.6 }, high: { cell: 0.026, along: 10, across: 7, ds: 0.25, dl: 0.125, stones: 22000, reach: 5.6 } }, TX = 6;
  /* reads the row pictures at a place on the road: s along, l across */
  var FETCH = ['uniform highp sampler2D uP0; uniform highp sampler2D uP1; uniform highp sampler2D uP2; uniform highp sampler2D uP3; uniform highp sampler2D uP4; uniform highp sampler2D uP5; uniform vec4 uPr; uniform vec4 uPc;',
    /* uPr: ds, rows kept, places across, half width */
    'vec4 pf(highp sampler2D t, float s, float l) { float f = s / uPr.x, k = floor(f), c = clamp((l + uPr.w) / (2.0 * uPr.w) * (uPr.z - 1.0), 0.0, uPr.z - 1.001), j = floor(c); f -= k; c -= j; int a = int(mod(k, uPr.y)), b = int(mod(k + 1.0, uPr.y)), i = int(j); return mix(mix(texelFetch(t, ivec2(i, a), 0), texelFetch(t, ivec2(i + 1, a), 0), c), mix(texelFetch(t, ivec2(i, b), 0), texelFetch(t, ivec2(i + 1, b), 0), c), f); }'].join('\n');
  function create(T, src, marks, quality, M) {
    var q = Q[quality]; if (!q) return null; var NC = Math.round(2 * src.W / q.dl) + 1, NR = Math.ceil(q.along / q.ds) + 6, tex = [], buf = [], i, cache = new Map(), api = { q: q, NC: NC, NR: NR, group: new T.Group(), rows: 0, ms: 0, NCs: NC }; src.NC = NC; src.ds = q.ds; api.group.name = 'nearRoad';
    for (i = 0; i < TX; i++) { buf.push(new Float32Array(NC * NR * 4)); var t = new T.DataTexture(buf[i], NC, NR, T.RGBAFormat, T.FloatType); t.minFilter = t.magFilter = T.NearestFilter; t.generateMipmaps = false; t.flipY = false; t.unpackAlignment = 4; tex.push(t); }
    var held = new Int32Array(NR).fill(-1e9), U = api.uni = { uPr: { value: new T.Vector4(q.ds, NR, NC, src.W) }, uPc: { value: new T.Vector4(0, 0, 0, 0) }, uPwin: { value: new T.Vector4(0, 0, 0, 0) }, uPon: { value: 0 } }; for (i = 0; i < TX; i++) U['uP' + i] = { value: tex[i] };
    function raw(k) { var r = cache.get(k); if (!r) { r = new Float32Array(NC * 24); src.row(k, r); cache.set(k, r); api.rows++; if (cache.size > 400) { var f = cache.keys(); for (var z = 0; z < 120; z++) cache.delete(f.next().value); } } return r; }
    /* the slope of the fine ground itself goes into its light */
    function load(k) { var a = raw(k), p = raw(k - 1), n = raw(k + 1), o = ((k % NR) + NR) % NR, j, c, m; for (j = 0; j < NC; j++) { var b = j * 24, l = Math.max(0, j - 1) * 24, r = Math.min(NC - 1, j + 1) * 24, ax = a[r] - a[l], ay = a[r + 1] - a[l + 1], az = a[r + 2] - a[l + 2], bx = n[b] - p[b], by = n[b + 1] - p[b + 1], bz = n[b + 2] - p[b + 2], nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx, h = Math.hypot(nx, ny, nz) || 1; if (ny < 0) h = -h; for (c = 0; c < TX; c++) for (m = 0; m < 4; m++) buf[c][(o * NC + j) * 4 + m] = a[b + c * 4 + m]; buf[3][(o * NC + j) * 4 + 3] = nx / h; buf[4][(o * NC + j) * 4 + 2] = ny / h; buf[4][(o * NC + j) * 4 + 3] = nz / h; } held[o] = k; }

    var ni = Math.round(q.along / q.cell), nj = Math.round(q.across / q.cell), P = new Float32Array((ni + 1) * (nj + 1) * 3), I = new Uint32Array(ni * nj * 6), o = 0, a, b; for (a = 0; a <= ni; a++) for (b = 0; b <= nj; b++) { P[o++] = a / ni; P[o++] = 0; P[o++] = b / nj; } o = 0; for (a = 0; a < ni; a++) for (b = 0; b < nj; b++) { var v = a * (nj + 1) + b; I[o++] = v; I[o++] = v + nj + 1; I[o++] = v + 1; I[o++] = v + 1; I[o++] = v + nj + 1; I[o++] = v + nj + 2; }
    var g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setIndex(new T.BufferAttribute(I, 1)); g.boundingSphere = new T.Sphere(new T.Vector3(), 1e6);
    var base = src.material, mat = base.clone(); Object.assign(mat.userData, base.userData); mat.extensions = { derivatives: true }; mat.polygonOffset = true; mat.polygonOffsetFactor = -0.5; mat.polygonOffsetUnits = -1;
    mat.onBeforeCompile = function (sh, r) { base.onBeforeCompile.call(base, sh, r); for (var k in U) sh.uniforms[k] = U[k]; var s = sh.vertexShader;
      s = s.replace('attribute vec4 aA; attribute vec4 aB;', 'vec4 aA; vec4 aB;').replace('attribute vec2 aM;', 'vec2 aM;').replace('attribute vec3 aS;', FETCH + '\nuniform vec4 uPwin; vec3 aS; vec3 pPos; vec3 pNor;\n' + (/uMk0/.test(s) ? '' : M.GLSL) + ['',
        'void nearFetch() { float s = uPwin.x + position.x * uPwin.z, l = uPwin.y + position.z * uPwin.w; vec4 a = pf(uP0, s, l); aA = pf(uP1, s, l); aB = pf(uP2, s, l); vec4 c = pf(uP3, s, l), d = pf(uP4, s, l), e = pf(uP5, s, l); aS = c.xyz; aM = d.xy; float w = min(min(position.x, 1.0 - position.x) * uPwin.z, min(position.z, 1.0 - position.z) * uPwin.w), k = smoothstep(0.04, 0.70, w); vec3 nf = vec3(c.w, d.z, d.w); pNor = normalize(mix(e.xyz, nf, k));',
        '  float h = 0.25 * (mkAt(a.xz + vec2(0.006, 0.006), 0.0).r + mkAt(a.xz - vec2(0.006, 0.006), 0.0).r + mkAt(a.xz + vec2(0.006, -0.006), 0.0).r + mkAt(a.xz + vec2(-0.006, 0.006), 0.0).r); pPos = vec3(a.x, mix(a.w, a.y + h, k), a.z); }',
        '#define position pPos', '#define normal pNor', ''].join('\n')).replace('void main() {', 'void main() { nearFetchCall').replace('nearFetchCall', 'nearFetch();');
      sh.vertexShader = s; sh.fragmentShader = sh.fragmentShader.replace(/\/\*NEAR-HOLE\*\/[^]*?\/\*NEAR-END\*\//, ''); };
    mat.customProgramCacheKey = function () { return 'near1|' + base.customProgramCacheKey(); };
    var mesh = api.mesh = new T.Mesh(g, mat); mesh.frustumCulled = false; mesh.receiveShadow = true; mesh.renderOrder = 0.35; mesh.name = 'nearRoadMesh'; mesh.visible = false; api.group.add(mesh);

    /* ---- the stones ---- */
    var ico = new T.IcosahedronGeometry(1, 0), sg = new T.InstancedBufferGeometry(), A1 = new Float32Array(q.stones * 4), A2 = new Float32Array(q.stones * 4), sd = 7, rnd = function () { sd = (Math.imul(sd, 1664525) + 1013904223) >>> 0; return sd / 4294967296; }, pp = ico.attributes.position.array.slice(), vj = {};
    for (i = 0; i < pp.length; i += 3) { var ky = pp[i].toFixed(2) + pp[i + 1].toFixed(2) + pp[i + 2].toFixed(2), jf = vj[ky] || (vj[ky] = 0.74 + 0.5 * rnd()); pp[i] *= jf; pp[i + 1] *= jf; pp[i + 2] *= jf; } var fg = new T.BufferGeometry(); fg.setAttribute('position', new T.BufferAttribute(pp, 3)); fg.computeVertexNormals(); sg.setAttribute('position', fg.attributes.position); sg.setAttribute('normal', fg.attributes.normal);
    for (i = 0; i < q.stones * 4; i++) { A1[i] = rnd(); A2[i] = rnd(); } sg.setAttribute('iA', new T.InstancedBufferAttribute(A1, 4)); sg.setAttribute('iB', new T.InstancedBufferAttribute(A2, 4)); sg.instanceCount = q.stones; sg.boundingSphere = new T.Sphere(new T.Vector3(), 1e6);
    var sm = new T.MeshPhongMaterial({ color: 0xffffff, specular: 0x0c0c0c, shininess: 12 }); sm.userData.wxDr = 1; var SU = api.stoneUni = Object.assign({ uSt: { value: new T.Vector4(0, q.along, q.reach, 1) }, uCam9: { value: new T.Vector3() } }, src.stoneUniforms || {});
    sm.onBeforeCompile = function (sh) { var k; for (k in U) sh.uniforms[k] = U[k]; for (k in marks.uni) sh.uniforms[k] = marks.uni[k]; for (k in SU) sh.uniforms[k] = SU[k];
      sh.vertexShader = sh.vertexShader.replace('#include <common>', ['#include <common>', 'attribute vec4 iA; attribute vec4 iB; varying vec4 vSt; varying vec3 vTint; varying vec4 vLit; uniform vec4 uSt; uniform vec3 uCam9;', FETCH, M.GLSL, src.stoneGLSL,
        'vec3 sP; vec3 sN; void stone() { float L = uSt.y, s = uSt.x + mod(iA.x * L - uSt.x, L), l = (iA.y * 2.0 - 1.0) * (uPr.w - 0.4); vec4 a = pf(uP0, s, l), A = pf(uP1, s, l), S = pf(uP3, s, l), D = pf(uP4, s, l), B = pf(uP2, s, l); vec4 m = mkAt(a.xz, 0.0);',
        '  float dist = distance(vec3(a.x, a.y, a.z), uCam9), lie = stoneLoose(a.xyz, A, B, S), dens = clamp(lie * (1.0 - 0.94 * m.g) + 2.6 * m.b * uSt.w, 0.0, 1.0);',
        '  float big = iB.x * iB.x * (1.0 + 0.35 * m.b), r = mix(0.0060, 0.0190, big) + 0.012 * step(0.97, iB.w), keep = smoothstep(0.0, 0.10, dens - iA.z * 0.96) * (1.0 - smoothstep(uSt.z * (0.45 + 0.55 * big), uSt.z * (0.75 + 0.6 * big), dist)); r *= keep;',
        '  float c1 = cos(iA.w * 6.283), s1 = sin(iA.w * 6.283), c2 = cos(iB.y * 6.283), s2 = sin(iB.y * 6.283); vec3 sc = vec3(1.0 + 0.45 * iB.z, 0.62 + 0.25 * iB.w, 1.0 - 0.2 * iB.z); mat3 R1 = mat3(c2, s2, 0.0, -s2, c2, 0.0, 0.0, 0.0, 1.0), R2 = mat3(c1, 0.0, -s1, 0.0, 1.0, 0.0, s1, 0.0, c1); mat3 tl = mat3(1.0, 0.0, 0.0, 0.0, cos(0.7 * iB.z - 0.35), sin(0.7 * iB.z - 0.35), 0.0, -sin(0.7 * iB.z - 0.35), cos(0.7 * iB.z - 0.35));',
        '  vec3 q = R2 * tl * (sc * (R1 * position)); sN = normalize(R2 * tl * ((R1 * normal) / sc)); float bed = mix(0.30, -0.45, m.g); sP = a.xyz + vec3(0.0, m.r + r * bed, 0.0) + q * r; vSt = vec4(0.5 + 0.5 * q.y, keep, iB.w, 0.0); vTint = stoneTint(a.xz, iB, m); vLit = vec4(B.y, D.xy, m.g); if (keep < 0.02) sP = vec3(0.0, -9999.0, 0.0); }'].join('\n'))
        .replace('void main() {', 'void main() { stone();').replace('#include <beginnormal_vertex>', 'vec3 objectNormal = sN;').replace('#include <begin_vertex>', 'vec3 transformed = sP;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vSt; varying vec3 vTint; varying vec4 vLit;\n' + (src.stoneLightGLSL || '')).replace('#include <map_fragment>', 'diffuseColor.rgb = vTint * (0.74 + 0.30 * smoothstep(0.05, 0.70, vSt.x));').replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n' + (src.stoneLight || '')); };
    sm.customProgramCacheKey = function () { return 'nearStone1|' + (src.key || ''); }; var sMesh = api.stones = new T.Mesh(sg, sm); sMesh.frustumCulled = false; sMesh.receiveShadow = true; sMesh.renderOrder = 0.36; sMesh.name = 'nearStones'; sMesh.visible = false; api.group.add(sMesh);
    api.stoneCount = q.stones; api.triangles = ni * nj * 2 + q.stones * 20;

    /** s, l: the middle of the piece. cam: the eye, in the game's own coordinates */
    api.update = function (s, l, cam) { var t0 = performance.now(), ca = Math.max(q.ds, 0.25), sm9 = Math.round(s / ca) * ca, W = src.W - 0.05, lm = cl(Math.round(l / (q.cell * 4)) * q.cell * 4, -W + q.across / 2, W - q.across / 2), s0 = sm9 - q.along / 2, k, n = 0; if (q.across >= 2 * W) lm = 0; if (s0 < src.s0 + 1 || s0 + q.along > src.s1 - 1) { api.show(false); return; }
      for (k = Math.floor(s0 / q.ds) - 1; k <= Math.ceil((s0 + q.along) / q.ds) + 1; k++) if (held[((k % NR) + NR) % NR] !== k) { load(k); n++; } if (n) tex.forEach(function (x) { x.needsUpdate = true; });
      U.uPwin.value.set(s0, lm - q.across / 2, q.along, q.across); U.uPon.value = 1; SU.uSt.value.x = s0; SU.uCam9.value.copy(cam); api.show(true); api.ms += performance.now() - t0; };
    api.show = function (v) { mesh.visible = sMesh.visible = v; if (!v) U.uPon.value = 0; };
    api.bytes = function () { return { graphics: TX * NC * NR * 16 + P.byteLength + I.byteLength + (A1.byteLength + A2.byteLength), page: cache.size * NC * 96 }; };
    api.dispose = function () { g.dispose(); sg.dispose(); mat.dispose(); sm.dispose(); tex.forEach(function (x) { x.dispose(); }); };
    return api; }
  function cl(x, a, b) { return x < a ? a : x > b ? b : x; }
  /** the coarse road leaves out the piece that is drawn finely. sName, lName: where its shader has the place on the road */
  var HOLE = function (s, l) { return 'if (uPon > 0.5) { vec2 h9 = (vec2(' + s + ', ' + l + ') - uPwin.xy) / uPwin.zw; if (h9.x > 0.004 && h9.x < 0.996 && h9.y > 0.006 && h9.y < 0.994) discard; }'; };
  var api0 = { Q: Q, create: create, HOLE: HOLE, FETCH: FETCH }; if (typeof module !== 'undefined' && module.exports) module.exports = api0; else root.TGKNearRoad = api0;
})(typeof globalThis !== 'undefined' ? globalThis : this);
