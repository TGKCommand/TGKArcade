/* JON'S CHASSIS UNDER EVERY CAR (Tripo, 2027-01-02): rally, gt3 (Arcade and Realistic) and drift. LIVE since 2027-01-02. Drawing only: floor, subframes, lower suspension.
   Made by tools/chassis (game.mjs, build.mjs) in the Bastion's measures, reshaped here to each car's own floor height, wheel places, nose, tail and width.
   Shown in every outside view (the game's own simple underbody is only drawn while the car tumbles). Not on Low graphics. ?oldfloor=1 shows the game's own floor, and so does a computer whose graphics driver was lost in the last 7 days (tgk.gpureset). Only the chassis of the game being played is kept. */
window.TGKChassis = (function () {
  'use strict';
  var base = (document.currentScript && document.currentScript.src || 'assets/chassis/chassis.js').replace(/chassis\.js.*$/, ''), V = '2', A = { err: '', on: !/[?&]oldfloor\b/.test(location.search) }, S = {};
  try { if (JSON.parse(localStorage.getItem('tgk.gpureset') || '[]').some(function (t) { return Date.now() - t < 6048e5; })) A.on = false; } catch (e) { }
  function load(k) { var s = S[k]; if (s) return s; s = S[k] = {};
    Promise.all([fetch(base + k + '.bin?v=' + V).then(function (r) { if (!r.ok) throw new Error(k + ' ' + r.status); return r.arrayBuffer(); })].concat(['c', 'n'].map(function (q) { return new Promise(function (ok, no) { var i = new Image(); i.onload = function () { s['i' + q] = i; (i.decode ? i.decode() : Promise.resolve()).then(ok, ok); }; i.onerror = function () { no(new Error(k + ' picture ' + q)); }; i.src = base + k + '-' + q + '.jpg?v=' + V; }); })))
      .then(function (a) { s.B = a[0]; s.ready = true; }, function (e) { A.err = String(e); }); return s; }
  function make(T, s) { if (s.geo) return; var B = s.B, n = new DataView(B).getUint32(0, true), o = 4 + n, P = JSON.parse(new TextDecoder().decode(new Uint8Array(B, 4, n))).low, q = new Uint16Array(B.slice(o + P.p[0], o + P.p[0] + P.p[1] * 2)), c = q.length / 4, p = new Float32Array(c * 3), nr = new Int8Array(B, o + P.n[0], P.n[1]), nf = new Float32Array(c * 3), i, a, geo = s.geo = new T.BufferGeometry();
    for (i = 0; i < c; i++) for (a = 0; a < 3; a++) { p[i * 3 + a] = P.lo[a] + (P.hi[a] - P.lo[a]) * q[i * 4 + a] / 65535; nf[i * 3 + a] = nr[i * 4 + a] / 127; }
    geo.setAttribute('position', new T.BufferAttribute(p, 3)); geo.setAttribute('normal', new T.BufferAttribute(nf, 3)); geo.setAttribute('uv', new T.BufferAttribute(new Uint16Array(B.slice(o + P.u[0], o + P.u[0] + P.u[1] * 2)), 2, true)); geo.setIndex(new T.BufferAttribute(new Uint32Array(B.slice(o + P.i[0], o + P.i[0] + P.i[1] * 4)), 1)); s.B = null;
    var tx = function (k) { var t = new T.Texture(s['i' + k]); t.flipY = false; t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; t.needsUpdate = true; return t; };
    s.mat = new T.MeshStandardMaterial({ map: tx('c'), normalMap: tx('n'), roughness: 0.72, metalness: 0.15, side: T.DoubleSide, emissive: 0xffffff, emissiveIntensity: 0.55 }); s.mat.emissiveMap = s.mat.map; s.mat.normalScale.set(1, -1); }       /* (it lives in the car's own shadow: without its own light it is black) */
  /* along a list of [model, car] places, straight lines between them */
  function bend(L, v) { var i = 1; while (i < L.length - 1 && v > L[i][0]) i++; var a = L[i - 1], b = L[i]; return a[1] + (v - a[0]) * (b[1] - a[1]) / (b[0] - a[0]); }
  function shape(T, car, geo) { var U = car._ukInfo, H = car.holders, sh = H[0].parent !== car.body ? H[0].parent.position : { x: 0, y: 0, z: 0 }, zF = H[0].position.z + sh.z, zR = H[2].position.z + sh.z, yF = H[0].position.y - (H[0].userData.susOff || 0) + sh.y, yR = H[2].position.y - (H[2].userData.susOff || 0) + sh.y, kx = Math.max(0.78, Math.min(1.04, (Math.abs(H[0].position.x) - 0.23) / 0.648));
    var Z = [[-2.115, U.nR], [-1.595, zR], [-1.12, U.fB], [0.88, U.fF], [1.365, zF], [1.905, U.nF]], ys = function (hub, lid) { hub = Math.max(hub, U.fy + 0.06); return [[0.19, U.fy - 0.045], [0.259, U.fy], [0.42, hub], [0.67, Math.max(hub + 0.05, lid - 0.02)]]; }, YF = ys(yF, U.tpF), YR = ys(yR, U.tpR);
    var g = new T.BufferGeometry(), b = geo.attributes.position.array, p = new Float32Array(b.length), i; for (i = 0; i < b.length; i += 3) { p[i] = b[i] * kx; p[i + 1] = bend(b[i + 2] > 0 ? YF : YR, b[i + 1]); p[i + 2] = bend(Z, b[i + 2]); }
    g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('normal', geo.attributes.normal); g.setAttribute('uv', geo.attributes.uv); g.setIndex(geo.index); g.computeVertexNormals = function () { };       /* (a hit moves the points; the model keeps its own normals) */ return g; }
  /** every picture: kind is the game being played, under() makes the game's own simple underbody, view is the camera. Its dark shells stay (they close the bays from above), the model takes the place of the rest */
  A.tick = function (T, car, kind, view, early, under) { if (!A.on || !car) return; var s = load(kind), K = car._uk; if (!s.ready || (K && K._jon === kind)) { if (K && K._jon) K.visible = view !== 'cockpit' && view !== 'clear'; return; }
    if (!early && !s.geo) return;       /* never the first time in a running race: its pictures would go to the graphics chip there. The next race has it */
    if (!K) { under(); K = car._uk; } if (!K || !car._ukInfo) return; make(T, s); K.children.slice().forEach(function (m) { if (m.name !== 'uk_dark') { K.remove(m); m.geometry.dispose(); } });
    var m = new T.Mesh(shape(T, car, s.geo), s.mat); m.name = 'uk_jon'; m.castShadow = false; m.receiveShadow = true; K.add(m); K._jon = kind; K._ctx = null; K.visible = view !== 'cockpit' && view !== 'clear';
    for (var k in S) if (k !== kind && S[k].geo) { S[k].mat.map.dispose(); S[k].mat.normalMap.dispose(); S[k].mat.dispose(); } };       /* (made again by themselves if that game comes back) */
  A.ready = function (k) { return !!(S[k] && S[k].ready); };
  return A;
})();
