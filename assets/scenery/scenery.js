/* TGK scenery pilot (STAFF DEMO ONLY). Adds real modelled rocks, trees and bushes beside the road as instanced meshes.
   Visual only: no physics, no collision, no change to the course. Off with ?scn=0, density with ?scnd=0.5 (default 1). */
(function () {
  'use strict';
  var qs = location.search; if (/[?&]scn=0\b/.test(qs)) return;
  var DENS = (function () { var m = /[?&]scnd=([0-9.]+)/.exec(qs); return m ? Math.max(0.05, Math.min(2, parseFloat(m[1]))) : 1; })();
  var BASE = (function () { var s = document.currentScript; return s && s.src ? s.src.replace(/[^\/]*$/, '') : 'assets/scenery/'; })();
  /* file, target size (m) and which dimension it is: 'w' widest side, 'h' height */
  var DEF = {
    natural: ['natural.glb', 4.2, 'w'], boulder: ['boulder.glb', 2.4, 'w'], cluster: ['cluster.glb', 4.6, 'w'], cliff: ['cliff.glb', 8, 'w'], grey: ['grey.glb', 4.5, 'w'],
    platform: ['platform.glb', 6, 'w'], desert: ['desert.glb', 9, 'w'],
    pine: ['pine.glb', 11, 'h'], oak: ['oak.glb', 9, 'h'], oak2: ['oak2.glb', 8.5, 'h'], birch: ['birch.glb', 8, 'h'], bushA: ['bushA.glb', 1.6, 'h'], bushB: ['bushB.glb', 1.5, 'h']
  };
  /* what each look gets: [type, weight, min lateral beyond the road edge, max extra lateral, scale jitter] */
  var SETS = {
    green: [['natural', 3, 0, 10], ['boulder', 4, 0, 10], ['cluster', 2.2, 0, 10], ['grey', 1.6, 0, 10], ['cliff', 1.3, 6, 10], ['pine', 4, 4, 30], ['oak', 2, 4, 30], ['oak2', 2, 4, 30], ['birch', 1.5, 4, 30], ['bushA', 3, 0, 8], ['bushB', 3, 0, 8]],
    dry: [['platform', 2.5, 0, 12], ['desert', 1.5, 10, 14], ['natural', 2, 0, 10], ['boulder', 3, 0, 10], ['grey', 1.5, 0, 10]],
    other: [['natural', 3, 0, 10], ['boulder', 4, 0, 10], ['grey', 1.5, 0, 10]]
  };
  function setOf(track) {
    var b = track.biome, l = track.look || track.theme || '';
    if (l === 'alps' || b === 'alps') return SETS.other;
    if (b === 'desert' || b === 'canyon' || l === 'beach') return SETS.dry;
    if (b === 'forest' || b === 'mountain' || b === 'countryside' || l === 'touge') return SETS.green;
    return SETS.other;
  }
  var CACHE = {};
  function loadModel(THREE, key) {
    if (CACHE[key]) return CACHE[key];
    var d = DEF[key];
    CACHE[key] = new Promise(function (ok) {
      new THREE.GLTFLoader().load(BASE + d[0], function (g) {
        var sc = g.scene; sc.updateMatrixWorld(true);
        var bb = new THREE.Box3().setFromObject(sc), sz = bb.getSize(new THREE.Vector3()), c = bb.getCenter(new THREE.Vector3());
        var dim = d[2] === 'h' ? sz.y : Math.max(sz.x, sz.z), parts = [];
        sc.traverse(function (o) {
          if (!o.isMesh) return;
          var m = [].concat(o.material)[0].clone(); m.metalness = 0; m.roughness = 0.95; m.side = THREE.DoubleSide; if (m.map) m.map.anisotropy = 2;
          m.envMapIntensity = 0.3;
          parts.push({ geo: o.geometry, mat: m, mw: o.matrixWorld.clone() });
        });
        var pre = new THREE.Matrix4().makeTranslation(-c.x, -bb.min.y, -c.z);
        ok({ parts: parts, pre: pre, dim: dim, size: d[1], tris: parts.reduce(function (a, p) { return a + (p.geo.index ? p.geo.index.count : p.geo.attributes.position.count) / 3; }, 0) });
      }, undefined, function () { ok(null); });
    });
    return CACHE[key];
  }
  window.__TGKSCN = function (THREE, root, track, q, drawnH, nearest) {
    if (!THREE.GLTFLoader || !drawnH || !nearest) return;
    var group = new THREE.Group(); group.name = 'tgkScenery'; root.add(group);
    var set = setOf(track), types = {}; set.forEach(function (s) { types[s[0]] = 1; });
    var keys = Object.keys(types);
    Promise.all(keys.map(function (k) { return loadModel(THREE, k).then(function (m) { return [k, m]; }); })).then(function (arr) {
      var M = {}; arr.forEach(function (a) { if (a[1]) M[a[0]] = a[1]; });
      if (!Object.keys(M).length) return;
      var rng = (function () { var h = 2166136261, s = String(track.seedStr || track.name || 'x') + ':scn'; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } var a = h >>> 0; return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; })();
      var hw = track.width / 2, N = track.N, ds = Math.hypot(track.X[1] - track.X[0], track.Z[1] - track.Z[0]) || 3, L = N * ds;
      var pts = [], CHUNK = 90, chunks = {}, hist = [], lastAt = {}, placed = 0, tri = 0, byType = {};
      var avail = set.filter(function (s) { return M[s[0]]; });
      function pick(s) {
        var bag = avail.filter(function (e) { return hist.slice(-4).indexOf(e[0]) < 0 && (lastAt[e[0]] === undefined || s - lastAt[e[0]] > 26); });
        if (!bag.length) bag = avail.filter(function (e) { return hist.slice(-2).indexOf(e[0]) < 0; });
        var tot = 0; bag.forEach(function (e) { tot += e[1]; }); var r = rng() * tot; for (var i = 0; i < bag.length; i++) { r -= bag[i][1]; if (r <= 0) return bag[i]; } return bag[0];
      }
      var startI = track.startIdx || 0, finI = track.finishIdx || N - 1;
      for (var s = 10; s < L - 6; s += (4 + rng() * 6) / DENS) {
        var i = Math.min(N - 1, Math.round(s / ds)), tx = track.TX[i], tz = track.TZ[i], nx = -tz, nz = tx;
        for (var sd = -1; sd <= 1; sd += 2) {
          if (rng() < 0.4) continue;
          var e = pick(s + (sd > 0 ? 0 : 3)); if (!e) continue; var mdl = M[e[0]];
          var jit = 0.7 + rng() * 0.6, size = mdl.size * jit, rad = (mdl.size * jit) * 0.5 * (DEF[e[0]][2] === 'h' ? 0.35 : 0.9);
          var lat = hw + 8.5 + e[2] + rng() * e[3];
          var x = track.X[i] + nx * sd * lat, z = track.Z[i] + nz * sd * lat;
          var k = 0, md = 1e9; for (var q = 0; q < N; q++) { var dq = (x - track.X[q]) * (x - track.X[q]) + (z - track.Z[q]) * (z - track.Z[q]); if (dq < md) { md = dq; k = q; } } if (Math.sqrt(md) < hw + 8 + rad * 0.5) continue;    /* nowhere near any part of the road (hairpins, parallel stretches) */
          var y = drawnH(track, x, z); if (!(y > -1e8)) continue;
          var dy = y - track.Y[k]; if (e[0] === 'cliff' ? (dy < -1 || dy > 9) : (dy < -3 || dy > 3.2)) continue;
          if (Math.abs(i - startI) < 12 || Math.abs(i - finI) < 12) continue;      /* keep the start and finish areas clear */
          var cx = Math.floor(s / CHUNK), ch = chunks[cx] || (chunks[cx] = {}); (ch[e[0]] = ch[e[0]] || []).push([x, y - 0.05 * size, z, rng() * 6.283, size / mdl.dim]);
          pts.push([x, z, e[0], y]); hist.push(e[0]); lastAt[e[0]] = s; placed++; tri += mdl.tris; byType[e[0]] = (byType[e[0]] || 0) + 1;
        }
      }
      var m4 = new THREE.Matrix4(), mr = new THREE.Matrix4(), ms = new THREE.Matrix4(), mt = new THREE.Matrix4();
      Object.keys(chunks).forEach(function (cx) {
        var ch = chunks[cx], g = new THREE.Group(), cxm = 0, czm = 0, cn = 0;
        Object.keys(ch).forEach(function (t) {
          var mdl = M[t], list = ch[t];
          mdl.parts.forEach(function (p) {
            var im = new THREE.InstancedMesh(p.geo, p.mat, list.length); im.frustumCulled = false; im.castShadow = false; im.receiveShadow = true;
            list.forEach(function (a, j) {
              mt.makeTranslation(a[0], a[1], a[2]); mr.makeRotationY(a[3]); ms.makeScale(a[4], a[4], a[4]);
              m4.copy(mt).multiply(mr).multiply(ms).multiply(mdl.pre).multiply(p.mw); im.setMatrixAt(j, m4);
            });
            im.instanceMatrix.needsUpdate = true; g.add(im);
          });
          list.forEach(function (a) { cxm += a[0]; czm += a[2]; cn++; });
        });
        var lod = new THREE.LOD(); lod.position.set(cxm / cn, 0, czm / cn);
        g.position.set(-lod.position.x, 0, -lod.position.z); var wrap = new THREE.Group(); wrap.add(g);      /* chunk groups are drawn in world space; the LOD only decides near or gone */
        lod.addLevel(wrap, 0); lod.addLevel(new THREE.Object3D(), 230); group.add(lod);
      });
      window.__scnStats = { placed: placed, tris: Math.round(tri), byType: byType, chunks: Object.keys(chunks).length, look: track.look || track.theme || track.biome, dens: DENS, pts: pts };
    });
  };
})();
