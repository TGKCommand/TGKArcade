"""The far land (w2land): rock, ledges and light worked out for every pixel, not for every corner of its 12 to 20 m mesh (Jon, 29 Dec 2026: white triangles on the far walls, "on every biome"). Drawing code only. usage: far_walls.py index.html rally.html"""
import sys
P = []
def r(a, b): P.append((a, b))
# canyon: how far up its step a place is (whole numbers: a bench, .62 to .90: the riser). It changes smoothly, so the edges of benches are lines and not triangles
r("  var W2SHAPE = {\n", "  function w2Tier(W, x, z, e) { if (e <= 0) return 0; var ss = C.smoothstep, K = W.K, r = W.ridge(x, z, 0), m = W.mass(x, z), v = vnoise((x + W.ox) / 290, (z + W.oz) / 290) * 0.8 + 0.2 * vnoise((x - W.oz) / 90, (z + W.ox) / 90), t = ss(60, K.len, e) * 0.60 + (m * 0.55 + (v - 0.5) * 0.65) * ss(20, 200, e) - 0.24 * ss(0.46, 0.12, r) * ss(40, 200, e); return t >= 0 ? Math.min(1, t) * 5 : -Math.min(1, -t * 1.5) * 4; }\n  var W2SHAPE = {\n")
r("if (K9.shape === 'desert') ag[(k * n + v) * 3 + 2] = W.wash(pos[o2], pos[o2 + 2]);", "if (K9.shape === 'desert') ag[(k * n + v) * 3 + 2] = W.wash(pos[o2], pos[o2 + 2]); if (K9.shape === 'canyon') { ag[(k * n + v) * 3 + 2] = w2Tier(W, pos[o2], pos[o2 + 2], W.dist(pos[o2], pos[o2 + 2]) - 156); ag[(k * n + v) * 3] = 1 - C.smoothstep(156, 186, W.D[ga] + DS[k]); }")
r("if (K9.shape === 'desert' && D[i] > 156) ga2[i * 3 + 2] =", "if (K9.shape === 'canyon' && D[i] > 156) { ga2[i * 3 + 2] = w2Tier(W, T.x0 + (i % nx) * c, T.z0 + Math.floor(i / nx) * c, D[i] - 156); ga2[i * 3] = 1 - C.smoothstep(156, 186, D[i]); } if (K9.shape === 'desert' && D[i] > 156) ga2[i * 3 + 2] =")
r("(d - 0.5) * 26.0;',\n        (MODE ?", "(d - 0.5) * 26.0;' + (K.shape === 'canyon' ? ' { float f9 = fract(abs(vWg.z)) + (b - 0.5) * 0.10 + (d - 0.5) * 0.08 + (e - 0.5) * 0.04; rock = smoothstep(0.54, 0.62, f9) * (1.0 - smoothstep(0.93, 1.0, f9)) * step(0.02, abs(vWg.z)); vec3 g9 = cross(dFdx(vWp), dFdy(vWp)); float gy9 = abs(g9.y) / max(1e-6, length(g9)); rock = max(rock, 1.0 - smoothstep(0.70, 0.90, gy9 + (d - 0.5) * 0.10)); ny = mix(0.97 - 0.12 * smoothstep(0.40, 0.56, f9), 0.45, rock); sd = max(sd, rock); }' : ''),\n        (MODE ?")
r("max(vWg.z, (1.0 - smoothstep(w2R.x - 0.02,", "max(w2W > 5.0 ? vWg.z : 0.0, (1.0 - smoothstep(w2R.x - 0.02,")
r("clamp(vWg.x + (b - 0.5) * 0.9 * step(0.02, vWg.x) * step(vWg.x, 0.98), 0.0, 1.0)) * vWg.y; }'].join", "clamp(vWg.x + (b - 0.5) * 0.9 * step(0.02, vWg.x) * step(vWg.x, 0.98), 0.0, 1.0)) * vWg.y; w2Rk = rock; }'].join")
r("uniform sampler2D detail; uniform sampler2D stones; uniform vec3 w2C[7];", "uniform sampler2D detail; uniform sampler2D stones; float w2Rk = 0.0; uniform mat3 normalMatrix; uniform vec3 w2C[7];")
# light for every pixel; on the canyon's steps from the step itself
r("m = new THREE.MeshLambertMaterial({ vertexColors: true }), c = K.c.map(", "m = new THREE.MeshPhongMaterial({ vertexColors: true, specular: 0x000000, shininess: 1 }), c = K.c.map(")
r("  * vWg.y; w2Rk = rock; }'].join('\\n'))\n;".replace("  *", ")) *", 1) if False else "w2Rk = rock; }'].join('\\n'))\n;", "w2Rk = rock; }'].join('\\n'));\n      if (K.shape === 'canyon') sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\\n { vec3 n9 = normalize(vWn), f9 = normalize(vec3(n9.xz / max(0.05, length(n9.xz)), 0.45)).xzy, u9 = normalize(vec3(n9.x * 0.25, 1.0, n9.z * 0.25)); normal = normalize(normalMatrix * mix(u9, f9, w2Rk * smoothstep(0.03, 0.12, length(n9.xz)))); }');")
r("return 'w2land' + MODE + (K.ripple ? 'r' : '')", "return 'w2landP' + MODE + (K.shape === 'canyon' ? 'c' : '') + (K.ripple ? 'r' : '')")
r("MODE = K.mode || 0; m.userData.wxDr = 1;", "MODE = K.mode || 0; m.extensions = { derivatives: true }; m.userData.wxDr = 1;")
# the gorge's waterfall: close rows on top of the drawn wall, so it no longer sinks into it and breaks up
r('for (k = -5; k <= 9; k++) { var x = p[0] + ux * k * 7, z = p[2] + uz * k * 7; S.push([x, H(x, z), z]); }', 'for (k = -20; k <= 36; k++) { var x = p[0] + ux * k * 1.75, z = p[2] + uz * k * 1.75, y9 = Math.max(H(x, z), H(x - ux * 3, z - uz * 3), H(x + ux * 1.5, z + uz * 1.5)); S.push([x - ux * 1.6, y9 + 0.4, z - uz * 1.6]); }')
r('if (pkHash(k * 1.3, j * 2.7 + p[0]) < 0.16) continue; var w = 0.75 * (1.25 - 0.05 * k), c = 0.80 + 0.2 * pkHash(k, j),', 'if (Math.abs(j) > 1 && pkHash(Math.floor(k / 5) * 1.3, j * 2.7 + p[0]) < 0.35) continue; var w = 0.75 * (1.25 - 0.0125 * k), c = 0.74 + 0.26 * pkHash(k, j),')
r('0.8 * Math.sin(k * 0.9), o1 = j * w + 0.8 * Math.sin((k + 1) * 0.9), h = w * 0.52,', '0.8 * Math.sin(k * 0.225), o1 = j * w + 0.8 * Math.sin((k + 1) * 0.225), h = w * (0.42 + 0.22 * pkHash(j, 3.1)),')
# farmland, beach and parkland have no rock walls: they keep their look
r("w2Rk = rock; }'].join('\\n'));", "w2Rk = ' + (MODE > 1 || K.shape === 'park' ? '-1.0' : 'rock') + '; }'].join('\\n'));")
r('for (k = -20; k <= 36; k++) { var x = p[0]', 'var k0 = -20; while (k0 > -90 && H(p[0] + ux * k0 * 1.75, p[2] + uz * k0 * 1.75) - H(p[0] + ux * (k0 - 1) * 1.75, p[2] + uz * (k0 - 1) * 1.75) > 0.5) k0--; for (k = k0; k <= 36; k++) { var x = p[0]')
for f in sys.argv[1:]:
    s = open(f, encoding='utf8', newline='').read()
    for k, (a, b) in enumerate(P):
        assert s.count(a) == 1, (f, k, s.count(a), a[:70]); s = s.replace(a, b)
    open(f, 'w', encoding='utf8', newline='').write(s); print(f, 'patched')
