"""Kerb lines that do not flicker (Jon, 29 Dec 2026: "why do curbs have so many of these glitching black lines?"). Drawing code only.
The joint between two cast blocks was a hard, almost black 1.7 cm line every meter. A few meters from the camera it is thinner than a pixel, so it came and went as the car moved.
Now it is averaged over the pixel it falls in, there is one every 2 m, it is dirt-brown, and the rubber along the kerb is a soft stain instead of black streaks.
Usage: kerb_lines.py FILE...   (index.html, rally.html, and tools/surfaces/build.py, so a rebuilt Rally page keeps it)"""
import sys
P = [
 ("blk = fract(sin(floor(ks + 0.5) * 12.9898) * 43758.5453);", "blk = fract(sin(floor(ks * 0.5) * 12.9898) * 43758.5453);"),
 ("float j = abs(fract(ks) - 0.5), jw = 0.4915 + 0.004 * (k1.g - 0.5); float jt = smoothstep(jw - 0.0035, jw, j) * nr, jd = smoothstep(0.455, 0.495, j + 0.03 * (k1.b - 0.5)); kc *= 1.0 - 0.30 * jd * (0.5 + k2.r * 0.5); kc = mix(kc, vec3(0.10, 0.088, 0.072), jt * 0.85);",
  "float fj = max(fwidth(ks), 0.0005), j = abs(fract(ks * 0.5 + 0.5) - 0.5) * 2.0; float jt = clamp((min(j + fj * 0.5, 0.007) - max(j - fj * 0.5, -0.007)) / fj, 0.0, 1.0) * nr, jd = (1.0 - smoothstep(0.0, 0.05 + fj, j)) * 0.05 / (0.05 + fj); kc *= 1.0 - 0.16 * jd * (0.5 + k2.r * 0.5); kc = mix(kc, vec3(0.17, 0.15, 0.125), jt * 0.6);"),
 ("float rs = texture2D(detail, vec2(ks * 0.026, kw * 1.9 + 0.2)).r * 0.55 + texture2D(detail, vec2(ks * 0.09, kw * 6.3)).r * 0.30 + texture2D(detail, vec2(ks * 0.31, kw * 21.0)).r * 0.15; float rub = smoothstep(0.50, 0.76, rs + 0.16 * (lo1 - 0.5))",
  "float rs = texture2D(detail, vec2(ks * 0.026, kw * 1.3 + 0.2)).r * 0.75 + texture2D(detail, vec2(ks * 0.06, kw * 3.1)).r * 0.25; float rub = smoothstep(0.42, 0.90, rs + 0.16 * (lo1 - 0.5))"),
 ("rub = clamp(rub * 0.74, 0.0, 0.74); kc = mix(kc, vec3(0.055, 0.054, 0.056) * (0.8 + 0.5 * k2.r), rub);", "rub = clamp(rub * 0.42, 0.0, 0.32); kc = mix(kc, vec3(0.12, 0.115, 0.11) * (0.8 + 0.5 * k2.r), rub);"),
 ("mat.customProgramCacheKey = function () { return 'kerb4' + (WXU ? 'X' : ''); }; return mat; }", "mat.extensions = { derivatives: true }; mat.customProgramCacheKey = function () { return 'kerb4b' + (WXU ? 'X' : ''); }; return mat; }"),
]
LOW = [
 ("float j = abs(fract(vKs.x) - 0.5); c *= 1.0 - 0.55 * smoothstep(0.482, 0.492, j) * nr;", "float fj = max(fwidth(vKs.x), 0.0005), j = abs(fract(vKs.x * 0.5 + 0.5) - 0.5) * 2.0; c *= 1.0 - 0.40 * clamp((min(j + fj * 0.5, 0.012) - max(j - fj * 0.5, -0.012)) / fj, 0.0, 1.0) * nr;"),
 ("smoothstep(0.46, 0.80, rs) * in_ * 0.42)", "smoothstep(0.46, 0.90, rs) * in_ * 0.22)"),
 ("mat.customProgramCacheKey = function () { return 'kerb3'; }; return mat; }", "mat.extensions = { derivatives: true }; mat.customProgramCacheKey = function () { return 'kerb3b'; }; return mat; }"),
]
for f in sys.argv[1:]:
    s = open(f, encoding='utf8', newline='').read()
    for k, (a, b) in enumerate(P + LOW):
        n = s.count(a)
        if f.endswith('.py') and n == 0 and k >= len(P): print(f, 'low-graphics part', k - len(P), 'not in this file'); continue
        assert n == 1, (f, k, n)
        s = s.replace(a, b)
    open(f, 'w', encoding='utf8', newline='').write(s); print(f, 'patched')
