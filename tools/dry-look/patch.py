"""Dust front, cliff edges, boulders and rock hits that look real (Jon, 29 Dec 2026: "this doesnt look natural or hyper realistic"). Drawing code only. usage: patch.py index.html rally.html"""
import sys
P = []
def r(a, b): P.append((a, b))
# --- the dust front: billows from a baked picture, lit from one side, sized in meters; drawn after the far wires so they do not float on it
r("function wxWall(THREE) { var g =", r"""function wxBillow(THREE) { if (wxBillow.t) return wxBillow.t; var S = 256, H = new Float32Array(S * S), A = new Uint8Array(S * S * 4), sd = 7, x, y, o; function rn() { sd = (sd * 16807) % 2147483647; return sd / 2147483647; }
    [[5, 0.52], [11, 0.26], [23, 0.13], [47, 0.06], [96, 0.03]].forEach(function (L) { var n = L[0], G = [], q; for (q = 0; q < n * n; q++) G.push(rn(), rn()); for (y = 0; y < S; y++) for (x = 0; x < S; x++) { var u = x / S * n, v = y / S * n, i = Math.floor(u), j = Math.floor(v), b = 9; for (var a = -1; a < 2; a++) for (var c = -1; c < 2; c++) { var k = (((i + a) % n + n) % n + ((j + c) % n + n) % n * n) * 2, dx = i + a + G[k] - u, dy = j + c + G[k + 1] - v, d = dx * dx + dy * dy; if (d < b) b = d; } H[y * S + x] += L[1] * (1 - Math.min(1, b * 0.95)); } });       /* round heads at five sizes, as in a rolling cloud */
    for (y = 0; y < S; y++) for (x = 0; x < S; x++) { o = y * S + x; var h = H[o], l = (h - H[((y + 5) % S) * S + (x + 4) % S]) * 1.5 + (h - H[((y + 2) % S) * S + (x + 1) % S]) * 1.1; A[o * 4] = Math.max(0, Math.min(255, h * 255)); A[o * 4 + 1] = Math.max(0, Math.min(255, 128 + l * 255)); A[o * 4 + 3] = 255; }
    var t = new THREE.DataTexture(A, S, S, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return wxBillow.t = t; }
  function wxWall(THREE) { var g =""")
r("uP: { value: new THREE.Vector4(0, 0, 0, 0) } }, m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false,\n      vertexShader: 'varying vec2 vU; varying vec3 vN;",
  "uP: { value: new THREE.Vector4(0, 0, 0, 0) }, uB: { value: wxBillow(THREE) } }, m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false,\n      vertexShader: 'varying vec2 vU; varying vec3 vN;")
r("float n = n2(q) * 0.5 + n2(q * 2.1 + 3.0) * 0.3 + n2(q * 4.7 - uP.y * 0.3) * 0.2, top = smoothstep(0.98, 0.62, vU.y + (n - 0.5) * 0.7), side = smoothstep(0.0, 0.16, vU.x) * smoothstep(1.0, 0.84, vU.x); vec3 c = mix(uC * 0.82, uH * 1.06, smoothstep(0.22, 0.80, n) * (0.55 + 0.45 * vU.y));",
  "float T = uP.y; vec2 m = vec2((vU.x - 0.5) * 3.61 * uP.z, vU.y * uP.w) / 260.0; vec2 wv = (texture2D(uB, m * 0.31 + vec2(T * 0.004, 0.0)).rg - 0.5) * 0.30; float b0 = texture2D(uB, vec2(m.x * 0.43 + T * 0.001, 0.31 + m.y * 0.25)).r; vec2 b1 = texture2D(uB, m + wv + vec2(T * 0.003, -T * 0.005)).rg, b2 = texture2D(uB, m * 2.3 - wv + vec2(-T * 0.008, -T * 0.022)).rg, b3 = texture2D(uB, m * 5.3 + wv * 2.0 + vec2(T * 0.012, -T * 0.05)).rg; float n = b1.r * 0.55 + b2.r * 0.30 + b3.r * 0.15, li = (b1.g - 0.5) * 0.80 + (b2.g - 0.5) * 0.30 + (b3.g - 0.5) * 0.09; float far = smoothstep(18.0, 150.0, uP.z); float top = smoothstep(0.98, 0.58, vU.y + (0.72 - b0) * 0.75 + (0.62 - n) * 0.55), side = smoothstep(0.0, 0.16, vU.x) * smoothstep(1.0, 0.84, vU.x); vec3 c = mix(uC, uH, clamp(0.38 + 0.42 * vU.y + (n - 0.6) * 0.5 * far, 0.0, 1.0)); c *= 1.0 + clamp(li, -0.40, 0.40) * 0.55 * far; c = mix(c, uC * 1.10, 0.55 * smoothstep(0.42, 0.02, vU.y + (n - 0.6) * 0.3)); c = mix(c, uH, 0.22);")
