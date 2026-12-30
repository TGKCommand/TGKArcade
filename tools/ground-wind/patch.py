"""Ground that holds up close and wind that blows (2026-12-30), looks only. Run from the repo root; a file already done is left alone.
Files: assets/world/world.js (and its number in index.html), rally.html, and the sources tools/modes-world/biomes.js and tools/rally-world/rally_world.js.
WIND. One wind for grass, branches and whole trees, from the day's own weather (direction and strength; a day without weather gets a light one from the course). Gusts are waves that travel over the land at the speed of the wind. Grass whips behind the car. Before: every plant swung by the same 5 cm on every day, and trees beyond 32 m stood still.
GROUND. Gravel no longer runs down cliffs in long streaks: a steep face near the road is rock, and gravel on a slope is laid along the slope. From 14 m on the ground is read a second time at a larger scale, so it does not turn to felt. Grassland has drier and greener patches. Patches of different earth no longer end in a cut edge.
Rally's ground: banks are laid along the slope."""
import re, hashlib, sys
GLW = r"uniform vec4 uW; uniform vec4 uWk;\nfloat gustAt(vec2 p) { float a = dot(p, uW.xy) - uW.w, c = dot(p, vec2(-uW.y, uW.x)); return clamp(0.5 + 0.32 * sin(a * 0.085 + 1.3 * sin(c * 0.045)) + 0.26 * sin(a * 0.21 + c * 0.11 + 1.7), 0.0, 1.0); }\nvec2 windAt(vec2 p, float y, float t) { float b = uW.z * (0.30 + 0.70 * gustAt(p)) * (1.0 + 0.22 * sin(t * 2.2 + p.x + p.y)); return uW.xy * min(y * y * 0.0042 * b, y * 0.09); }\n"
JS = r"""
    /* the wind (tools/ground-wind): where it goes, how strong, and how far it has gone. Over 1256.6 m the waves in it repeat */
    (function () { var A = world.wx && world.wx.A, W = S.uW.value, ms = S.w0[2], dx = S.w0[0], dz = S.w0[1], l; if (A && A.windMs !== undefined) { ms = A.windMs; l = Math.hypot(A.wx, A.wz); if (l > 0.01) { dx = A.wx / l; dz = A.wz / l; } } var d = Math.min(0.1, dt || 0.016); W.x = dx; W.y = dz; W.z += (Math.min(1, 0.10 + ms / 15) - W.z) * (S.wOn ? Math.min(1, d) : 1); W.w = (W.w + d * (2.5 + ms * 0.9)) % 1256.637; S.wOn = 1;
      if (sim && sim.phase !== undefined) { var v = Math.hypot(sim.u || 0, sim.v || 0); S.uWk.value.set(sim.x - Math.sin(sim.yaw || 0) * 3.5, sim.z - Math.cos(sim.yaw || 0) * 3.5, Math.max(0, Math.min(1, (v - 9) / 34)), 0); } })();"""
