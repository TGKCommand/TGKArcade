  /* ===== TERRAIN2 STAFF PILOT: the corridor drawn exactly on the ground the car drives on (staff preview only) =====
     A fine strip along both edges (every road sample, ~30 points across out to 26 m) whose every vertex is C.groundAt(), so the
     shoulder, ditch, bank and embankment you see are the physics ground to the millimetre. Its colours fade into the normal
     terrain's own colours at its outer edge and wherever the profile is off, so there is no seam. */
  function t2Strip(THREE, track, pal) {
    var N = track.N, half = track.width / 2, P2 = track.t2, T = track.terrain, tmp = {}, ss = C.smoothstep;
    var U = [0.02, 0.35, 0.7, 1.0, 1.3, 1.6, 1.9, 2.2, 2.5, 2.8, 3.1, 3.4, 3.8, 4.2, 4.7, 5.2, 5.8, 6.5, 7.3, 8.2, 9.2, 10.4, 11.8, 13.4, 15.2, 17.2, 19.4, 21.8, 24.2, 26.4], nU = U.length;
    var LC = LOOK2_COL[LK(track)] || LOOK2_COL.forest, cA = new THREE.Color(LC.a), cB = new THREE.Color(LC.b), cL = new THREE.Color(LC.litter || LC.b), cR = new THREE.Color(LC.rock || pal.rock), dirt = new THREE.Color(pal.dirt);
    var grav = new THREE.Color(0x6e675c), grav2 = new THREE.Color(0x585247), damp = new THREE.Color(0x3d4430), soil = new THREE.Color(0x5b4532), soil2 = new THREE.Color(0x6e5a44), rockF = new THREE.Color(0x6f716d), tc = new THREE.Color(), t2c = new THREE.Color(), gc = new THREE.Color();
    var H0 = T.H, nx = T.nx, nz = T.nz;
    function gridVtxCol(i, j, out) {       /* the normal terrain's colour at one of its grid points (same recipe as terrainMeshV2's forest branch) */
      i = Math.max(0, Math.min(nx - 1, i)); j = Math.max(0, Math.min(nz - 1, j));
      var x = T.x0 + i * T.cell, z = T.z0 + j * T.cell, h = H0[j * nx + i];
      var hl = H0[j * nx + Math.max(0, i - 1)], hr = H0[j * nx + Math.min(nx - 1, i + 1)], hd = H0[Math.max(0, j - 1) * nx + i], hu = H0[Math.min(nz - 1, j + 1) * nx + i];
      var gx = (hr - hl) / (2 * T.cell), gz = (hu - hd) / (2 * T.cell), ny = 1 / Math.sqrt(1 + gx * gx + gz * gz), curv = (hl + hr + hd + hu - 4 * h) / (T.cell * T.cell);
      var f1 = fbm(x * 0.012, z * 0.012), f2 = fbm(x * 0.05 + 11, z * 0.05 - 4), k2 = C.nearest(track, x, z), dd = Math.hypot(x - track.X[k2], z - track.Z[k2]);
      out.copy(cA).lerp(cB, ss(0.3, 0.7, f1)); out.lerp(cL, ss(0.6, 0.8, f2) * 0.55); if (ny < 0.85) out.lerp(cR, Math.min(1, (0.85 - ny) * 3.0));
      if (dd < half + 8) out.lerp(dirt, 1 - ss(half + 3, half + 8, dd));
      out.multiplyScalar(Math.min(1.08, Math.max(0.6, 1 - curv * 2.0)) * (0.86 + 0.14 * ny) * (0.95 + 0.1 * fbm(x * 0.09, z * 0.09))); return out;
    }
    var g00 = new THREE.Color(), g10 = new THREE.Color(), g01 = new THREE.Color(), g11 = new THREE.Color();
    function gridCol(x, z, out) { var fx = (x - T.x0) / T.cell, fz = (z - T.z0) / T.cell, i = Math.floor(fx), j = Math.floor(fz), ux = fx - i, uz = fz - j;
      gridVtxCol(i, j, g00); gridVtxCol(i + 1, j, g10); gridVtxCol(i, j + 1, g01); gridVtxCol(i + 1, j + 1, g11);
      out.setRGB((g00.r * (1 - ux) + g10.r * ux) * (1 - uz) + (g01.r * (1 - ux) + g11.r * ux) * uz, (g00.g * (1 - ux) + g10.g * ux) * (1 - uz) + (g01.g * (1 - ux) + g11.g * ux) * uz, (g00.b * (1 - ux) + g10.b * ux) * (1 - uz) + (g01.b * (1 - ux) + g11.b * ux) * uz); return out; }
    var pos = [], col = [], idx = [], nV = 0, ST = { rows: 0, verts: 0 };
    for (var sd = 0; sd < 2; sd++) {
      var sg = sd === 0 ? 1 : -1, A = P2.side[sd], on = new Uint8Array(N), k, q;
      for (k = 0; k < N; k++) if (A.en[k] > 0.003) for (q = Math.max(0, k - 3); q <= Math.min(N - 1, k + 3); q++) on[q] = 1;
      var prevRow = -1;
      for (k = 0; k < N; k++) {
        if (!on[k]) { prevRow = -1; continue; }
        var nxr = track.TZ[k], nzr = -track.TX[k], ueK = Math.min(A.ue[k], U[nU - 1]), row = nV, en = A.en[k], usK = A.us[k];
        var hs = [], us2 = [];
        for (q = 0; q < nU; q++) { var u = Math.min(U[q], ueK + 0.3), lat = sg * (half + u), x = track.X[k] + nxr * lat, z = track.Z[k] + nzr * lat, y = C.groundAt(track, x, z, k, tmp).gy;
          pos.push(x, y, z); hs.push(y); us2.push(u); nV++; }
        for (q = 0; q < nU; q++) {
          var uq = us2[q], x2 = pos[(row + q) * 3], z2 = pos[(row + q) * 3 + 2], y2 = hs[q], rel = y2 - track.Y[k];
          var sl = q > 0 && q < nU - 1 ? Math.abs(hs[q + 1] - hs[q - 1]) / Math.max(0.05, us2[q + 1] - us2[q - 1]) : 0, n1 = fbm(x2 * 0.21, z2 * 0.21), n2 = fbm(x2 * 0.6 + 3, z2 * 0.6 - 7);
          // grass and litter, as the normal terrain
          tc.copy(cA).lerp(cB, ss(0.3, 0.7, fbm(x2 * 0.012, z2 * 0.012))); tc.lerp(cL, ss(0.6, 0.8, fbm(x2 * 0.05 + 11, z2 * 0.05 - 4)) * 0.55);
          // bank faces and embankments: exposed soil, rock showing through on the steepest cut faces
          if (sl > 0.12) { var sK = track.S[k], streak = fbm(sK * 0.16 + sd * 31, uq * 0.22 + rel * 0.5), patch = fbm(sK * 0.045 + sd * 7, uq * 0.12);
            var bare = ss(0.3, 0.62, sl) * ss(0.54, 0.74, 0.55 * streak + 0.45 * patch + 0.1 * ss(0.4, 0.62, sl)) * (rel > 0 ? 0.95 : 0.6);       // grass holds most of the slope; bare soil shows in streaks and patches, more on the steepest faces
            t2c.copy(soil).lerp(soil2, ss(0.4, 0.7, n2));
            var rk = rel > 1.2 ? ss(0.45, 0.6, sl) * ss(0.56, 0.72, fbm(sK * 0.07 + 5, rel * 0.35 + sd * 3)) : 0; if (rk > 0) { gc.copy(rockF).multiplyScalar(0.82 + 0.3 * fbm(sK * 0.3, rel * 1.4)); t2c.lerp(gc, rk); bare = Math.max(bare, rk * 0.95); }       // rock showing through on the tallest cut faces
            tc.lerp(t2c, bare); }
          // the ditch: damp, darker, mossy, with gravel in the invert
          var inv = rel < -0.12 && uq > usK - 0.1 && uq < usK + 4 ? ss(-0.12, -0.42, rel) : 0; if (inv > 0) { t2c.copy(damp).lerp(grav2, ss(0.55, 0.75, n2) * 0.6); tc.lerp(t2c, inv * 0.85); }
          // the shoulder: compacted grey-brown gravel, worn darker where tyres run
          if (uq < usK + 0.15) { t2c.copy(grav).lerp(grav2, ss(0.35, 0.75, n2) * 0.7); t2c.lerp(dirt, 0.25 + 0.2 * n1); tc.copy(t2c); }
          else if (uq < usK + 1.2 && rel > -0.15) tc.lerp(grav, 0.45 * (1 - ss(usK + 0.15, usK + 1.2, uq)));
          tc.multiplyScalar(0.97 + 0.08 * n1);
          // fade into the normal terrain's colour at the outer edge and wherever the profile is off
          var wg = Math.max(ss(ueK - 7, ueK, uq), 1 - ss(0.05, 0.6, en)); if (uq < usK + 0.15 && en > 0.05) wg *= 0.3;
          if (wg > 0.001) { gridCol(x2, z2, gc); tc.lerp(gc, wg); }
          col.push(tc.r, tc.g, tc.b);
        }
        if (prevRow >= 0) for (q = 0; q < nU - 1; q++) { var a = prevRow + q, b = prevRow + q + 1, c = row + q, d = row + q + 1; if (sg > 0) idx.push(a, c, b, b, c, d); else idx.push(a, b, c, b, d, c); }
        prevRow = row; ST.rows++;
      }
    }
    ST.verts = nV; if (typeof window !== 'undefined') window.__t2Strip = ST;
    var geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.setIndex(idx); geo.computeVertexNormals();
    var nA = geo.attributes.normal; for (var v = 0; v < nA.count; v++) if (nA.getY(v) < 0) nA.setXYZ(v, -nA.getX(v), -nA.getY(v), -nA.getZ(v));
    var mat = new THREE.MeshLambertMaterial({ vertexColors: true });       /* front side only: r128 Lambert lights a back face from below (ground colour) */ mat.userData.g2 = GROUND2[LK(track)] || GROUND2.forest; grain(mat, 'ground');
    mat.polygonOffset = true; mat.polygonOffsetFactor = -1; mat.polygonOffsetUnits = -2;
    var m = new THREE.Mesh(geo, mat); m.receiveShadow = true; m.name = 't2Strip'; return m;
  }
  /* ===== end TERRAIN2 STAFF PILOT ===== */
