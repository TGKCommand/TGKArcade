/* JON'S RALLY CHASSIS UNDER THE BASTION (Tripo, 2027-01-02). STAFF PAGE ONLY. Drawing only: floor, subframes and lower suspension, made by tools/chassis/game.mjs.
   Shown in every outside view, also on jumps (the game's own simple underbody is only drawn while the car tumbles). Not on Low graphics. ?oldfloor=1 shows the game as it is. */
window.TGKChassis = (function () {
  'use strict';
  var base = (document.currentScript && document.currentScript.src || 'assets/chassis/chassis.js').replace(/chassis\.js.*$/, ''), A = { ready: false, err: '', on: !/[?&]oldfloor\b/.test(location.search) }, B = null, H = null, img = {}, geo = null, mat = null, V = '1';
  A.load = function () { if (A.asked || !A.on) return; A.asked = true;
    Promise.all([fetch(base + 'bastion.bin?v=' + V).then(function (r) { if (!r.ok) throw new Error('chassis ' + r.status); return r.arrayBuffer(); })].concat(['c', 'n'].map(function (k) { return new Promise(function (ok, no) { var i = new Image(); i.onload = function () { img[k] = i; (i.decode ? i.decode() : Promise.resolve()).then(ok, ok); }; i.onerror = function () { no(new Error('chassis picture ' + k)); }; i.src = base + 'bastion-' + k + '.jpg?v=' + V; }); })))
      .then(function (a) { B = a[0]; A.ready = true; }, function (e) { A.err = String(e); }); };
  function make(T) { if (geo) return; var n = new DataView(B).getUint32(0, true), o = 4 + n, P = JSON.parse(new TextDecoder().decode(new Uint8Array(B, 4, n))).low, q = new Uint16Array(B.slice(o + P.p[0], o + P.p[0] + P.p[1] * 2)), c = q.length / 4, p = new Float32Array(c * 3), i, a;
    for (i = 0; i < c; i++) for (a = 0; a < 3; a++) p[i * 3 + a] = P.lo[a] + (P.hi[a] - P.lo[a]) * q[i * 4 + a] / 65535;
    geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(p, 3)); geo.setAttribute('normal', new T.BufferAttribute(new Int8Array(B.slice(o + P.n[0], o + P.n[0] + P.n[1])), 4, true)); geo.setAttribute('uv', new T.BufferAttribute(new Uint16Array(B.slice(o + P.u[0], o + P.u[0] + P.u[1] * 2)), 2, true)); geo.setIndex(new T.BufferAttribute(new Uint32Array(B.slice(o + P.i[0], o + P.i[0] + P.i[1] * 4)), 1)); B = null;
    var tx = function (k) { var t = new T.Texture(img[k]); t.flipY = false; t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; t.needsUpdate = true; return t; };
    mat = new T.MeshStandardMaterial({ map: tx('c'), normalMap: tx('n'), roughness: 0.72, metalness: 0.15, side: T.DoubleSide, emissive: 0xffffff, emissiveMap: null, emissiveIntensity: 0 }); mat.normalScale.set(1, -1); mat.emissiveMap = mat.map; mat.emissiveIntensity = 0.55;       /* it lives in the car's own shadow: without this it is black */ }
  /** after the game has made its own simple underbody: keep its dark shells (they close the bays from above), put the model in place of the rest */
  A.fit = function (T, car) { var K = car._uk; if (!K || K._jon || !A.ready || car.bodyId !== 'bastion') return false; make(T); K.children.slice().forEach(function (m) { if (m.name !== 'uk_dark') { K.remove(m); m.geometry.dispose(); } }); var m = new T.Mesh(geo, mat); m.name = 'uk_jon'; m.castShadow = false; m.receiveShadow = true; K.add(m); K._jon = true; return true; };
  A.show = function (car, view) { var K = car && car._uk; if (K && K._jon) K.visible = view !== 'cockpit' && view !== 'clear'; };
  return A;
})();