def common(s, one, js, name):
    U = "uT: { value: 0 }, uW: { value: new T.Vector4(1, 0, 0.3, 0) }, uWk: { value: new T.Vector4(0, 0, 0, 0) }, w0: (function () { var h = Math.abs(Math.sin(track.N * 12.9898 + track.X[9] * 4.1414) * 43758.5453) % 1, a = h * 6.2832; return [Math.cos(a), Math.sin(a), 2.5 + 3 * ((h * 97) % 1)]; })(), "
    m = re.findall(r"var S = (?:window\.__bioS = world\._bio|world\._rw) = \{[^\n]*?uT: \{ value: 0 \}, ", s); assert len(m) == 1, (name, len(m)); one(m[0], m[0].replace("uT: { value: 0 }, ", U))
    one("S.uT.value += Math.min(0.1, dt || 0.016);", "S.uT.value += Math.min(0.1, dt || 0.016);" + JS)
    # far trees
    one("farM.onBeforeCompile = function (sh) {", "farM.onBeforeCompile = function (sh) { sh.uniforms.uT = S.uT; sh.uniforms.uW = S.uW; sh.uniforms.uWk = S.uWk;")
    one("attribute vec4 iP; attribute vec4 iQ; uniform vec4 uK[10]; uniform float uNear;", "attribute vec4 iP; attribute vec4 iQ; uniform vec4 uK[10]; uniform float uT;\\n" + GLW + "uniform float uNear;")
    one("+ vec3(0.0, position.y * kd.x * iP.w, 0.0);", "+ vec3(0.0, position.y * kd.x * iP.w, 0.0); if (position.y > 0.5) transformed.xz += windAt(iP.xz, kd.x * iP.w, uT);")
    one("'rwFar3'", "'rwFar4'")
    # near trees
    one("brM.onBeforeCompile = function (sh) {", "brM.onBeforeCompile = function (sh) { sh.uniforms.uW = S.uW; sh.uniforms.uWk = S.uWk;")
    one("uniform float uT; uniform float uNear; varying float vC;", "uniform float uT;\\n" + GLW + "uniform float uNear; varying float vC;")
    a = "cos(uT * 1.4 + ip.z + position.y * 0.6)) * aC.y;"
    one(a, "cos(uT * 1.4 + ip.z + position.y * 0.6)) * aC.y * (0.45 + 2.0 * uW.z * (0.35 + 0.65 * gustAt(ip.xz))); transformed.y += sin(uT * 7.3 + position.x * 4.0 + position.z * 3.0 + ip.x) * aC.y * 0.45 * uW.z; { vec3 c0 = instanceMatrix[0].xyz, c2 = instanceMatrix[2].xyz; float s2 = max(dot(c0, c0), 1e-4), sc = sqrt(s2), up = instanceMatrix[1].y / sc; if (up > 0.9) { vec2 wd = windAt(ip.xz, max(position.y, 0.0) * sc, uT); transformed.x += (c0.x * wd.x + c0.z * wd.y) / s2; transformed.z += (c2.x * wd.x + c2.z * wd.y) / s2; } }")
    # plants
    one("plM.onBeforeCompile = function (sh) {", "plM.onBeforeCompile = function (sh) { sh.uniforms.uW = S.uW; sh.uniforms.uWk = S.uWk;")
    one("uniform vec2 uD[10]; uniform float uT; uniform float uF;", "uniform vec2 uD[10]; uniform float uT;\\n" + GLW + "uniform float uF;")
    one("transformed.xz += position.y * position.y * 0.05 * vec2(sin(uT * 2.1 + iP.x * 0.8), cos(uT * 1.7 + iP.z * 0.9));", "if (position.y > 0.5 && fd > 0.0) { float gu = gustAt(iP.xz), be = uW.z * (0.25 + 0.75 * gu) * (0.7 + 0.6 * iQ.w); vec2 wd = uW.xy * be * 0.62 + vec2(-uW.y, uW.x) * (0.05 + 0.10 * uW.z) * sin(uT * (2.6 + 3.0 * uW.z) + iP.x * 1.7 + iP.z * 1.3) + uW.xy * 0.07 * uW.z * sin(uT * 5.3 + iP.z * 2.1); vec2 wv = iP.xz - uWk.xy; float wl = length(wv), wk = uWk.z * (1.0 - smoothstep(1.6, 7.0, wl)); if (wk > 0.0) wd += wv / max(wl, 0.3) * wk * (0.45 + 0.30 * sin(uT * 21.0 + iP.x * 5.0 + iP.z * 3.0)); float wm = min(length(wd) * ' + (CY.pl === 'plants_dry' ? '0.45' : '1.0') + ' / (0.75 + 0.9 * sz.y), 0.80); wd *= wm / max(length(wd), 1e-4); transformed.xz += wd * h; transformed.y -= h * (1.0 - sqrt(1.0 - wm * wm)); vC *= 1.0 + 0.30 * (gu - 0.5) * min(1.0, uW.z * 2.0); }")
    s2 = s
