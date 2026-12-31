# The car's reflection in a wet road: the shape of a car in place of a box. Looks only. python3 patch.py index.html rally.html
import sys
def sub(s,a,b):
    assert s.count(a)==1,(s.count(a),a[:80]); return s.replace(a,b)
FN = ("/* the car as the road sees it: body with rounded ends, a cabin that narrows toward the roof, four wheels, air underneath. x: distance, y: 0 body, 1 cabin, 2 wheel */\\n"
"vec2 wxCarSd(vec3 p) { vec3 b = vec3(abs(p.x), p.y - 0.56, abs(p.z)); vec3 a = b - vec3(0.90 - 0.13 * smoothstep(1.35, 2.2, b.z), 0.29 - 0.07 * smoothstep(1.2, 2.2, b.z), 2.16) + 0.20; float s = length(max(a, 0.0)) + min(max(a.x, max(a.y, a.z)), 0.0) - 0.20; float h = clamp(p.y - 0.80, 0.0, 0.6); vec3 q = vec3(b.x, abs(p.y - 0.98), abs(p.z + 0.22)) - vec3(0.74 - 0.42 * h, 0.33, 1.42 - 1.55 * h) + 0.12; float c = length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0) - 0.12; vec2 w = vec2(length(vec2(b.z - 1.36, p.y - 0.33)) - 0.33, abs(b.x - 0.80) - 0.12); float r = max(w.x, w.y); return r < min(s, c) ? vec2(r, 2.0) : c < s ? vec2(c, 1.0) : vec2(s, 0.0); }\\n")
for f in sys.argv[1:]:
    s=open(f,encoding='utf8').read(); assert 'wxCarSd' not in s
    s=sub(s,"uniform float uWxRn;\\nvec4 wxAt(","uniform float uWxRn;\\n"+FN+"vec4 wxAt(")
    s=sub(s,"/* this car: a soft box, dark below, painted in the middle, glass on top */","/* this car: its own shape, looked for along the mirrored line of sight, only inside the box around it. Sharp where it stands on the road, softer the further up the car it shows, and stretched toward you by a thin film */")
    s=sub(s,"float soft = mix(0.55, 0.16, wPud); cH = smoothstep(-soft, soft, tF - tN) * step(0.0, tF);',","float soft = mix(0.30, 0.07, wPud), kd = 0.0; if (tF > 0.0 && tF - tN > -0.6) { float tt = max(tN - 0.25, 0.0), te = tF + 0.35, mn = 9.0; for (int i = 0; i < 12; i++) { vec3 p9 = o + d * tt; vec2 s9 = wxCarSd(p9); float e9 = s9.x / (soft * (0.25 + 0.55 * clamp(p9.y, 0.0, 1.3))); if (e9 < mn) { mn = e9; hp = p9; kd = s9.y; } if (mn < -0.8 || tt > te) break; tt += max(0.06, s9.x * 0.9); } cH = 1.0 - smoothstep(-0.8, 1.0, mn); cH *= mix(1.0, mix(0.55, 0.92, wPud), smoothstep(0.35, 1.25, hp.y)); }',")
    s=sub(s,"bc = mix(bc, vec3(0.055, 0.065, 0.075), smoothstep(0.88, 0.98, hy) * (1.0 - smoothstep(1.24, 1.30, hy)));","bc = mix(bc, mix(vec3(0.05, 0.06, 0.07), mirC, 0.25), (kd > 0.5 && kd < 1.5) ? smoothstep(0.86, 0.94, hy) * (1.0 - smoothstep(1.20, 1.27, hy)) : 0.0); bc = mix(vec3(0.026), bc, smoothstep(0.24, 0.44, length(vec2(abs(hp.z) - 1.36, hy - 0.33))));")
    open(f,'w',encoding='utf8').write(s); print(f,'ok')
