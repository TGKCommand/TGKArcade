#!/usr/bin/env python3
"""Drops on the car's paint: real beads that are never finer than the picture can show, and drops that run with speed, braking and cornering. LOOKS ONLY.
python3 -B tools/paint-drops/patch.py  (on pages from before it; edit here, check the pages out again and run it again)"""
import os
GL = r"""
/* a round bead: slope of its surface (xyz) and how much of a bead is here (w) */
vec4 wxBead(vec3 q, float cov) { vec3 c = floor(q), f = fract(q) - 0.5; if (wxH(c + 7.3) > cov) return vec4(0.0); float h = wxH(c), rr = 0.21 + 0.19 * h * h; vec3 d = f - (vec3(h, wxH(c + 3.1), wxH(c + 5.7)) - 0.5) * (0.98 - 2.0 * rr); float k = 1.0 - dot(d, d) / (rr * rr); if (k <= 0.0) return vec4(0.0); float a = smoothstep(0.0, 0.40, k); return vec4(d * (-1.5 * (1.45 - k) / rr) * a, a); }
/* a drop on the move with its tail. u: across and along the way it goes, in meters. gives slope across, slope along, amount */
vec3 wxRunner(vec2 u, float off, float k, float len, float cov, float px) { float cx = floor(u.x * 58.0), h = wxH(vec3(cx, 1.7, 4.1)), y = (u.y - off * (0.55 + 0.9 * h)) * 9.0 + h * 7.0, r = floor(y), fy = fract(y), h2 = wxH(vec3(cx, r, 9.3)); if (h2 > cov) return vec3(0.0); float h3 = wxH(vec3(cx, r, 2.9)), t = (0.86 - fy) / len; if (t > 1.0) return vec3(0.0);
 float fx = fract(u.x * 58.0) - 0.5 - (h3 - 0.5) * 0.44 + k * max(0.0, 0.86 - fy) * 3.4 + 0.05 * sin(fy * 15.0 + h2 * 40.0) * (1.0 - step(t, 0.0)), w = 0.19 * (0.72 + 0.5 * h3), e = t < 0.0 ? (fy - 0.86) * 3.4 / w : 0.0; w *= t > 0.0 ? 1.0 - 0.62 * min(1.0, t * 1.6) : 1.0; float w0 = w; w = max(w, px * 45.0); float am = min(1.0, w0 / w); float dx = fx / w, q = 1.0 - dx * dx - e * e; if (q <= 0.0) return vec3(0.0); float a = smoothstep(0.0, 0.45, q) * (t > 0.0 ? (1.0 - t) * (1.0 - 0.45 * smoothstep(0.0, 0.25, t)) : 1.0) * am; return vec3(-1.35 * dx, -1.35 * e, 1.0) * a; }
"""
NEW = r"""    float pa = length(dFdx(q)), pb = length(dFdy(q)), px = mix(sqrt(pa * pb), max(pa, pb), 0.40), lv = log2(clamp(1.0 / (px * 4.2), 110.0, 230.0)), l0 = floor(lv), mx = lv - l0, F0 = exp2(l0), sh = 1.0 - smoothstep(0.0026, 0.0050, px), sr = 1.0 - smoothstep(0.012, 0.030, px); if (sr > 0.001) { float wd = uWXg.x, cv = uWX.x * (1.0 - 0.40 * smoothstep(0.75, 0.98, up)) * (1.0 - 0.45 * wd); vec3 qr = mat3(0.36, 0.48, -0.80, -0.80, 0.60, 0.0, 0.48, 0.64, 0.60) * q; mat3 mr = mat3(0.36, -0.80, 0.48, 0.48, 0.60, 0.64, -0.80, 0.0, 0.60);
      vec4 b1 = wxBead(qr * F0, cv * 1.10 * (1.0 - smoothstep(0.40, 1.0, mx))), b2 = wxBead(qr * F0 * 2.0 + 4.7, cv * 1.10 * smoothstep(0.0, 0.70, mx)); if (b2.w > b1.w) b1 = b2; vec3 gB = mr * b1.xyz; float aB = b1.w * sh; gB *= sh;
@RUN@
      wxBd = sr * aB; wxG = gB * sr * 0.62; { float lit = up > 0.6 ? clamp(0.42 + dot(wxG, vec3(0.45, 0.0, -0.75)) * 0.9, -1.0, 1.0) : clamp(-wxG.y * 1.3, -1.0, 1.0); diffuseColor.rgb *= 1.0 - wxBd * (0.10 + 0.34 * max(0.0, -lit)); wxHi = wxBd * smoothstep(0.12, 0.85, lit); }       
      if (up > 0.55) { vec2 rp = q.xz * 11.0, rc = floor(rp), rf = fract(rp) - 0.5; float rq = uWXb.y * 2.2 + wxH(vec3(rc, 3.0)), rh = wxH(vec3(rc, floor(rq))), rt = fract(rq), rl = length(rf), rw = max(0.055, px * 11.0 * 1.3); wxBd += sh * step(1.0 - 0.6 * uWX.x, rh) * 0.16 * (1.0 - rt) * exp(-pow((rl - rt * 0.42) / rw, 2.0)); } } }
"""
# hood, roof and lid: to the rear with the air, forward under hard braking, sideways in a turn. Sides: down, and to the rear with speed. Tail: down
RUN = r"""      vec3 an = abs(nb); float tp = smoothstep(0.55, 0.75, an.y), sd = smoothstep(0.55, 0.75, an.x), bk = smoothstep(0.55, 0.75, an.z), cr = uWX.x * uWXg.y; vec3 rn = vec3(0.0), gR = vec3(0.0);
      if (tp > 0.01) { rn = wxRunner(vec2(q.x - uWXf.y, -q.z), uWXf.x, uWXf.w, 0.30 + 0.50 * wd, cr * tp * (0.10 + 0.55 * wd), px); gR = vec3(rn.x, 0.0, -rn.y); }
      else if (sd > 0.01) { rn = wxRunner(vec2(q.y + uWXf.z * 0.12, -q.z), uWXf.x, -0.10, 0.30 + 0.50 * wd, cr * sd * 0.60 * wd, px); gR = vec3(0.0, rn.x, -rn.y); vec3 r2 = wxRunner(vec2(q.z + uWXf.x * 0.25, -q.y), uWXf.z, 0.5 * wd, 0.62, cr * sd * 0.34 * (1.0 - 0.75 * wd), px); if (r2.z > rn.z) { rn = r2; gR = vec3(0.0, -r2.y, r2.x); } }
      else if (bk > 0.01) { rn = wxRunner(vec2(q.x - uWXf.y, -q.y), uWXf.z, uWXf.w * 0.6, 0.62, cr * bk * 0.34, px); gR = vec3(rn.x, -rn.y, 0.0); }
      if (rn.z > 0.0) { float m9 = smoothstep(0.0, 0.5, rn.z); gB = mix(gB, gR, m9); aB = max(aB * (1.0 - m9), rn.z); }"""
