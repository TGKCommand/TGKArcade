#!/usr/bin/env python3
"""GARAGE SIDE MIRRORS + LIVERY ON THE DRIVER'S MIRRORS (2027-01-01, Jon: items 6 and 7). Put once into index.html and rally.html. Drawing only: same places, same sizes, same number of pieces."""
import os, sys
R = os.path.abspath(os.path.join(os.path.dirname(__file__), '../..'))
for f in ('index.html', 'rally.html'):
    s = open(R + '/' + f, encoding='utf8').read()
    def rep(a, b):
        global s
        if s.count(a) != 1: sys.exit('STOP %s: %d x %s' % (f, s.count(a), a[:120]))
        s = s.replace(a, b)
    def block(a, b, new):
        global s
        if s.count(a) != 1: sys.exit('STOP %s: %d x %s' % (f, s.count(a), a[:120]))
        i = s.index(a); j = s.index(b, i); s = s[:i] + new + s[j:]
    # 1. the housing: a molded shell with a rolled lip and glass set into it (was half a ball of 14 x 7 faces with a flat disc on the back)
    block("        var pod = function (w, h, d, x, y) {", "        if (RSW && RSW.mir)", """        /* a molded housing (2027-01-01): e = how square the outline is, tp = how much lower the outer end is, nz = where the nose sits (in, down). One smooth shell, a rolled black lip, glass set into it */
        var pod = function (w, h, d, x, y, e, tp, nz) { e = e || 2.6; tp = tp === undefined ? 0.16 : tp; nz = nz || [-0.10, -0.06]; var N = 32, z0 = -d * 0.4, j, i, sq = function (v) { return (v < 0 ? -1 : 1) * Math.pow(Math.abs(v), 2 / e); }, O = []; for (j = 0; j < N; j++) { var t = j / N * 6.28318, cx = sq(Math.cos(t)); O.push([cx * w / 2, sq(Math.sin(t)) * h / 2 * (1 - tp * cx)]); }
          var tube = function (L, m, pole) { var P = [], I = []; L.forEach(function (q, k) { for (j = 0; j < N; j++) { P.push(x + O[j][0] * q[0] + (q[2] || 0) * w / 2, y + O[j][1] * q[0] + (q[3] || 0) * h / 2, z0 + q[1]); if (k) { var A = (k - 1) * N + j, B = (k - 1) * N + (j + 1) % N; I.push(A, B, A + N, B, B + N, A + N); } } }); if (pole) { var n9 = P.length / 3, b = n9 - N; P.push(x + pole[1] * w / 2, y + pole[2] * h / 2, z0 + pole[0]); for (j = 0; j < N; j++) I.push(b + j, b + (j + 1) % N, n9); } var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(P.length / 3 * 2), 2)); g.setIndex(I); g.computeVertexNormals(); return put(g, m, 0, 0, 0); };
          var S = [[0.985, 0.0030], [1.0, 0.0065]]; [0.14, 0.30, 0.46, 0.61, 0.74, 0.85, 0.93, 0.98].forEach(function (u) { S.push([Math.pow(1 - Math.pow(u, 2.25), 1 / 2.25), 0.0065 + u * (d - 0.0065), nz[0] * u * u, nz[1] * u * u]); }); tube(S, mCol, [d, nz[0], nz[1]]);
          tube([[0.900, 0.0035], [0.905, -0.0008], [0.925, -0.0034], [0.955, -0.0040], [0.980, -0.0022], [0.992, 0.0010], [0.988, 0.0050]], mLip);
          var GP = [x, y, z0 - 0.0002], GC = [1, 1, 1], GI = [], bv = [1]; [[0.50, 1, 1, 0], [0.84, 1, 1, 0], [0.868, 0.80, 0.93, 0], [0.905, 0.55, 0.90, 0.0012]].forEach(function (q, k) { for (j = 0; j < N; j++) { GP.push(x + O[j][0] * q[0], y + O[j][1] * q[0], z0 - 0.0002 + q[3]); GC.push(q[1], q[1], q[1]); bv.push(q[2]); var j1 = (j + 1) % N, A = 1 + (k - 1) * N; if (!k) GI.push(0, 1 + j1, 1 + j); else GI.push(A + j, A + j1, A + j + N, A + j1, A + j1 + N, A + j + N); } }); var gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(GP, 3)); gg.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(GP.length / 3 * 2), 2)); gg.setAttribute('color', new THREE.Float32BufferAttribute(GC, 3)); gg.setIndex(GI); gg.computeVertexNormals(); gg.userData.bv = bv; gg.userData.nq = [0, 1, 1 + N / 4]; put(gg, mGl, 0, 0, 0); };
        /* a molded arm from A to C: flat and rounded in section, bent, wider where it meets the door and the shell */
        var armG = function (A, C, w, dp) { var P = [], I = [], S = 9, E = 12, k, e9, M = [A.x + (C.x - A.x) * 0.45, A.y + (C.y - A.y) * 0.80, A.z + (C.z - A.z) * 0.5]; for (k = 0; k <= S; k++) { var q = k / S, a0 = (1 - q) * (1 - q), a1 = 2 * q * (1 - q), a2 = q * q, tx = 2 * (1 - q) * (M[0] - A.x) + 2 * q * (C.x - M[0]), ty = 2 * (1 - q) * (M[1] - A.y) + 2 * q * (C.y - M[1]), l = Math.hypot(tx, ty) || 1, fl = 1 + 0.45 * Math.pow(Math.abs(2 * q - 1), 3); for (e9 = 0; e9 < E; e9++) { var th = e9 / E * 6.28318, sn = Math.sin(th) * w * 0.5 * fl, cs = Math.cos(th) * w * 0.5 * dp * fl; P.push(A.x * a0 + M[0] * a1 + C.x * a2 - ty / l * sn, A.y * a0 + M[1] * a1 + C.y * a2 + tx / l * sn, A.z * a0 + M[2] * a1 + C.z * a2 + cs); if (k) { var u0 = (k - 1) * E + e9, u1 = (k - 1) * E + (e9 + 1) % E; I.push(u0, u0 + E, u1, u1, u0 + E, u1 + E); } } } var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(P.length / 3 * 2), 2)); g.setIndex(I); g.computeVertexNormals(); return put(g, mArm, 0, 0, 0); };
""")
    rep("metalness: 0.95, side: THREE.DoubleSide });\n      var mh = Math.max(0.075", "metalness: 0.95, side: THREE.DoubleSide }), mLip = new THREE.MeshStandardMaterial({ color: 0x0d0e10, roughness: 0.42, metalness: 0, side: THREE.DoubleSide }), mArm = new THREE.MeshStandardMaterial({ color: 0x141517, roughness: 0.48, metalness: 0, side: THREE.DoubleSide }); if (a.mirrors === 'stock') mCol.color.multiplyScalar(0.80);       /* (the body's own points darken its paint by about this much: at the full color the housing stood out lighter than the door) */\n      var mh = Math.max(0.075")
    # 2. the arms and the outline of each style
    block("leg = function (x, y, z, w, d) {", ", foot = function ()", "leg = function (x, y, z, w, d) { armG(sB, new THREE.Vector3(x, y, z), w, d); }")
    rep("pod(0.225 * mk0, 0.088 * mk0, 0.135, 0, 0); }", "pod(0.225 * mk0, 0.088 * mk0, 0.135, 0, 0, 2.3, 0.30, [-0.16, -0.10]); }")
    rep("pod(0.195 * mk0, 0.108 * mk0, 0.118, 0, 0); }", "pod(0.195 * mk0, 0.108 * mk0, 0.118, 0, 0, 3.0, 0.12); }")
    rep("pod(0.150 * mk0, 0.100 * mk0, 0.105, 0, 0.004); }", "pod(0.150 * mk0, 0.100 * mk0, 0.105, 0, 0.004, 2.4, 0.06, [0, 0]); }")
    rep("pod(0.185 * mk0, 0.070 * mk0, 0.105, 0, 0); }", "pod(0.185 * mk0, 0.070 * mk0, 0.105, 0, 0, 3.6, 0.22, [-0.12, 0.10]); }")
    rep("pod(0.222 * mk0, 0.126 * mk0, 0.150, 0, 0); }", "pod(0.222 * mk0, 0.126 * mk0, 0.150, 0, 0, 2.9, 0.20); }")
    # 3. a livery runs on over the car's own mirrors when they are drawn for the driver, by the same sheet and the same place as on the body
    rep("hP.userData.pick = pick; hP.userData.hc = hg; mirTint(hP);", "hP.userData.pick = pick; hP.userData.hc = hg; mirTint(hP); { var wS = host.material; if (wS && wS.defines && wS.defines.TGK_WRAP && wS.userData.wrapU) { TGKGarage.wrapMat(hP.material); hP.material.userData.wrapU = wS.userData.wrapU; hP.material.defines = Object.assign({}, hP.material.defines, { TGK_WRAP: 1 }); } }")
    rep("(carObj.garage.acc.mirrors || '') : '') + '|' + (carObj.mirrorCut", "(carObj.garage.acc.mirrors || '') + (carObj.garage.acc.livery || '') : '') + '|' + (carObj.mirrorCut")
    # 4. night: the shine on the dash was worked out for daylight, so its front edge stood out silver in the dark. Day, dusk and rain are as before
    rep("U.cbSky.value = Math.min(1, lu);", "U.cbSky.value = Math.min(1, lu) * (TGKCabLook.night ? 0.35 : 1);")
    rep("    if (world.mood === 'night' && BEAM_SHADER", "    if (window.TGKCabLook) TGKCabLook.night = world.mood === 'night';\n    if (world.mood === 'night' && BEAM_SHADER")
    K = ' * min(1.0, cbSky * 1.6)'
    rep("bcS(f9 * 0.45 * cbQ); }", "bcS(f9 * 0.45 * cbQ" + K + "); }"); rep("* (0.25 + f9) * cbQ); }", "* (0.25 + f9) * cbQ" + K + "); }"); rep("mix(0.25, 1.0, o9)) * cbY); }", "mix(0.25, 1.0, o9)) * cbY" + K + "); }"); rep("mix(vec3(1.0), @C@, 0.75)); }", "mix(vec3(1.0), @C@, 0.75)" + K + "); }")
    # 5. a phone held sideways: the speed box covers the top right corner, so the mirror moves in beside it
    rep("(mD - 0.030) * 0.85 - 0.074)); mY", "(mD - 0.030) * 0.85 - 0.074, window.innerHeight <= 500 && as9 > 1.3 ? 0.100 * as9 : 9)); mY")
    rep("mirrorSpot: ", "wrapMat: wrapMat, mirrorSpot: ")
    open(R + '/' + f, 'w', encoding='utf8').write(s); print('ok', f)
