"""Realistic roadside billboards, one construction per biome, standing on the drawn ground (looks only). Run from the repo root; safe to run twice, and again after a change to board.js."""
import os
H = os.path.dirname(os.path.abspath(__file__)); B = open(os.path.join(H, 'board.js'), encoding='utf-8').read()
S0, S1 = '  /* ===== ROADSIDE BILLBOARDS THAT BELONG WHERE THEY STAND', '  function bbAttach() {\n'
LOOP = """      var bbW = track.rally ? 8.4 : 11, bbH = bbW * 4.5 / 12, stl = BBK[track.rw && track.rw.kind || (window.__bioX ? window.__bioX.LK(track) : track.look || track.biome)] || 'steel', taken = [];
      for (var s = 0; s < n; s++) {
        var it = items[s % items.length], k0 = Math.max(12, Math.min(N - 12, Math.floor(N * (0.12 + 0.8 * (n === 1 ? 0.35 : s / (n - 1)))))), P9 = bbSpot(k0, s % 2 ? -1 : 1, bbW, taken); if (!P9 || P9.c > 24) continue; taken.push(P9.k);
        var k = P9.k, tex = cache[it.id]; if (!tex) { tex = cache[it.id] = new THREE.TextureLoader().load(it.image); if (THREE.sRGBEncoding) tex.encoding = THREE.sRGBEncoding; tex.anisotropy = 8; }
        (function (P9, k, tex, s) { var gy = bbGround(P9.x, P9.z, k, {}), grp = new THREE.Group(), v9 = new THREE.Vector3(), aim = Math.max(3, k - 14); grp.position.set(-P9.x, gy, P9.z); grp.lookAt(-(P9.x + (P9.x - track.X[k]) * 0.0 - track.TX[k] * 40 + (track.X[k] - P9.x) * 0.9), gy, P9.z - track.TZ[k] * 40 + (track.Z[k] - P9.z) * 0.9); grp.updateMatrixWorld(true);
          var foot = function (x, z) { v9.set(x, 0, z).applyMatrix4(grp.matrixWorld); return bbGround(-v9.x, v9.z, undefined, {}) - gy; }, hi = Math.max(track.Y[k] - gy, foot(-bbW * 0.42, 0), foot(bbW * 0.42, 0), foot(0, 0));
          bbBuild(grp, stl, tex, bbW, bbH, hi + (stl === 'truss' ? 3.4 : 2.1), foot, s * 3 + 1); grp.userData.k = k; g.add(grp); })(P9, k, tex, s); used[it.id] = it;
      }
      g.traverse(function (m) { if (m.isMesh) m.frustumCulled = false; }); setTimeout(function () { g.traverse(function (m) { if (m.isMesh) m.frustumCulled = true; }); }, 1500);       /* (drawn once while loading, so nothing is built when the first one comes into view) */
"""
for f in ('index.html', 'rally.html'):
    s = open(f, encoding='utf-8', newline='').read(); t = s
    if S0 in s: i = s.index(S0); s = s[:i] + s[s.index(S1, i):]
    else:
        i = s.index("      var post = new THREE.MeshBasicMaterial({ color: 0x2a2d33 })"); j = s.index("      scene.add(g); bbGroup = g;\n", i); s = s[:i] + LOOP + s[j:]
        a = "    bbLoad().then(function (d) {\n"; assert s.count(a) == 1
        s = s.replace(a, "    bbLoad().then(function (d) { return new Promise(function (ok) { var t0 = Date.now(); (function w() { if (GND.ready && GND.w === myWorld || Date.now() - t0 > 9000 || world !== myWorld) ok(d); else setTimeout(w, 150); })(); }); }).then(function (d) {       /* (the drawn ground is known a moment after the course: the legs are cut to it) */\n")
        a = "if (o.material) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); }"; k = s.index('  function bbClear()'); assert a in s[k:k + 700]
        s = s[:k] + s[k:].replace(a, "if (o.material && !o.material.userData.keep && o.material !== bbMats.snow) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); }", 1)
    if 1:
        k = s.index("      var bbW = track.rally") if "      var bbW = track.rally" in s else -1; assert k > 0; s = s[:k] + LOOP + s[s.index("      scene.add(g); bbGroup = g;\n", k):]
    assert s.count(S1) == 1; s = s.replace(S1, B.rstrip('\n') + '\n' + S1)
    if s != t: open(f, 'w', encoding='utf-8', newline='').write(s)
    print(f, 'changed' if s != t else 'same')