def patch(p, kind):
    s = open(p, encoding='utf-8', newline='').read()
    if 'tools/ground-wind' in s: print(p, 'already done'); return s
    box = [s]
    def one(a, b):
        assert box[0].count(a) == 1, (p, box[0].count(a), a[:110]); box[0] = box[0].replace(a, b)
    if kind in 'wtr': common(s, one, kind, p)
    if kind == 'b':
        m = re.findall(r"var S = window\.__bioS = world\._bio = \{[^\n]*?uT: \{ value: 0 \}, ", s); assert len(m) == 1
        one(m[0], m[0].replace("uT: { value: 0 }, ", "uT: { value: 0 }, uW: { value: new T.Vector4(1, 0, 0.3, 0) }, uWk: { value: new T.Vector4(0, 0, 0, 0) }, w0: (function () { var h = Math.abs(Math.sin(track.N * 12.9898 + track.X[9] * 4.1414) * 43758.5453) % 1, a = h * 6.2832; return [Math.cos(a), Math.sin(a), 2.5 + 3 * ((h * 97) % 1)]; })(), "))
        one("S.uT.value += Math.min(0.1, dt || 0.016);", "S.uT.value += Math.min(0.1, dt || 0.016);" + JS)
    for a, b in (("'bioPlants1'", "'bioPlants2'"), ("'bioNear1'", "'bioNear2'"), ("'rwPlants3'", "'rwPlants4'"), ("'rwNear5'", "'rwNear6'")):
        if box[0].count(a) == 1: one(a, b)
    if kind in 'wb':       # the ground of Arcade, Realistic and Drift
        one("bk = smoothstep(0.10, 0.22, st) * (1.0 - rk); float gv = smoothstep(0.25, 0.75, bV + (n2 - 0.5) * 0.7 * step(0.01, bV));", "bk = smoothstep(0.10, 0.22, st) * (1.0 - rk); float gv = smoothstep(0.25, 0.75, bV + (n2 - 0.5) * 0.7 * step(0.01, bV)) * (1.0 - 0.96 * smoothstep(0.20, 0.36, st));")
        one("if (bn.y < 0.82' + (far", "if (lip || bn.y < 0.82 + (n2 - 0.5) * 0.10' + (far")
        one(' hd = abs(hd.x) > abs(hd.y) ? vec2(0.0, 1.0) : vec2(1.0, 0.0);', ' vec3 gn = normalize(cross(dFdx(bP), dFdy(bP))); bool lip = bn.y > 0.80 && abs(gn.y) < 0.62; if (lip) hd = gn.xz; hd = abs(hd.x) > abs(hd.y) ? vec2(0.0, 1.0) : vec2(1.0, 0.0);')
        c = box[0]; assert c.count("i > 2 ? sp : p") == 2; c = c.replace("i > 2 ? sp : p", "i > 1 ? sp : p").replace("i > 2 ? sx : dx", "i > 1 ? sx : dx").replace("i > 2 ? sy : dy", "i > 1 ? sy : dy"); assert c.count("i > 2 && bn.y < 0.82 ?") == 1; box[0] = c.replace("i > 2 && bn.y < 0.82 ?", "i > 1 && bn.y < 0.82 ?")
        one("float b = max(0.0, H[i] - top + 0.22); ph += L[i].rgb * b;", "float b = max(0.0, H[i] - top + 0.26 + 0.14 * smoothstep(6.0, 30.0, ds)); ph += L[i].rgb * b;")
        one(" vec3 rel = clamp(ph / mn, 0.25, 2.4);", " vec3 rel = clamp(ph / mn, 0.25, 2.4); if (ds > 14.0 && ds < 200.0) { int bj = 0; float bz = 0.0; for (int i = 0; i < 5; i++) if (W[i] > bz) { bz = W[i]; bj = i; } if (bj < 4) { float ms = bS[bj] * 0.23; vec2 q2 = bj > 1 ? sp : p, x2 = bj > 1 ? sx : dx, y2 = bj > 1 ? sy : dy; vec4 L2 = textureGrad(bG, vec3(vec2(q2.y, -q2.x) * ms + 0.17, float(bj)), vec2(x2.y, -x2.x) * ms, vec2(y2.y, -y2.x) * ms); vec3 r2 = clamp(L2.rgb / bM[bj].rgb, 0.30, 2.0); rel *= mix(vec3(1.0), mix(r2, vec3(dot(r2, vec3(0.333))), 0.5) * (0.86 + 0.28 * L2.a), 0.62 * smoothstep(14.0, 34.0, ds) * (1.0 - smoothstep(130.0, 200.0, ds)) * bz); } }")
        one("diffuseColor.rgb = rel * mix(own, soft, kk);", "diffuseColor.rgb = rel * mix(own, soft, kk); if (bVg > 0.0) { float gm = smoothstep(0.004, 0.045, diffuseColor.g - max(diffuseColor.r, diffuseColor.b * 0.9)) * (1.0 - bSn), lg = dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11)); diffuseColor.rgb = mix(diffuseColor.rgb, lg * vec3(1.24, 1.02, 0.36), gm * 0.92); float d1 = textureGrad(bG, vec3(p.yx * 0.0058 + 0.41, 1.0), dx.yx * 0.0058, dy.yx * 0.0058).a, dg = smoothstep(0.47, 0.60, d1 * 0.62 + n2 * 0.38) * re * (1.0 - bSn); float lm = dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11)); diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(lm), diffuseColor.rgb, 0.45) * vec3(1.26, 1.12, 0.74), dg * bVg); }")
        one("uniform float bSn; uniform float bWm;", "uniform float bSn; uniform float bWm; uniform float bVg;")
        one("bSn: S.uSn = { value: 0 },", "bSn: S.uSn = { value: 0 }, bVg: { value: SNOW || lk === 'desert' || lk === 'canyon' ? 0 : lk === 'circuit' ? 0.35 : 0.60 },")
        one("'|bio5'", "'|bio6'")
    if kind in 'tr':       # the ground of Rally
        one("vec4 L[8]; float H[8]; float W[8];", "vec3 gn = normalize(cross(dFdx(vP), dFdy(vP))); vec2 gd2 = abs(gn.x) > abs(gn.z) ? vec2(0.0, 1.0) : vec2(1.0, 0.0); bool wall = abs(gn.y) < 0.84; vec4 L[8]; float H[8]; float W[8];")
        one("{ q.y += vP.y * 0.7; }", "{ if (wall) { q = vec2(dot(p, gd2), vP.y); qx = vec2(dot(dx, gd2), dFdx(vP.y)); qy = vec2(dot(dy, gd2), dFdy(vP.y)); } }")
        one("'rwGround7'", "'rwGround8'")
    open(p, 'w', encoding='utf-8', newline='').write(box[0]); print(p, 'changed'); return box[0]
w = patch('assets/world/world.js', 'w'); patch('rally.html', 'r'); patch('tools/modes-world/biomes.js', 'b')
if len(re.findall('rwGround7', open('tools/rally-world/rally_world.js', encoding='utf-8').read())) == 1: patch('tools/rally-world/rally_world.js', 't')
v = hashlib.sha256(w.encode()).hexdigest()[:8]; i = open('index.html', encoding='utf-8', newline='').read(); i2, n = re.subn(r"(WV = ')[0-9a-f]{8}(')", r'\g<1>' + v + r'\2', i); assert n == 1; open('index.html', 'w', encoding='utf-8', newline='').write(i2); print('world.js', v)
