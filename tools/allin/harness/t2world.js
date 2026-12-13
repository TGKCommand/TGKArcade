  /* ===== TERRAIN2 STAFF PILOT: the corridor drawn exactly on the ground the car drives on (staff preview only) =====
     Strips along both edges whose every vertex is C.groundAt(), so the shoulder, ditch, bank and embankment you see are the physics
     ground at every vertex. (v3) Built in chunks of 48 road samples (about 144 m), both sides in one mesh, so sections off screen
     are culled; each chunk has a near and a far version (THREE.LOD), and Low graphics gets lighter versions of both.
     Colours: grass as the normal terrain, a narrow worn edge and a grass-invaded gravel shoulder (no broad tan band), a damp mossy
     ditch, soil only where a cut face is steep, rock only on the tallest cut faces; everything fades into the normal terrain's own
     colours at the outer edge and wherever the profile is off. */
  function t2Strip(THREE, track, pal, low) {
    var N = track.N, half = track.width / 2, P2 = track.t2, T = track.terrain, tmp = {}, ss = C.smoothstep;
    var U_FULL = [0.02, 0.35, 0.7, 1.0, 1.3, 1.6, 1.9, 2.2, 2.5, 2.8, 3.1, 3.4, 3.8, 4.2, 4.7, 5.2, 5.8, 6.5, 7.3, 8.2, 9.2, 10.4, 11.8, 13.4, 15.2, 17.2, 19.4, 21.8, 24.2, 26.4];
    var U_MID = [0.02, 0.5, 1.0, 1.5, 2.0, 2.5, 3.1, 3.8, 4.7, 5.8, 7.3, 9.2, 11.8, 15.2, 19.4, 21.8, 24.2, 26.4];
    var U_FAR = [0.02, 1.0, 2.2, 3.4, 5.2, 8.2, 13.4, 19.4, 22.4, 26.4];
    var LOD_NEAR = low ? { U: U_MID, step: 1 } : { U: U_FULL, step: 1 }, LOD_FAR = low ? { U: U_FAR, step: 2 } : { U: U_MID, step: 2 }, SWITCH = low ? 70 : 110, CH = 48;
    var LC = LOOK2_COL[LK(track)] || LOOK2_COL.forest, cA = new THREE.Color(LC.a), cB = new THREE.Color(LC.b), cL = new THREE.Color(LC.litter || LC.b), cR = new THREE.Color(LC.rock || pal.rock), dirt = new THREE.Color(pal.dirt);
    var gravel = new THREE.Color(0x6a6862), gravel2 = new THREE.Color(0x56544f), crumb = new THREE.Color(0x4c4b48), moss = new THREE.Color(0x2c3b24), wet = new THREE.Color(0x3b3224), soil = new THREE.Color(0x56422f), soil2 = new THREE.Color(0x6a5641), rockF = new THREE.Color(0x6f716d);
    var tc = new THREE.Color(), t2c = new THREE.Color(), gc = new THREE.Color(), H0 = T.H, nx = T.nx, nz = T.nz;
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
    function colour(sd, k, uq, rel, sl, x2, z2, en, usK, ueK, fill) {
      var sK = track.S[k], n1 = fbm(x2 * 0.21, z2 * 0.21), n2 = fbm(x2 * 0.6 + 3, z2 * 0.6 - 7);
      tc.copy(cA).lerp(cB, ss(0.3, 0.7, fbm(x2 * 0.012, z2 * 0.012))); tc.lerp(cL, ss(0.6, 0.8, fbm(x2 * 0.05 + 11, z2 * 0.05 - 4)) * 0.5);
      // cut faces: grass holds most of the slope; bare soil in streaks and patches on the steep part only; rock only on the tallest faces
      if (sl > 0.2) { var streak = fbm(sK * 0.16 + sd * 31, uq * 0.22 + rel * 0.5), patch = fbm(sK * 0.045 + sd * 7, uq * 0.12);
        var bare = ss(0.34, 0.6, sl) * ss(0.55, 0.72, 0.55 * streak + 0.45 * patch + 0.08 * ss(0.45, 0.62, sl)) * (rel > 0 ? 0.9 : 0.35);
        t2c.copy(soil).lerp(soil2, ss(0.4, 0.7, n2));
        var rk = rel > 1.4 ? ss(0.48, 0.6, sl) * ss(0.58, 0.72, fbm(sK * 0.07 + 5, rel * 0.35 + sd * 3)) : 0; if (rk > 0) { gc.copy(rockF).multiplyScalar(0.82 + 0.3 * fbm(sK * 0.3, rel * 1.4)); t2c.lerp(gc, rk); bare = Math.max(bare, rk * 0.9); }
        tc.lerp(t2c, bare); }
      // the ditch invert: damp and mossy, darker where water sits, a little wet soil
      var inv = rel < -0.15 && uq > usK && uq < usK + 3.6 && !fill ? ss(-0.15, -0.4, rel) : 0; if (inv > 0) { t2c.copy(moss).lerp(wet, ss(0.5, 0.72, n2) * 0.7); tc.lerp(t2c, inv * 0.7); }
      // the shoulder: a narrow worn edge of crumbs and grit against the tarmac, then compacted gravel that grass has grown into (more grass further out)
      var shW = fill ? usK + 1.4 : usK, grassIn = ss(0.15, shW + 0.2, uq), gp = fbm(sK * 0.32 + sd * 13, uq * 0.9 + 2);
      if (uq < shW + 0.3) { t2c.copy(gravel).lerp(gravel2, ss(0.35, 0.7, n2) * 0.7); t2c.lerp(dirt, 0.15 * n1);
        var gw = (1 - grassIn) * 0.85 + grassIn * ss(0.6, 0.78, gp) * 0.55; if (uq < 0.45) { t2c.lerp(crumb, (1 - ss(0.1, 0.45, uq)) * 0.6); gw = Math.max(gw, 1 - ss(0.2, 0.5, uq)); }
        tc.lerp(t2c, gw * (1 - ss(shW - 0.1, shW + 0.3, uq))); }
      tc.multiplyScalar(0.96 + 0.08 * n1);
      // fade into the normal terrain's colour at the outer edge and wherever the profile is off
      var wg = Math.max(ss(ueK - 7, ueK, uq), 1 - ss(0.05, 0.6, en)); if (uq < 0.5 && en > 0.05) wg *= 0.4;
      if (wg > 0.001) { gridCol(x2, z2, gc); tc.lerp(gc, wg); }
      return tc;
    }
    function buildChunk(k0, k1, L) {
      var pos = [], col = [], idx = [], nV = 0, U = L.U, nU = U.length;
      for (var sd = 0; sd < 2; sd++) {
        var sg = sd === 0 ? 1 : -1, A = P2.side[sd], prevRow = -1, k, q;
        for (k = k0; k <= k1; k++) {
          if (((k - k0) % L.step) !== 0 && k !== k1) continue;
          var on = false; for (q = Math.max(0, k - 3 * L.step); q <= Math.min(N - 1, k + 3 * L.step); q++) if (A.en[q] > 0.003) on = true;
          if (!on) { prevRow = -1; continue; }
          var ueK = Math.min(A.ue[k], U[nU - 1]), row = nV, hs = [], us2 = [], XZ = [], nxr = track.TZ[k], nzr = -track.TX[k];
          for (q = 0; q < nU; q++) { var u = Math.min(U[q], ueK + 0.3), lat = sg * (half + u), x = track.X[k] + nxr * lat, z = track.Z[k] + nzr * lat, y = C.groundAt(track, x, z, k, tmp).gy;
            pos.push(x, y, z); hs.push(y); us2.push(u); XZ.push([x, z]); nV++; }
          for (q = 0; q < nU; q++) { var sl = q > 0 && q < nU - 1 ? Math.abs(hs[q + 1] - hs[q - 1]) / Math.max(0.05, us2[q + 1] - us2[q - 1]) : 0, rel = hs[q] - track.Y[k];
            var c = colour(sd, k, us2[q], rel, sl, XZ[q][0], XZ[q][1], A.en[k], A.us[k], ueK, A.c[k] < -0.3); col.push(c.r, c.g, c.b); }
          if (prevRow >= 0) for (q = 0; q < nU - 1; q++) { var a = prevRow + q, b = prevRow + q + 1, cc = row + q, d = row + q + 1; if (sg > 0) idx.push(a, cc, b, b, cc, d); else idx.push(a, b, cc, b, d, cc); }
          prevRow = row;
        }
      }
      if (!idx.length) return null;
      var geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.setIndex(idx); geo.computeVertexNormals();
      var nA = geo.attributes.normal; for (var v = 0; v < nA.count; v++) if (nA.getY(v) < 0) nA.setXYZ(v, -nA.getX(v), -nA.getY(v), -nA.getZ(v));
      geo.computeBoundingSphere(); return geo;
    }
    var mat = new THREE.MeshLambertMaterial({ vertexColors: true }); mat.userData.g2 = GROUND2[LK(track)] || GROUND2.forest; grain(mat, 'ground');
    mat.polygonOffset = true; mat.polygonOffsetFactor = -1; mat.polygonOffsetUnits = -2;
    var group = new THREE.Group(); group.name = 't2Strip'; var ST = { chunks: 0, nearTris: 0, farTris: 0, low: !!low };
    for (var c0 = 0; c0 < N - 1; c0 += CH) {
      var c1 = Math.min(N - 1, c0 + CH), gN = buildChunk(c0, c1, LOD_NEAR), gF = buildChunk(c0, c1, LOD_FAR); if (!gN) continue;
      var cS = gN.boundingSphere.center.clone(), rS = gN.boundingSphere.radius; gN.translate(-cS.x, -cS.y, -cS.z); if (gF) gF.translate(-cS.x, -cS.y, -cS.z);       // each chunk sits at its own centre, so the LOD measures its real distance from the camera
      var lod = new THREE.LOD(), mN = new THREE.Mesh(gN, mat), mF = new THREE.Mesh(gF || gN, mat); mN.receiveShadow = true; mF.receiveShadow = true; mN.name = 't2StripNear'; mF.name = 't2StripFar';
      lod.addLevel(mN, 0); lod.addLevel(mF, SWITCH + rS); lod.autoUpdate = true; lod.name = 't2StripChunk';
      lod.position.copy(cS); group.add(lod); ST.chunks++; ST.nearTris += gN.index.count / 3; ST.farTris += (gF || gN).index.count / 3;
    }
    if (typeof window !== 'undefined') window.__t2Strip = ST;
    return group;
  }
  /* ===== end TERRAIN2 STAFF PILOT ===== */