r("fragmentShader: 'uniform vec3 uC; uniform vec3 uH; uniform vec4 uP; varying vec2 vU; float h2(", "fragmentShader: 'uniform vec3 uC; uniform vec3 uH; uniform vec4 uP; uniform sampler2D uB; varying vec2 vU; float h2(")
r("m.frustumCulled = false; m.renderOrder = -1; m.visible = false; m.userData.U = U; return m; }\n  function wxBase", "m.frustumCulled = false; m.renderOrder = 0.5; m.visible = false; m.userData.U = U; return m; }\n  function wxBase")
r("(zu.uP.value.y + dt) % 900, 0, 0); if (o.wk) { zu.uC.value.set(0xb98a55); zu.uH.value.set(0xdcb27e); }", "(zu.uP.value.y + dt) % 900, Rw, 52 + Rw * 0.30); if (o.wk) { zu.uC.value.set(0xb18a5e); zu.uH.value.set(0xd6b083); }")
r("Wl.scale.set(Rw, Math.max(26, 34 + Rw * 0.24), Rw)", "Wl.scale.set(Rw, 52 + Rw * 0.30, Rw)")
# --- the earth beside a kerb hangs straight down to the ground right under it: it used to reach 1.8 m out and stood as spikes where the ground there was higher or lower
r("dep = C.clamp(T[1] - C.groundAt(track, T[0], T[2], undefined, gtmp).gy, 0.3, 5), of = Math.min(1.8, dep * 0.55), fx4 = T[0] + nX4 * of, fz4 = T[2] + nZ4 * of, g4 = C.groundAt(track, fx4, fz4, undefined, gtmp).gy; return [fx4, Math.max(T[1] - 7, Math.min(T[1] - 0.3, g4 - 0.15)), fz4]; }",
  "dep = C.clamp(T[1] - C.groundAt(track, T[0], T[2], i, gtmp).gy, 0.3, 7), of = Math.min(0.30, dep * 0.12), fx4 = T[0] + nX4 * of, fz4 = T[2] + nZ4 * of; return [fx4, T[1] - dep - 0.15, fz4]; }")
