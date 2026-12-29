"""Cliff ends (drawing only): where the ground beside the road jumps from a deep drop to road level within a few metres, the drawn land
used to stop in a sheer flat slab. It is now drawn as a steep rock slope. The ground the car drives on is not touched. Run from the repo root; safe to run twice."""
def snow(p):
    """a second, much deeper layer of flakes, and no regular pattern (every game; the Rally build calls this too)"""
    if 'float fr = step(0.40' in p: return p
    def one(a, b):
        nonlocal p
        assert p.count(a) == 1, (p.count(a), a[:80]); p = p.replace(a, b)
    one("p[i * 3 + 2] = (0.5 + i * 0.5497004779) % 1; }", "p[i * 3 + 2] = (0.5 + i * 0.5497004779) % 1; for (var jq = 0; jq < 3; jq++) { var hq = Math.sin(i * 12.9898 + jq * 78.233) * 43758.5453; p[i * 3 + jq] = (p[i * 3 + jq] + (hq - Math.floor(hq)) * 0.07) % 1; } }")
    one("vec3 B = vec3(34.0, 16.0, 34.0);", "float fr = step(0.40, fract(position.x * 57.3 + position.y * 31.7)); vec3 B = mix(vec3(34.0, 16.0, 34.0), vec3(96.0, 28.0, 96.0), fr);")
    one("smoothstep(17.0, 9.0, length(w.xz)) * mix(smoothstep(0.7, 2.6, d), smoothstep(1.0, 6.0, d), uSh);", "mix(smoothstep(17.0, 9.0, length(w.xz)), smoothstep(48.0, 26.0, length(w.xz)) * smoothstep(5.0, 12.0, d), fr) * mix(smoothstep(0.7, 2.6, d), smoothstep(1.0, 6.0, d), uSh);")
    one('function fallMesh3(THREE, low) { var n = low ? 2200 : 8000,', 'function fallMesh3(THREE, low) { var n = low ? 3800 : 16000,')
    one('(0.6 + 0.8 * position.y) / max(0.5, a.w))', '(0.6 + 0.8 * position.y) * (1.0 + 1.1 * fr) / max(0.5, a.w))')
    one('float r = max(1.1, uRes.y', 'float r = max(1.1 + 0.5 * fr, uRes.y')
    return p
