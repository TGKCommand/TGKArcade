#!/usr/bin/env python3
"""Road, painted lines and kerbs that hold up close to the camera (Jon, 29 Dec 2026). Drawing code only: track, kerb heights and physics are not touched, and it checks that.
usage: build.py in.html out.html . Pictures: bake.py -> assets/surfaces/"""
import sys, re, pathlib
def core(s): return [m for m in re.findall(r'<script[^>]*>([\s\S]*?)</script>', s) if 'TGK DAILY RACE - simulation core' in m or 'function generateTrackAt(' in m]
def patch(s):
    c0 = core(s); assert c0
    def one(a, b, c=1):
        nonlocal s
        assert s.count(a) == c, (s.count(a), a[:130]); s = s.replace(a, b)
    # ---- the two pictures, asked for when the first road is built. Until they are there the old pattern is drawn
    one("  function road2Agg(THREE, level) {\n", r"""  var SFX = null;
  function surfTex(THREE) { if (SFX) return SFX; SFX = { uStn: { value: null }, uCon: { value: null }, uStnOn: { value: 0 }, uConOn: { value: 0 } }; if (typeof Image === 'undefined') return SFX;
    [['asphalt', 'uStn'], ['concrete', 'uCon']].forEach(function (q) { var im = new Image(), t = new THREE.Texture(im); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.format = THREE.RGBFormat; SFX[q[1]].value = t; im.onload = function () { t.needsUpdate = true; SFX[q[1] + 'On'].value = 1; }; im.src = 'assets/surfaces/' + q[0] + '.webp'; }); return SFX; }
  /* a point on the road's own curve, f of the way from sample i to i + 1 (Catmull-Rom): lines and kerbs bend instead of running in 3 m straights */
  function curveX(A, i, f, N) { var a = A[Math.max(0, i - 1)], b = A[i], c = A[Math.min(N - 1, i + 1)], d = A[Math.min(N - 1, i + 2)]; return b + 0.5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a))); }
  function road2Agg(THREE, level) {
""")
    # ---- asphalt
    one("'uniform sampler2D uAgg; uniform vec4 uSeed; uniform float uHalf;", "'uniform sampler2D uStn; uniform float uStnOn; uniform sampler2D uAgg; uniform vec4 uSeed; uniform float uHalf;")
    one("    'vec4 t1 = texture2D(uAgg, r1 * 1.7); float macroA", r"""    'vec4 t1 = texture2D(uAgg, r1 * 1.7); vec3 stn = vec3(0.285, 0.5, 0.45); float sfK = 0.0;',
    '#if R2_LEVEL >= 1',
    /* two layings of the same picture, turned against each other and swapped in patches, so the 60 cm it covers never shows as a grid */
    'vec2 sfA = r1 * 2.30, sfB = r2 * 2.05 + 0.37; float sfM = smoothstep(0.40, 0.60, vn(vW * 0.83)); if (uStnOn > 0.5) { stn = mix(texture2D(uStn, sfA).rgb, texture2D(uStn, sfB).rgb, sfM); sfK = 1.0; t1.rg = vec2(min(1.0, stn.r * 1.6), stn.g); }',
    '#endif',
    'float macroA""")
    one("    'asp *= mix(1.0, 0.62 + 0.85 * stone, fineAmt * agg);',\n    'asp *= 1.0 - 0.24 * gap * agg;',\n    'asp *= 1.0 + 0.05 * (stone - 0.5) * vec3(1.0, 0.2, -1.0) * fineAmt;',",
        r"""    'if (sfK > 0.5) { float sfC = (0.50 + 0.36 * expo) * (1.0 - 0.30 * wt) * (fresh > 0.0 ? 1.0 - 0.45 * patchIn : 1.0); vec3 sfT = mix(vec3(0.90, 0.98, 1.08), vec3(1.14, 1.00, 0.82), smoothstep(0.15, 0.75, stn.b)); asp *= mix(vec3(1.0), clamp(stn.r / 0.285, 0.0, 2.9) * mix(vec3(1.0), sfT, smoothstep(0.20, 0.45, stn.r)), sfC); }',
    'else { asp *= mix(1.0, 0.62 + 0.85 * stone, fineAmt * agg); asp *= 1.0 - 0.24 * gap * agg; asp *= 1.0 + 0.05 * (stone - 0.5) * vec3(1.0, 0.2, -1.0) * fineAmt; }',""")
    one("'asp *= 1.0 + (clump - 0.5) * 0.42 * g3 * (1.0 - 0.45 * wt);',", "'asp *= 1.0 + (clump - 0.5) * mix(0.42, 0.10, sfK) * g3 * (1.0 - 0.45 * wt);',")
    one("    '#if R2_LEVEL >= 2',\n    '{ vec3 Tn = normalize(vTanV", r"""    '#if R2_LEVEL >= 1',
    /* the stones stand up out of the tar: light catches their edges. Slope taken from the picture's own height, in the road's plane */
    'if (sfK > 0.5) { float nr = 1.0 - smoothstep(7.0, 26.0, r2D); if (nr > 0.0) { float e = 0.0016; vec2 gA = vec2(texture2D(uStn, sfA + vec2(e, 0.0)).g, texture2D(uStn, sfA + vec2(0.0, e)).g) - texture2D(uStn, sfA).g, gB = vec2(texture2D(uStn, sfB + vec2(e, 0.0)).g, texture2D(uStn, sfB + vec2(0.0, e)).g) - texture2D(uStn, sfB).g;',
    '  vec2 g = mix(vec2(gA.x * 0.80 + gA.y * 0.60, -gA.x * 0.60 + gA.y * 0.80), vec2(gB.x * 0.33 - gB.y * 0.94, gB.x * 0.94 + gB.y * 0.33), sfM); vec3 Xv = (viewMatrix * vec4(-1.0, 0.0, 0.0, 0.0)).xyz, Zv = (viewMatrix * vec4(0.0, 0.0, 1.0, 0.0)).xyz;',
    '  normal = normalize(normal - (Xv * g.x + Zv * g.y) * 1.7 * nr * (1.0 - 0.45 * wt) * (1.0 - clamp(patchIn * 0.4 + seal, 0.0, 1.0))); } r2Spec *= 0.35 + 1.15 * stn.g; }',
    '#endif',
    '#if R2_LEVEL >= 2',
    'if (sfK < 0.5) { vec3 Tn = normalize(vTanV""")
    one("sh.uniforms.uAs = { value: as3 }; sh.uniforms.uDust = { value: dust3 };", "sh.uniforms.uAs = { value: as3 }; sh.uniforms.uDust = { value: dust3 }; var sf9 = level > 0 ? surfTex(THREE) : { uStn: { value: null }, uStnOn: { value: 0 } }; sh.uniforms.uStn = sf9.uStn; sh.uniforms.uStnOn = sf9.uStnOn;")
    # ---- painted lines: on the same stones as the road under them, and following the curve
    one("varying vec3 vMk; varying vec2 vW; uniform sampler2D uAgg;", "varying vec3 vMk; varying vec2 vW; uniform sampler2D uStn; uniform float uStnOn; uniform sampler2D uAgg;")
    one("vec4 t1 = texture2D(uAgg, rr * 1.7); float stoneTop = mix(0.5, t1.g, fineAmt);\\n'", "vec4 t1 = texture2D(uAgg, rr * 1.7);\\n#if R2_LEVEL >= 1\\nvec2 rs = vec2(vW.x * 0.33 + vW.y * 0.94, -vW.x * 0.94 + vW.y * 0.33) + uSeed.yx * 1.7; if (uStnOn > 0.5) { vec3 stn = mix(texture2D(uStn, rr * 2.30).rgb, texture2D(uStn, rs * 2.05 + 0.37).rgb, smoothstep(0.40, 0.60, vn(vW * 0.83))); t1.g = clamp(stn.g * 1.7 - 0.36, 0.0, 1.0); t1.a = stn.r * 1.7; }\\n#endif\\nfloat stoneTop = mix(0.5, t1.g, fineAmt);\\n'")
    one("cov *= 1.0 - 0.55 * smoothstep(0.62, 0.9, stoneTop) * wearZone;", "cov *= 1.0 - 0.55 * smoothstep(0.62, 0.9, stoneTop) * wearZone; cov *= 1.0 - 0.55 * uStnOn * fineAmt * (1.0 - smoothstep(0.02, 0.30, stoneTop));")
    one("sh.uniforms.uAgg = { value: agg }; sh.uniforms.uSeed = { value: new THREE.Vector4(seed[0], seed[1], seed[2], seed[3]) };\n      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\\nattribute vec3 aMk;", "sh.uniforms.uAgg = { value: agg }; var sf9 = level > 0 ? surfTex(THREE) : { uStn: { value: null }, uStnOn: { value: 0 } }; sh.uniforms.uStn = sf9.uStn; sh.uniforms.uStnOn = sf9.uStnOn; sh.uniforms.uSeed = { value: new THREE.Vector4(seed[0], seed[1], seed[2], seed[3]) };\n      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\\nattribute vec3 aMk;")
    one("return { x: track.X[ptr] + (track.X[k] - track.X[ptr]) * f, z: track.Z[ptr] + (track.Z[k] - track.Z[ptr]) * f, i: ptr,", "return { x: curveX(track.X, ptr, f, N), z: curveX(track.Z, ptr, f, N), i: ptr,")
    one("for (k = 0; k < N; k++) if (track.S[k] > s0 + 0.01 && track.S[k] < s1 - 0.01) ss.push(track.S[k]); ss.push(s1);", "for (k = 0; k < N; k++) { if (track.S[k] > s0 + 0.01 && track.S[k] < s1 - 0.01) ss.push(track.S[k]); if (level > 0 && k < N - 1 && Math.abs(track.K[k]) > 0.006) for (var k3 = 1; k3 < 4; k3++) { var s3 = track.S[k] + (track.S[k + 1] - track.S[k]) * k3 / 4; if (s3 > s0 + 0.01 && s3 < s1 - 0.01) ss.push(s3); } } ss.push(s1);")
    # ---- kerbs: on the curve, with a rounder section and one light over it instead of flat facets
    one("function pt(i, f, out, h, fl) { var j = Math.min(N - 1, i + 1), x = track.X[i] + (track.X[j] - track.X[i]) * f, z = track.Z[i] + (track.Z[j] - track.Z[i]) * f,", "function pt(i, f, out, h, fl) { var j = Math.min(N - 1, i + 1), x = low ? track.X[i] + (track.X[j] - track.X[i]) * f : curveX(track.X, i, f, N), z = low ? track.Z[i] + (track.Z[j] - track.Z[i]) * f : curveX(track.Z, i, f, N),")
    one("outs = K.h > 0 ? [-0.05, 0.08, 0.2, K.w - 0.3, K.w - 0.15, K.w] : [-0.05, K.w]", "outs = low ? (K.h > 0 ? [-0.05, 0.08, 0.2, K.w - 0.3, K.w - 0.15, K.w] : [-0.05, K.w]) : K.h > 0 ? [-0.14, -0.05, 0.02, 0.08, 0.14, 0.2, K.w - 0.3, K.w - 0.22, K.w - 0.15, K.w - 0.08, K.w] : [-0.14, K.w]")
    one("for (q = n0; q * step < s0 + 3 - 1e-6; q++) cuts.push((q * step - s0) / 3); cuts.push(1);", "for (q = n0; q * step < s0 + 3 - 1e-6; q++) cuts.push((q * step - s0) / 3); cuts.push(1); if (!low && k !== 4 && Math.abs(track.K[i]) > 0.004) { [0.25, 0.5, 0.75].forEach(function (u9) { if (!cuts.some(function (v9) { return Math.abs(v9 - u9) < 0.06; })) cuts.push(u9); }); cuts.sort(function (a9, b9) { return a9 - b9; }); }")
    one("var mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }); mat.polygonOffset = true; mat.polygonOffsetFactor = -4; mat.polygonOffsetUnits = -4;\n    if (SURF3 && ks3.length * 3 === pos.length * 2) { geo.setAttribute('aKs', new THREE.BufferAttribute(new Float32Array(ks3), 2)); kerbSkin3(THREE, mat); }",
        "if (!low) kerbRound(geo); var mat = low ? new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }) : new THREE.MeshPhongMaterial({ vertexColors: true, side: THREE.DoubleSide, specular: 0x3a3a3a, shininess: 24 }); mat.polygonOffset = true; mat.polygonOffsetFactor = -4; mat.polygonOffsetUnits = -4;\n    if (SURF3 && ks3.length * 3 === pos.length * 2) { geo.setAttribute('aKs', new THREE.BufferAttribute(new Float32Array(ks3), 2)); if (low) kerbSkin3(THREE, mat); else kerbSkin4(THREE, mat, (LOOK2_COL[LK(track)] || LOOK2_COL.forest).a); }")
    one("  function kerbMesh2(THREE, track, side, low) {\n", r"""  /* one normal for each place, so the section reads as a cast, rounded kerb and not as folded strips */
  function kerbRound(g) { var P = g.attributes.position.array, Q = g.attributes.normal.array, M = new Map(), n = P.length / 3, i, id = new Int32Array(n), S = [], c = 0; for (i = 0; i < n; i++) { var k = Math.round(P[i * 3] * 100) * 67108864 + Math.round(P[i * 3 + 2] * 100) * 1024 + (Math.round(P[i * 3 + 1] * 100) & 1023), v = M.get(k); if (v === undefined) { M.set(k, v = c++); S.push(0, 0, 0); } id[i] = v; S[v * 3] += Q[i * 3]; S[v * 3 + 1] += Q[i * 3 + 1]; S[v * 3 + 2] += Q[i * 3 + 2]; }
    for (i = 0; i < n; i++) { var a = id[i] * 3, l = Math.hypot(S[a], S[a + 1], S[a + 2]) || 1; Q[i * 3] = S[a] / l; Q[i * 3 + 1] = S[a + 1] / l; Q[i * 3 + 2] = S[a + 2] / l; } }
  /* a kerb close up: cast concrete under paint. The paint is chipped down to the concrete where wheels hit it, rubber is dragged along it, dirt sits in the pits and joints, and earth creeps over the far edge */
  function kerbSkin4(THREE, mat, earth) { var sf = surfTex(THREE), ec = new THREE.Color(earth); mat.onBeforeCompile = function (sh) { sh.uniforms.detail = { value: detailTexture(THREE) }; sh.uniforms.uCon = sf.uCon; sh.uniforms.uConOn = sf.uConOn; sh.uniforms.uEr = { value: ec }; if (WXU) sh.uniforms.uWxG = WXU.g;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aKs; varying vec2 vKs; varying vec3 vRp;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vKs = aKs; vRp = position;');
      sh.fragmentShader = (WXU ? '#define KWX\nuniform vec4 uWxG;\n' : '') + sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vKs; varying vec3 vRp; uniform sampler2D detail; uniform sampler2D uCon; uniform float uConOn; uniform vec3 uEr; float kSp = 0.3;')
        .replace('#include <color_fragment>', '#include <color_fragment>\n' + KERB4_GLSL).replace('#include <specularmap_fragment>', 'float specularStrength = kSp;').replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n if (uConOn > 0.5 && kn > 0.0) { float e = 0.0018; vec2 g = vec2(texture2D(uCon, kq + vec2(e, 0.0)).g, texture2D(uCon, kq + vec2(0.0, e)).g) - k1.g; vec2 g2 = vec2(texture2D(uCon, kq2 + vec2(e, 0.0)).g, texture2D(uCon, kq2 + vec2(0.0, e)).g) - k2.g; g = g * 1.5 + vec2(g2.x * 0.8 + g2.y * 0.6, -g2.x * 0.6 + g2.y * 0.8) * 0.7; normal = normalize(normal - ((viewMatrix * vec4(-1.0, 0.0, 0.0, 0.0)).xyz * g.x + (viewMatrix * vec4(0.0, 0.0, 1.0, 0.0)).xyz * g.y) * kn * (1.0 - 0.4 * rub)); }'); };
    mat.extensions = { derivatives: true }; mat.customProgramCacheKey = function () { return 'kerb4b' + (WXU ? 'X' : ''); }; return mat; }
  var KERB4_GLSL = [
    'float kd = 1.0 / gl_FragCoord.w; float kn = 1.0 - smoothstep(9.0, 34.0, kd), nr = 1.0 - smoothstep(25.0, 90.0, kd); vec2 kq = vRp.xz * 0.6667, kq2 = vec2(kq.x * 0.8 - kq.y * 0.6, kq.x * 0.6 + kq.y * 0.8) * 2.7 + 0.3;',
    'vec3 k1 = vec3(0.60, 0.53, 0.44), k2 = k1; if (uConOn > 0.5) { k1 = texture2D(uCon, kq).rgb; k2 = texture2D(uCon, kq2).rgb; } float ks = vKs.x, kw = vKs.y; vec3 pnt = diffuseColor.rgb;',
    'float lo1 = texture2D(detail, vec2(ks * 0.013, 0.21)).r, lo2 = texture2D(detail, vRp.xz * 0.23).r, blk = fract(sin(floor(ks * 0.5) * 12.9898) * 43758.5453);',
    'float hit = smoothstep(0.0, 0.10, kw) * (1.0 - smoothstep(0.42, 0.88, kw)); float edge = smoothstep(0.02, 0.09, kw) * (1.0 - smoothstep(0.12, 0.22, kw));',
    'float wear = clamp(0.20 + 0.20 * hit * (0.4 + 1.2 * lo1) + 0.14 * edge + 0.10 * (blk - 0.5), 0.0, 0.62); float cf = k1.b * 0.62 + k2.b * 0.38; float ct = 0.80 - 0.26 * wear, chip = smoothstep(ct, ct + 0.03, cf);',
    'float ht = k1.g * 0.65 + k2.g * 0.35; vec3 con = vec3(0.60, 0.585, 0.55) * (0.42 + 0.62 * k1.r + 0.34 * k2.r) * (0.94 + 0.12 * blk);',
    'vec3 kc = pnt * (0.70 + 0.30 * k1.r + 0.18 * k2.r) * (0.95 + 0.10 * blk); kc = mix(kc, vec3(dot(kc, vec3(0.333))), 0.10 + 0.10 * lo2); kc *= 1.0 - 0.32 * smoothstep(ct - 0.05, ct, cf) * (1.0 - chip); kc = mix(kc, con, chip);',
    'kc *= 1.0 - 0.50 * smoothstep(0.50, 0.30, ht);',
    'float fj = max(fwidth(ks), 0.0005), j = abs(fract(ks * 0.5 + 0.5) - 0.5) * 2.0; float jt = clamp((min(j + fj * 0.5, 0.007) - max(j - fj * 0.5, -0.007)) / fj, 0.0, 1.0) * nr, jd = (1.0 - smoothstep(0.0, 0.05 + fj, j)) * 0.05 / (0.05 + fj); kc *= 1.0 - 0.16 * jd * (0.5 + k2.r * 0.5); kc = mix(kc, vec3(0.17, 0.15, 0.125), jt * 0.6);',
    'float rs = texture2D(detail, vec2(ks * 0.026, kw * 1.3 + 0.2)).r * 0.75 + texture2D(detail, vec2(ks * 0.06, kw * 3.1)).r * 0.25; float rub = smoothstep(0.42, 0.90, rs + 0.16 * (lo1 - 0.5)) * smoothstep(0.0, 0.07, kw) * (1.0 - smoothstep(0.50, 0.92, kw)) * (0.45 + 0.75 * smoothstep(0.38, 0.62, ht)); rub = clamp(rub * 0.42, 0.0, 0.32); kc = mix(kc, vec3(0.12, 0.115, 0.11) * (0.8 + 0.5 * k2.r), rub);',
    'float er = smoothstep(0.66, 1.02, kw + (k1.b - 0.5) * 0.30 + (k2.b - 0.5) * 0.16 + (lo2 - 0.5) * 0.25); kc = mix(kc, uEr * (0.45 + 0.55 * k2.r) * (0.7 + 0.5 * lo2), er * 0.88); kc = mix(kc, mix(uEr, vec3(0.42, 0.37, 0.30), 0.75) * (0.6 + 0.5 * k1.r), 0.06 + 0.12 * smoothstep(0.45, 0.7, lo2)); kc *= 0.62 + 0.38 * smoothstep(-0.02, 0.05, kw);',
    'kSp = mix(mix(0.40, 0.06, chip), 0.34, rub) * (1.0 - er) * (0.6 + 0.6 * k2.g);',
    '#ifdef KWX',
    'kc *= 1.0 - 0.40 * uWxG.x; kSp += 1.3 * uWxG.x * (1.0 - er); float sno = smoothstep(0.35, 0.75, uWxG.y * 1.25 - 0.25 * hit + (lo2 - 0.5) * 0.5) * step(0.01, uWxG.y); kc = mix(kc, vec3(0.80, 0.85, 0.92), sno); kSp *= 1.0 - sno;',
    '#endif',
    'diffuseColor.rgb = kc;'
  ].join('\n');
  function kerbMesh2(THREE, track, side, low) {
""")
    # ---- Rally's paved stages have a ground shader of their own (tools/rally-world): the same stones go into it
    k = "        'if (paved > 0.01) { float ln = "
    if k in s:
        one(k, "        'if (paved > 0.01 && uStnOn > 0.5) { vec2 sA = vP.xz * 2.30, sB = vec2(vP.x * 0.33 + vP.z * 0.94, -vP.x * 0.94 + vP.z * 0.33) * 2.05 + 0.37; float sM = smoothstep(0.40, 0.60, nB); vec3 stn = mix(texture2D(uStn, sA).rgb, texture2D(uStn, sB).rgb, sM); float nrS = 1.0 - smoothstep(8.0, 28.0, 1.0 / gl_FragCoord.w); vec3 pv = mix(vec3(dot(col, vec3(0.333))), col, 0.7); pv = mix(vec3(0.235, 0.238, 0.245), pv, 0.45); pv *= mix(vec3(1.0), clamp(stn.r / 0.285, 0.0, 2.9) * mix(vec3(1.0), mix(vec3(0.90, 0.98, 1.08), vec3(1.14, 1.0, 0.82), smoothstep(0.15, 0.75, stn.b)), smoothstep(0.20, 0.45, stn.r)), 0.72); col = mix(col, pv, paved); gSt = paved * stn.g * nrS; }',\n" + k)
        one("uniform vec3 uSky; varying vec3 vS; float gH; float gWet;'", "uniform vec3 uSky; varying vec3 vS; uniform sampler2D uStn; uniform float uStnOn; float gSt = 0.0; float gH; float gWet;'")
        one("        'gH = acc.a * (1.0 - 0.7 * paved) * (0.012 + 0.016 * w1 + 0.012 * veg) * (1.0 - 0.6 * bank * veg);'", "        'gH = acc.a * (1.0 - 0.7 * paved) * (0.012 + 0.016 * w1 + 0.012 * veg) * (1.0 - 0.6 * bank * veg) + 0.0035 * gSt;'")
        one("      sh.fragmentShader = 'precision highp sampler2DArray;\\n' + sh.fragmentShader.replace('#include <common>', ['#include <common>', 'varying vec4 vA;", "      var sfR = window.__surfTex ? window.__surfTex(T) : { uStn: { value: null }, uStnOn: { value: 0 } }; sh.uniforms.uStn = sfR.uStn; sh.uniforms.uStnOn = sfR.uStnOn;\n      sh.fragmentShader = 'precision highp sampler2DArray;\\n' + sh.fragmentShader.replace('#include <common>', ['#include <common>', 'varying vec4 vA;")
        one("  /* a point on the road's own curve, f of the way", "  if (typeof window !== 'undefined') window.__surfTex = surfTex;\n  /* a point on the road's own curve, f of the way")
    c1 = core(s); assert c0 == c1, 'the simulation changed'
    return s
if __name__ == '__main__':
    s = pathlib.Path(sys.argv[1]).read_text(encoding='utf-8'); o = patch(s); pathlib.Path(sys.argv[2]).write_text(o, encoding='utf-8'); print(sys.argv[2], len(s), '->', len(o))