r("soB = so * SKB * 1.7, soD = so * SKD * 1.7,", "soB = so * Math.min(0.55, SKB * 1.7), soD = so * Math.min(0.55, SKD * 1.7),")
r("mS.name = 'kerbSkirt';", "mS.name = 'kerbSkirt'; mS.userData.bioGround = true;")
r("m.name = 'cliffSkirt';", "m.name = 'cliffSkirt'; m.userData.bioGround = true;")
# --- boulders: a photo of rock from three sides once it has loaded (assets/world), no drawn-on squiggles
r("  function rockSkin3(THREE, mat, big) {", "  var RKP = window.__rockPh || (window.__rockPh = { uPh: { value: null }, uPhM: { value: null }, uPhOn: { value: 0 } });\n  function rockSkin3(THREE, mat, big) { if (!RKP.uPhM.value) RKP.uPhM.value = new THREE.Vector3(0.4, 0.4, 0.4);")
r("sh.uniforms.uTopA = { value: tp[1] };\n", "sh.uniforms.uTopA = { value: tp[1] }; sh.uniforms.uPh = RKP.uPh; sh.uniforms.uPhM = RKP.uPhM; sh.uniforms.uPhOn = RKP.uPhOn;\n")
r("uniform sampler2D stones; uniform vec3 uTop; uniform float uTopA;\\nfloat t3(", "uniform sampler2D stones; uniform vec3 uTop; uniform float uTopA; uniform sampler2D uPh; uniform vec3 uPhM; uniform float uPhOn;\\nvec3 tp3(vec3 p, vec3 w) { return texture2D(uPh, p.zy).rgb * w.x + texture2D(uPh, p.xz + 0.37).rgb * w.y + texture2D(uPh, p.xy + 0.71).rgb * w.z; }\\nfloat t3(")
r("c *= 1.0 - 0.20 * hol; c *= 1.0 - 0.38 * crk;'", "c *= 1.0 - 0.20 * hol; if (uPhOn > 0.5) { vec3 pq = vRp * ' + (big ? '0.045' : '0.23') + '; vec3 k1 = tp3(pq, rW) / uPhM, k2 = tp3(vec3(pq.x * 0.8 - pq.z * 0.6, pq.y, pq.x * 0.6 + pq.z * 0.8) * 3.1 + 0.4, rW) / uPhM; vec3 kk = clamp(k1 * mix(vec3(1.0), k2, 0.55), 0.22, 2.1); c = diffuseColor.rgb * mix(kk, vec3(dot(kk, vec3(0.333))), 0.35) * (0.88 + 0.20 * a2); } else c *= 1.0 - 0.12 * crk;'")
r("return 'rock3' + (big", "return 'rock3p' + (big")
# --- hitting a rock: chips and dust of that rock, hardly a spark; small bits, not soft white discs
r("smoothstep(0.5, 0.08, d) * vA; if (a < 0.008) discard; gl_FragColor = vec4(vC, a); } else", "smoothstep(0.5, 0.20, d) * vA; if (a < 0.008) discard; gl_FragColor = vec4(vC, a); } else")
r("debris: { c: [0.22, 0.20, 0.19], a: 0.95, s: 0.18, sr: 0.12,", "debris: { c: [0.22, 0.20, 0.19], a: 0.95, s: 0.055, sr: 0.075,")
r("glint: { c: [0.85, 0.93, 1.00], a: 0.9, s: 0.10, sr: 0.06,", "glint: { c: [0.62, 0.68, 0.72], a: 0.8, s: 0.030, sr: 0.025,")
G = []
def g(a, b): G.append((a, b))          # index.html: the race page's own crash effects (Rally has the same lines)
g("{ sparkBurst3(p.x, sim.y + 0.3, p.z, nx, nz, vx, vz, Math.min(34, 5 + mag * 1.8), 2.5 + mag * 0.25); chips3(p, vx * 0.25, vz * 0.25, Math.min(22, 4 + mag), STONE3); }", "{ if (mag > 6) sparkBurst3(p.x, sim.y + 0.3, p.z, nx, nz, vx, vz, Math.min(6, mag * 0.35), 2 + mag * 0.15); chips3(p, vx * 0.25, vz * 0.25, Math.min(40, 8 + mag * 2), SANDY3() ? SAND3 : STONE3); }")
g("k === 'wood' ? 'dust' : 'smoke', k === 'wood' ? undefined : k === 'stone' || k === 'wall' ?", "k === 'wood' || k === 'stone' ? 'dust' : 'smoke', k === 'wood' ? undefined : k === 'stone' && SANDY3() ? [0.50, 0.33, 0.21] : k === 'stone' || k === 'wall' ?")
g("  function hitKind() {", "  var SAND3 = [[0.60, 0.37, 0.23], [0.46, 0.27, 0.17], [0.74, 0.54, 0.37]]; function SANDY3() { return /desert|canyon|beach/.test(String(track.look || track.biome)); }\n  function hitKind() {")
g("if (track.biome !== 'industrial') n = Math.ceil(n * 0.25); }", "if (track.biome !== 'industrial') { if (Math.random() > 0.12) return; n = 1; } }")
for f in sys.argv[1:]:
    s = open(f, encoding='utf8', newline='').read(); miss = []
    for k, (a, b) in enumerate(P + G):
        n = s.count(a)
        if n != 1: miss.append((k, n, a[:60])); continue
        s = s.replace(a, b)
    print(f, 'missed', miss); open(f, 'w', encoding='utf8', newline='').write(s)
