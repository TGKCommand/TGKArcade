#!/usr/bin/env python3
"""RAIN THAT COSTS LESS, THE SAME LOOK (Jon's phone reading of 30 Dec 2026: 60 fps at first, 22 to 26 ms a picture later; the spray behind the wheels and the water film on the car were about a fifth of a rain picture).
Both work out soft random patterns for every dot of the picture, dozens of sin() each. The same pattern is now read from one small picture of random numbers, made once: one look-up instead of 4 (spray) or 8 (car) random numbers. Looks only.
  python3 -B tools/rain-cheap/patch.py index.html rally.html"""
import pathlib, sys
def one(s, a, b):
    assert s.count(a) == 1, (s.count(a), a[:80]); return s.replace(a, b)
TEX = """  /* 256 x 256 random numbers, wrapped. green is red moved by 37, 17: one look-up gives two layers of a pattern in space (tools/rain-cheap) */
  function wxNzTex(THREE) { if (wxNzTex.t) return wxNzTex.t; var N = 256, V = new Uint8Array(N * N), A = new Uint8Array(N * N * 4), sd = 977, i, x, y; for (i = 0; i < N * N; i++) { sd = (sd * 16807) % 2147483647; V[i] = (sd / 2147483647) * 256; } for (y = 0; y < N; y++) for (x = 0; x < N; x++) { i = (y * N + x) * 4; A[i] = V[y * N + x]; A[i + 1] = V[((y + 17) % N) * N + (x + 37) % N]; A[i + 3] = 255; } var t = new THREE.DataTexture(A, N, N, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; t.needsUpdate = true; return wxNzTex.t = t; }
  var WXNT = 'uniform sampler2D uNz;\\nfloat wxH(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }\\nfloat wxNz(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); vec2 r = textureLod(uNz, (i.xy + vec2(37.0, 17.0) * i.z + f.xy + 0.5) / 256.0, 0.0).rg; return mix(r.x, r.y, f.z); }\\n';
"""
def patch(s):
    a = "  var WXN = 'float wxH(vec3 p)"; s = one(s, a, TEX + a)
    s = one(s, "uniform vec3 uDC; uniform vec2 uDW;\\n' + DUSTN + WXN + WXL", "uniform vec3 uDC; uniform vec2 uDW;\\n' + DUSTN + WXNT + WXL"); s = one(s, "sh.uniforms.uM9 = U.uM9;", "sh.uniforms.uNz = { value: wxNzTex(window.THREE) }; sh.uniforms.uM9 = U.uM9;")
    s = one(s, "uniform vec3 uWXs;\\n' + WXN + WXL + WXB", "uniform vec3 uWXs;\\n' + WXNT + WXL + WXB"); s = one(s, "sh.uniforms.uWX = U.a; sh.uniforms.uWXb = U.b;", "sh.uniforms.uNz = { value: wxNzTex(window.THREE) }; sh.uniforms.uWX = U.a; sh.uniforms.uWXb = U.b;")
    s = one(s, "uSky: { value: new THREE.Color(0.7, 0.75, 0.8) } };\n    var m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: U, vertexShader: 'attribute vec3 aV;", "uSky: { value: new THREE.Color(0.7, 0.75, 0.8) }, uNz: { value: wxNzTex(THREE) } };\n    var m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: U, vertexShader: 'attribute vec3 aV;")
    return one(s, "float h2(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1)) + vS * 40.0) * 43758.5453); }\\nfloat n2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1.0, 0.0)), f.x), mix(h2(i + vec2(0.0, 1.0)), h2(i + vec2(1.0, 1.0)), f.x), f.y); }\\nvoid main() { vec2 c = gl_PointCoord", "uniform sampler2D uNz;\\nfloat n2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return textureLod(uNz, (i + f + 0.5 + floor(vS * 251.0) * vec2(7.0, 13.0)) / 256.0, 0.0).r; }\\nvoid main() { vec2 c = gl_PointCoord")
if __name__ == '__main__':
    for f in sys.argv[1:]:
        p = pathlib.Path(f); p.write_text(patch(p.read_text(encoding='utf-8')), encoding='utf-8'); print(f, 'ok')
