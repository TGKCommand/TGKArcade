"""HYPER-REAL TIRES (31 Dec 2026, Jon: "hyper realistic", "Deploy to live"). Looks only. Puts the relief maps of assets/tires/tires.js on the wheel's rubber. Run on a clean index.html."""
import hashlib,pathlib,sys
GL = r"""
/* the relief of the rubber: dq/dx and dq/dy are worked out from the position itself, so there is no seam where the angle starts again */
uniform sampler2D trT; uniform sampler2D trW;
float trSp = 1.0; float trAo = 1.0;
void trFace(inout vec3 c, inout float rg) {
  float kd = floor(vWd.x + 0.5) - 1.0, q = vWd.y, r2 = max(1e-5, dot(vWp.yz, vWp.yz)), an = atan(vWp.y, vWp.z), sd = vWd.z; vec3 px = dFdx(vWp), py = dFdy(vWp);
  float ax = (px.y * vWp.z - px.z * vWp.y) / r2, ay = (py.y * vWp.z - py.z * vWp.y) / r2, qx = dFdx(q), qy = dFdy(q), dist = length(vViewPosition), fd = 1.0 - smoothstep(7.0, 16.0, dist);
  float ds = bkV(vec2(an * 7.0, q * 9.0 + 3.0)) * 0.6 + bkV(vec2(an * 31.0, q * 40.0)) * 0.4;
  if (q > 1.0 && q < 2.0) {       /* the tread */
    float v = q - 1.0, S = 8.0 / 6.283185; vec2 uv = vec2(an * S, (kd + clamp(v, 0.006, 0.994)) * 0.25), gx = vec2(ax * S, qx * 0.25), gy = vec2(ay * S, qy * 0.25), e = vec2(1.0 / 1024.0, 0.25 / 512.0);
    vec2 h = textureGrad(trT, uv, gx, gy).rg; float hu = textureGrad(trT, uv + vec2(e.x, 0.0), gx, gy).r - textureGrad(trT, uv - vec2(e.x, 0.0), gx, gy).r, hv = textureGrad(trT, uv + vec2(0.0, e.y), gx, gy).r - textureGrad(trT, uv - vec2(0.0, e.y), gx, gy).r;
    bkN = -fd * 2.8 * (hu * normalize(vWt) + hv * vWd.w * normalize(vWa));
    float deep = 1.0 - smoothstep(0.30, 0.80, h.r), run = smoothstep(0.03, 0.16, v) * (1.0 - smoothstep(0.84, 0.97, v));       /* run: the part that rolls on the road: scrubbed gray, a little polished */
    float sc = bkV(vec2(q * 210.0, an * 5.0)) * 0.55 + bkV(vec2(q * 60.0 + 9.0, an * 2.0)) * 0.45, gr = bkV(vec2(q * 320.0, an * 90.0)); vec3 top = mix(vec3(0.034, 0.034, 0.035), vec3(0.078, 0.077, 0.075), run * (0.30 + 0.35 * ds + 0.45 * sc)); top *= 0.86 + 0.28 * gr * run; c = mix(top, vec3(0.012, 0.0115, 0.011), deep) * mix(0.35, 1.0, h.g); c = mix(c, vec3(0.085, 0.078, 0.068), 0.16 * ds * (1.0 - run) + 0.10 * deep * ds); rg = mix(mix(0.78, 0.66, run * ds), 0.96, deep); trAo = mix(0.12, 1.0, h.g) * (1.0 - 0.7 * deep); trSp = 0.50 * trAo;
  } else {       /* a sidewall */
    bool inn = q > 1.5; float v = clamp(inn ? 3.0 - q : q, 0.004, 0.996), S = -2.0 / 6.283185 * sd; vec2 uv = vec2(an * S + 0.25, v), gx = vec2(ax * S, qx), gy = vec2(ay * S, qy), e = vec2(1.0 / 2048.0, 1.0 / 256.0);
    vec2 h = textureGrad(trW, uv, gx, gy).rg; float hu = textureGrad(trW, uv + vec2(e.x, 0.0), gx, gy).r - textureGrad(trW, uv - vec2(e.x, 0.0), gx, gy).r, hv = textureGrad(trW, uv + vec2(0.0, e.y), gx, gy).r - textureGrad(trW, uv - vec2(0.0, e.y), gx, gy).r;
    bkN = -fd * 2.6 * (hu * -sd * normalize(vWt) + hv * normalize(vWr));
    float up = smoothstep(0.55, 0.85, h.r), low = 1.0 - smoothstep(0.22, 0.44, h.r); c = vec3(0.029, 0.029, 0.030) * (0.86 + 0.28 * ds); c = mix(c, vec3(0.064, 0.064, 0.065), 0.80 * up); c *= 1.0 - 0.35 * low; c = mix(c, vec3(0.090, 0.082, 0.070), 0.10 * ds * ds + 0.05 * low); rg = mix(0.56 + 0.14 * ds, 0.44, up * 0.8); trSp = 0.62 * (1.0 - 0.6 * low);
    if (!inn && vWd.w > 1.5) { c = mix(c, vec3(0.74, 0.74, 0.72) * (0.90 + 0.10 * ds), h.g); rg = mix(rg, 0.72, h.g); } } }
"""
def patch(f):
    p = pathlib.Path(f); s = p.read_bytes().decode()
    def rep(a, b, n=1):
        nonlocal s
        assert s.count(a) == n, (f, s.count(a), a[:90]); s = s.replace(a, b)
    js = GL.replace('\\', '\\\\').replace('\n', '\\n')
    # 1 the tire's section: round, smooth, every point knows where it lies on the rubber
    a = "    for (i = 0; i < N; i++) {\n      var a0 = i / N * TAU, a1 = (i + 1) / N * TAU;\n      for (j = 0; j < prof.length - 1; j++) { var kd"
    rep(a, """    var TR9 = !LW && typeof window !== 'undefined' && !!window.TGKTireOn && !!window.TGKTireOn(), WH9 = opts.tyre === 'white' || opts.tyre === 'race' ? 2 : 1; if (TR9) {       /* the rubber with its relief (assets/tires/tires.js). Outline of one half: [across, radius, place on the map: 0 rim to 1 shoulder, then 1 to 1.5 the middle of the tread] */
      var OW = [[0.1262, 0.3290, 0], [0.1355, 0.3352, 0.12], [0.1398, 0.3415, 0.22], [0.1412, 0.3510, 0.40], [0.1408, 0.3585, 0.58], [0.1382, 0.3655, 0.77], [0.1310, 0.3732, 1]], OT = [[0.1310, 0.3732, 1], [0.1240, 0.3771, 1.030], [0.1090, 0.3803, 1.085]], GV = { 0: [[0.0650, 0.0105], [0.0200, 0.0105]], 1: [[0.0300, 0.0085]], 2: [], 3: [[0.0460, 0.0070]] }[TRK], HT9 = OT.slice();
      var ty9 = function (x) { return 1.5 - x / 0.262; }; GV.forEach(function (g) { var x0 = g[0] + g[1] / 2, x1 = g[0] - g[1] / 2; HT9.push([x0, 0.3814, ty9(x0), 1], [x0 - 0.0014, 0.3750, ty9(x0 - 0.0014), 1], [x1 + 0.0014, 0.3750, ty9(x1 + 0.0014), 1], [x1, 0.3814, ty9(x1), 1]); }); if (TRK === 2 || TRK === 1) HT9.push([0, 0.3815, 1.5]);
      HT9 = HT9.map(function (h, k) { return k < OT.length ? [h[0], h[1], ty9(h[0]) < 1.0001 ? 1.0005 : ty9(h[0]), h[3]] : h; }); var RG9 = function (L, mir) { return mir ? L.slice().reverse().map(function (h) { return [-h[0], h[1], 3 - h[2], h[3]]; }) : L; }, ST9 = [RG9(OW), RG9(HT9).concat(RG9(HT9, 1).slice(TRK === 2 || TRK === 1 ? 1 : 0)), RG9(OW.filter(function (h, k) { return k % 2 === 0; }), 1)], NT9 = 90;
      ST9.forEach(function (L, part) { var nn = L.map(function (h, k) { var A = L[Math.max(0, k - 1)], B = L[Math.min(L.length - 1, k + 1)], dx = B[0] - A[0], dr = B[1] - A[1], l = Math.hypot(dx, dr) || 1; return [dr / l, -dx / l]; });
        for (i = 0; i < NT9; i++) { var b0 = i / NT9 * TAU, b1 = (i + 1) / NT9 * TAU; for (j = 1; j < L.length; j++) { var A = L[j - 1], B = L[j], gr = A[3] && B[3] && Math.min(A[1], B[1]) < 0.3756; CUR = part === 1 ? WM.tread : WM.tyre; m.quad(P(A[0], A[1], b0), P(B[0], B[1], b0), P(B[0], B[1], b1), P(A[0], A[1], b1), gr ? [5, 5, 6] : [24, 24, 25], 'tyre'); var F9 = m.f[m.f.length - 1], WD = function (h) { return [gr ? 9 : 1 + TRK, h[2], (opts.flip ? -1 : 1), part === 1 ? -1 : WH9]; }; F9.wd = [WD(A), WD(B), WD(B), WD(A)]; if (!gr) F9.nn = [[j - 1, b0], [j, b0], [j, b1], [j - 1, b1]].map(function (e) { var n = nn[e[0]]; return [n[0], Math.sin(e[1]) * n[1], Math.cos(e[1]) * n[1]]; }); } } }); }
""" + a.replace("for (j = 0; j < prof.length - 1; j++)", "if (!TR9) for (j = 0; j < prof.length - 1; j++)"))
    rep("if (opts.tyre !== 'white' && opts.tyre !== 'race' && !LW) { CUR = [0.86, 0.03];", "if (TR9) { } else if (opts.tyre !== 'white' && opts.tyre !== 'race' && !LW) { CUR = [0.86, 0.03];")
    rep("if (TY === 'letters') tireWords(", "if (TY === 'letters') TR9 || tireWords(")
    # 2 the shader
    rep("nvoid bkFace(inout vec3 c, inout float rg, inout float mt) {", "n' + (TRX ? '" + js + "' : '') + '\\nvoid bkFace(inout vec3 c, inout float rg, inout float mt) {" ) if False else None
    k = "\\nvoid bkFace(inout vec3 c, inout float rg, inout float mt) {\\n  float k = floor(vWd.x + 0.5); if (k < 9.5) {"
    rep(k, "\\n' + (TRX ? '" + js.replace("'", "\\'") + "' : '') + 'void bkFace(inout vec3 c, inout float rg, inout float mt) {\\n  float k = floor(vWd.x + 0.5); ' + (TRX ? 'if (k > 0.5 && k < 4.5) { trFace(c, rg); return; } if (k > 8.5 && k < 9.5) { c = vec3(0.0050); rg = 0.97; trSp = 0.06; trAo = 0.15; return; } ' : '') + 'if (k < 9.5) {")
    rep("if (vWm.x > 0.92 && vWm.y < 0.01) { float tR", "if (vWd.x < 0.5 && vWm.x > 0.92 && vWm.y < 0.01) { float tR")
    rep("wheelMat.onBeforeCompile = function (sh) { ", "var TRX = window.TGKTireOn ? TGKTireOn() : null; wheelMat.onBeforeCompile = function (sh) { if (TRX) { sh.uniforms.trT = { value: TRX.tread }; sh.uniforms.trW = { value: TRX.wall }; } ")
    rep("return 'tgkWheelWm5'; };", "return 'tgkWheelWm5' + (TRX ? 'r' : ''); };")
    rep("replace('#include <lights_fragment_begin>', '#include <lights_fragment_begin>\\n' + BRK_LIT)", "replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>' + (TRX ? '\\n if (trSp < 0.99) { material.specularColor = vec3(0.04 * trSp); }' : '')).replace('#include <lights_fragment_begin>', '#include <lights_fragment_begin>\\n' + BRK_LIT).replace('#include <aomap_fragment>', '#include <aomap_fragment>' + (TRX ? '\\n if (trSp < 0.99) { vec3 nW = vec3(dot(reflectedLight.indirectSpecular, vec3(0.3, 0.6, 0.1))); reflectedLight.indirectSpecular = mix(reflectedLight.indirectSpecular, nW, 0.75); reflectedLight.indirectDiffuse *= trAo; }' : ''))")
    # 3 a real sidewall on the stock wheel; the 18 inch option stays one size smaller than it
    rep("RK = { r18: 0.92, r20: 1.05, r21: 1.09 }[cfg.acc.rimsize] || (RCW ? 0.90 : 1)", "RK = { r18: 0.88, r20: 1.05, r21: 1.09 }[cfg.acc.rimsize] || (RCW ? 0.90 : 0.93)")
    i = s.index('<script'); s = s[:i] + '<script src="assets/tires/tires.js?v=%s"></script>\n' % hashlib.sha256(pathlib.Path('assets/tires/tires.js').read_bytes()).hexdigest()[:8] + s[i:]
    p.write_bytes(s.encode()); print(f, 'patched')
for f in sys.argv[1:]: patch(f)