if __name__ == '__main__':
    P = 'index.html'; p = open(P, encoding='utf-8').read(); q = snow(p); p = q
    def one(a, b):
        global p
        assert p.count(a) == 1, (p.count(a), a[:80]); p = p.replace(a, b)
    FN = r'''  /* (CLIFF ENDS, drawing only) how much higher than the driving ground the land beside the road is drawn, so a cliff that ends within a few metres becomes a steep rock slope and not a flat slab.
     Nothing within 2 m of the road edge changes, and nothing at all away from such a place. */
  var CLU = [0, 3, 6, 9, 13, 18, 22, 26.4];
  function cliffLift(track) {
    if (track._clL) return track._clL; var N = track.N, half = track.width / 2, nb = CLU.length, tm = {}, out = [null, null], R = 34, SL = 1.7, any = false; track._clL = out; if (window.__noCliffLift || LK(track) !== 'alps') return out;
    for (var sd = 0; sd < 2; sd++) { var sg = sd === 0 ? 1 : -1, Y = new Float32Array(N * nb), hot = [], k, b, j;
      for (k = 0; k < N; k++) for (b = 0; b < nb; b++) { var la = sg * (half + CLU[b]), g = C.groundAt(track, track.X[k] + track.TZ[k] * la, track.Z[k] - track.TX[k] * la, k, tm).gy; Y[k * nb + b] = isFinite(g) ? g : track.Y[k]; }
      for (k = 1; k < N; k++) for (b = 1; b < nb; b++) if (Math.abs(Y[k * nb + b] - Y[(k - 1) * nb + b]) > 3.5) { hot.push(k); break; }
      if (!hot.length) continue; var on = new Uint8Array(N), L = new Float32Array(N * nb); hot.forEach(function (h) { for (var q = Math.max(0, h - R); q <= Math.min(N - 1, h + R); q++) on[q] = 1; });
      for (k = 0; k < N; k++) if (on[k]) for (b = 1; b < nb; b++) { var y0 = Y[k * nb + b], best = y0; for (j = Math.max(0, k - R); j <= Math.min(N - 1, k + R); j++) { var v = Y[j * nb + b] - Math.abs(track.S[j] - track.S[k]) * SL; if (v > best) best = v; }
        if (best - y0 < 0.6) continue; la = sg * (half + CLU[b]); var x = track.X[k] + track.TZ[k] * la, z = track.Z[k] - track.TX[k] * la, n = C.nearest(track, x, z); if (Math.abs(n - k) > 60 && Math.hypot(x - track.X[n], z - track.Z[n]) < half + 16) continue;
        L[k * nb + b] = (best - y0) * (0.84 + 0.22 * vnoise(x * 0.21, z * 0.21)) * C.smoothstep(2, 9, CLU[b]); any = true; }
      out[sd] = L; }
    out.any = any; return out;
  }
  function cliffUp(track, k, sg, u) { var L = cliffLift(track)[sg > 0 ? 0 : 1], nb = CLU.length, b; if (!L || u <= 2) return 0; u = Math.min(u, 26.4); for (b = 0; b < nb - 2 && CLU[b + 1] < u; b++); var f = (u - CLU[b]) / (CLU[b + 1] - CLU[b]); return L[k * nb + b] * (1 - f) + L[k * nb + b + 1] * f; }
  function cliffFill(track, Hm) {      /* past the strip the same slope carries on down to the valley */
    var A = cliffLift(track); if (window.__noCliffLift || LK(track) !== 'alps') return; var T = track.terrain, half = track.width / 2, N = track.N, tm = {}, R = 40, c = T.cell, sd, k, done = {};
    for (sd = 0; sd < 2; sd++) { var L = A[sd], sg = sd === 0 ? 1 : -1, nb = CLU.length; if (!L) continue;
      for (k = 0; k < N; k++) { var near = 0; for (var q = Math.max(0, k - 6); q <= Math.min(N - 1, k + 6); q++) if (L[q * nb + nb - 1] > 0) { near = 1; break; }
        var la = sg * (half + 26.4), x = track.X[k] + track.TZ[k] * la, z = track.Z[k] - track.TX[k] * la, ye = C.groundAt(track, x, z, k, tm).gy + L[k * nb + nb - 1]; if (!near && !(ye - Hm[Math.max(0, Math.min(T.nz - 1, Math.round((z - track.TX[k] * sg * 9 - T.z0) / c))) * T.nx + Math.max(0, Math.min(T.nx - 1, Math.round((x + track.TZ[k] * sg * 9 - T.x0) / c)))] > 9)) continue; var i0 = Math.max(0, Math.floor((x - R - T.x0) / c)), i1 = Math.min(T.nx - 1, Math.ceil((x + R - T.x0) / c)), j0 = Math.max(0, Math.floor((z - R - T.z0) / c)), j1 = Math.min(T.nz - 1, Math.ceil((z + R - T.z0) / c));
        for (var j = j0; j <= j1; j++) for (var i = i0; i <= i1; i++) { var a = j * T.nx + i, vx = T.x0 + i * c, vz = T.z0 + j * c, d = Math.hypot(vx - x, vz - z), y = ye - d * (1.25 + 0.5 * vnoise(vx * 0.09, vz * 0.09)); if (y < Hm[a] + 0.4) continue;
          if (done[a] === undefined) { var n = C.nearest(track, vx, vz); done[a] = Math.hypot(vx - track.X[n], vz - track.Z[n]) > half + 24 ? 1 : 0; } if (done[a]) Hm[a] = y; } } }
      /* any other wall in the height grid (a shelf that ends over the valley) gets the same slope at its foot: each point may lie no lower than its neighbours allow */
      var st = [], in9 = new Uint8Array(T.nx * T.nz), NB = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.414], [1, -1, 1.414], [-1, 1, 1.414], [-1, -1, 1.414]], a9, h9, t0 = 0; for (a9 = 0; a9 < Hm.length; a9++) st.push(a9);
      while (t0 < st.length && t0 < 900000) { a9 = st[t0++]; in9[a9] = 0; var ci = a9 % T.nx, cj = (a9 - ci) / T.nx; for (var e9 = 0; e9 < 8; e9++) { var ni = ci + NB[e9][0], nj = cj + NB[e9][1]; if (ni < 0 || nj < 0 || ni >= T.nx || nj >= T.nz) continue; var na = nj * T.nx + ni, nxw = T.x0 + ni * c, nzw = T.z0 + nj * c; h9 = Hm[a9] - c * NB[e9][2] * (1.35 + 0.6 * vnoise(nxw * 0.05, nzw * 0.05)); if (h9 <= Hm[na] + 0.5) continue;
        if (done[na] === undefined) { var n9 = C.nearest(track, nxw, nzw); done[na] = Math.hypot(nxw - track.X[n9], nzw - track.Z[n9]) > half + 24 ? 1 : 0; } if (!done[na]) continue; Hm[na] = h9; if (!in9[na]) { in9[na] = 1; st.push(na); } } }
  }
'''
    if 'function cliffLift(' not in p:
        one('  function clampGround(track, exact) {\n', FN + '  function clampGround(track, exact) {\n')
        one('    if (exact) { var nxe = T.nx, nze = T.nz;\n', '    if (exact) { var nxe = T.nx, nze = T.nz; if (track.t2) cliffFill(track, Hm);\n')
        one('t2g = C.groundAt(track, t2x, t2z, k, tmp).gy - 0.06;', 't2g = C.groundAt(track, t2x, t2z, k, tmp).gy - 0.06 + cliffUp(track, k, t2s, t2u);')
        one('var gA = C.groundAt(track, x, z, k, _dhT).gy; return', 'var gA = C.groundAt(track, x, z, k, _dhT).gy; if (cliffLift(track).any) gA += cliffUp(track, k, (x - track.X[k]) * track.TZ[k] - (z - track.Z[k]) * track.TX[k] > 0 ? 1 : -1, d - track.width / 2); return')
        one('y = C.groundAt(track, x, z, k, tmp).gy, kbU = kerbBank(', 'y = C.groundAt(track, x, z, k, tmp).gy + cliffUp(track, k, sg, u), kbU = kerbBank(')
        # drift banks were bare flat patches on a snow day: the snowy ground under them is what should show
        one("function (sh) { sh.uniforms.stones = { value: stoneTexture(THREE) }; sh.uniforms.detail = { value: detailTexture(THREE) }; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\\nvarying vec3 vWp;')", "function (sh) { sh.uniforms.stones = { value: stoneTexture(THREE) }; sh.uniforms.detail = { value: detailTexture(THREE) }; sh.uniforms.uBkG = WXU ? WXU.g : { value: new THREE.Vector4() }; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\\nvarying vec3 vWp;')")
        one("'varying vec3 vWp; uniform sampler2D stones; uniform sampler2D detail;\\n' + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\\n { vec2 u = vec2(vWp.x * 0.8", "'varying vec3 vWp; uniform sampler2D stones; uniform sampler2D detail; uniform ' + (WXU && WXU.g.value.isVector3 ? 'vec3' : 'vec4') + ' uBkG;\\n' + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\\n if (uBkG.y > 0.45) discard;\\n { vec2 u = vec2(vWp.x * 0.8")
    open(P, 'w', encoding='utf-8').write(p); print('ok')
