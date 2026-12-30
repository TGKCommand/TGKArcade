#!/usr/bin/env python3
"""Measuring rays against big models without looking at every triangle. Same hits to the bit. python3 -B tools/fast-rays/patch.py"""
W = r"""  /* FAST MEASURING RAYS (tools/fast-rays). three.js tests every triangle of a model for every ray; the car has half a million, and the seat, the glass, the parts and the cameras are all placed by such rays. Here the triangles of a big model are
     boxed in runs of 48 once, and only the runs whose box the ray meets are handed to the very same test, so every hit is the same. ?slowrays switches it off. */
  (function () {
    var P = THREE.Mesh.prototype, org = P.raycast, K = 48, inv = new THREE.Matrix4(), ray = new THREE.Ray(), sph = new THREE.Sphere(); if (P._fr9 || /[?&]slowrays\b/.test(location.search)) return; P._fr9 = org;
    function runs(g, pos, ix) { var n = Math.floor((ix ? ix.count : pos.count) / 3), m = Math.ceil(n / K), B = new Float32Array(m * 6), A = pos.array, S = pos.itemSize, I = ix && ix.array, r, i, e, q, k, v; for (r = 0; r < m; r++) { var a = Infinity, b = Infinity, c = Infinity, d = -Infinity, f = -Infinity, h = -Infinity; for (i = r * K * 3, e = Math.min(n * 3, i + K * 3); i < e; i++) { q = (I ? I[i] : i) * S; v = A[q]; if (v < a) a = v; if (v > d) d = v; v = A[q + 1]; if (v < b) b = v; if (v > f) f = v; v = A[q + 2]; if (v < c) c = v; if (v > h) h = v; } var p = 1e-4 + 1e-5 * Math.max(Math.abs(a), Math.abs(b), Math.abs(c), Math.abs(d), Math.abs(f), Math.abs(h)); k = r * 6; B[k] = a - p; B[k + 1] = b - p; B[k + 2] = c - p; B[k + 3] = d + p; B[k + 4] = f + p; B[k + 5] = h + p; } return B; }
    P.raycast = function (rc, out) {
      var g = this.geometry, m = this.material, pos = g && g.attributes && g.attributes.position, ix = g && g.index;
      if (!pos || !m || Array.isArray(m) || this.isSkinnedMesh || pos.isInterleavedBufferAttribute || pos.normalized || (ix ? ix.count : pos.count) < 1500 || g.morphAttributes && g.morphAttributes.position) return org.call(this, rc, out);
      var c = g._fr9, ver = pos.version + '|' + (ix ? ix.version : -1); if (!c || c.p !== pos || c.a !== pos.array || c.i !== ix || c.v !== ver) c = g._fr9 = { p: pos, a: pos.array, i: ix, v: ver, n: 0, B: null }; if (c.n++ < 1) return org.call(this, rc, out);       /* (a model asked once is not worth boxing) */
      if (g.boundingSphere === null) g.computeBoundingSphere(); sph.copy(g.boundingSphere).applyMatrix4(this.matrixWorld); if (!rc.ray.intersectsSphere(sph)) return;
      if (!c.B) c.B = runs(g, pos, ix); inv.copy(this.matrixWorld).invert(); ray.copy(rc.ray).applyMatrix4(inv);
      var B = c.B, o = ray.origin, d = ray.direction, ox = o.x, oy = o.y, oz = o.z, ix9 = 1 / d.x, iy9 = 1 / d.y, iz9 = 1 / d.z, R = g.drawRange, s0 = R.start, c0 = R.count, end = s0 + c0, n = B.length / 6, k, r, from = -1;
      try { for (r = 0; r <= n; r++) { var hit = false; if (r < n) { k = r * 6; var a, b, lo = -Infinity, hi = Infinity;
            if (d.x === 0) { if (ox < B[k] || ox > B[k + 3]) hi = -Infinity; } else { a = (B[k] - ox) * ix9; b = (B[k + 3] - ox) * ix9; if (a > b) { var t = a; a = b; b = t; } if (a > lo) lo = a; if (b < hi) hi = b; }
            if (d.y === 0) { if (oy < B[k + 1] || oy > B[k + 4]) hi = -Infinity; } else { a = (B[k + 1] - oy) * iy9; b = (B[k + 4] - oy) * iy9; if (a > b) { t = a; a = b; b = t; } if (a > lo) lo = a; if (b < hi) hi = b; }
            if (d.z === 0) { if (oz < B[k + 2] || oz > B[k + 5]) hi = -Infinity; } else { a = (B[k + 2] - oz) * iz9; b = (B[k + 5] - oz) * iz9; if (a > b) { t = a; a = b; b = t; } if (a > lo) lo = a; if (b < hi) hi = b; }
            hit = hi >= lo && hi >= 0; }
          if (hit) { if (from < 0) from = r; } else if (from >= 0) { var i0 = Math.max(s0, from * K * 3), i1 = Math.min(end, r * K * 3); from = -1; if (i1 > i0) { R.start = i0; R.count = i1 - i0; org.call(this, rc, out); } } } }
      finally { R.start = s0; R.count = c0; }
    };
  })();
"""
for p in ('index.html', 'rally.html'):
    s = open(p, encoding='utf8', newline='').read()
    a = "  var renderer, scene, camera, world = null, carObj = null,"
    assert s.count(a) == 1, p; s = s.replace(a, W + a); open(p, 'w', encoding='utf8', newline='').write(s); print(p, 'ok')