def js(t): return "'" + t.strip('\n').replace('\\', '\\\\').replace("'", "\\'").replace('\n', "\\n' +\n        '") + "\\n'"
for p in ('index.html', 'rally.html'):
    s = open(p, encoding='utf8', newline='').read()
    def r(a, b, n=1):
        global s
        assert s.count(a) == n, (p, s.count(a), a[:90]); s = s.replace(a, b)
    r("  var WXL = 'float wxFan(", "  var WXB = " + js(GL) + ";\n  var WXL = 'float wxFan(")
    i = s.index("        '    float nr = 1.0 - smoothstep(3.0, 7.5, ds), md = "); j = s.index("        '  if (uWX.z > 0.002) { float sl = uWX.z", i)
    a, b = NEW.split('@RUN@'); s = s[:i] + "        " + js(a) + " +\n        (wheel ? '' : " + js(RUN) + ") +\n        " + js(b) + " +\n" + s[j:]
    r("uniform vec2 uWXc;\\n' + WXN + WXL + 'float wxS = 0.0,", "uniform vec2 uWXc; uniform vec4 uWXf; uniform vec4 uWXg;\\n' + WXN + WXL + WXB + 'vec3 wxG = vec3(0.0); float wxHi = 0.0, wxS = 0.0,")
    r("hx = dFdx(wxHt), hy = dFdy(wxHt);", "hx = dFdx(wxHt) + dot(wxG, dFdx(vWX.xyz)), hy = dFdy(wxHt) + dot(wxG, dFdy(vWX.xyz));")      # each pixel its own slope: taken from the finished height it came in blocks of two by two
    r("#endif\\n } }\\n#endif')", "#endif\\n }\\n totalEmissiveRadiance += wxHi * uWXs * (1.0 - wxS); }\\n#endif')")      # the sky caught in the top of each bead
    r("uniform vec4 uWXg;\\n' + WXN", "uniform vec4 uWXg; uniform vec3 uWXs;\\n' + WXN")
    r("sh.uniforms.uWX = U.a; sh.uniforms.uWXb = U.b;", "sh.uniforms.uWX = U.a; sh.uniforms.uWXb = U.b; sh.uniforms.uWXf = U.f || (U.f = { value: new THREE.Vector4() }); sh.uniforms.uWXg = U.g || (U.g = { value: new THREE.Vector4(0, 1, 0, 0) }); sh.uniforms.uWXs = U.s || (U.s = { value: new THREE.Color(0.2, 0.21, 0.22) });")
    r("+ 'wxc2' + st", "+ 'wxc3' + st")
    r("X.U.b.value.set(gy || 0, X.t % 600, v, 0); if (!X.film) return;", "X.U.b.value.set(gy || 0, X.t % 600, v, 0);\n"
      "    /* what drives the drops on the paint: the air (it grows with the square of the speed), the car's own braking and the corner */\n"
      "    if (dt > 0) { if (X.lu !== undefined) { var kA = Math.min(1, dt * 7); X.al += (Math.max(-16, Math.min(16, (sim.u - X.lu) / dt)) - X.al) * kA; X.at += (Math.max(-16, Math.min(16, sim.u * (sim.r || 0) + (sim.v - X.lv) / dt)) - X.at) * kA; } X.lu = sim.u; X.lv = sim.v; }\n"
      "    if (X.U.f) { var F9 = X.U.f.value, air = Math.min(1.15, au * au / 1700), bk9 = air * 1.05 + X.al * 0.030 * (1 - 0.6 * Math.min(1, air)), lt9 = Math.abs(X.at) > 1.5 ? -(X.at - 1.5 * Math.sign(X.at)) * 0.050 : 0; if (Math.abs(bk9) < 0.03) bk9 = 0; F9.x += bk9 * dt; F9.y += lt9 * dt; F9.z += (0.16 + 0.10 * rain) * dt * (rain > 0.02 ? 1 : 0.4); F9.w += (Math.max(-1.1, Math.min(1.1, lt9 / Math.max(0.22, Math.abs(bk9)))) - F9.w) * Math.min(1, dt * 5); if (SKYU3 && SKYU3.skFog) X.U.s.value.copy(SKYU3.skFog.value).multiplyScalar(0.42); X.U.g.value.x = Math.min(1, Math.max(Math.abs(bk9), Math.abs(lt9)) / 0.75); }\n"
      "    if (!X.film) return;")
    k = s.index("    if (dt > 0) { if (X.lu !== undefined) { var kA", s.index("/* the drops themselves. Seen from outside")); e = s.index('\n', k); s = s[:k] + s[e + 1:]
    open(p, 'w', encoding='utf8', newline='').write(s); print(p, 'ok')
