"""The same picture with less work (1 Jan 2027). usage, once, on pages without it: python3 -B tools/smooth-2.py index.html rally.html ; then tools/rally-integration/r2.py stamp
1 the road, then the ground, are drawn after the things that stand in front of them. 2 the road's noise works out its four corners together. 3 cracks are only worked out near a crack. 4 what the wheels and brakes need is made behind the loading screen."""
import sys, re, hashlib, pathlib
H = lambda f: hashlib.sha256(pathlib.Path(f).read_bytes()).hexdigest()[:8]
VN = "float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hs(i), hs(i + vec2(1.0, 0.0)), f.x), mix(hs(i + vec2(0.0, 1.0)), hs(i + vec2(1.0, 1.0)), f.x), f.y); }"
HS = "float hs(vec2 p) { p += uSeed.zw; vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }"
NV = "float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); i += uSeed.zw; vec4 c = fract(vec4(i, i + 1.0) * 0.1031), X = c.xzxz, Y = c.yyww, D = X * (Y + 33.33) + Y * (X + 33.33) + X * (X + 33.33), h = fract((X + Y + 2.0 * D) * (X + D)); vec2 m = mix(h.xz, h.yw, f.x); return mix(m.x, m.y, f.y); }"
def patch(f):
    p = pathlib.Path(f); s = p.read_bytes().decode()
    def rep(a, b, n=1):
        nonlocal s
        assert s.count(a) == n, (f, s.count(a), a[:90]); s = s.replace(a, b)
    rep("if (a.renderOrder !== b.renderOrder) return a.renderOrder - b.renderOrder; if (a.program !== b.program) return a.program.id - b.program.id; if (a.material.id",
        "if (a.renderOrder !== b.renderOrder) return a.renderOrder - b.renderOrder; var ca = late(a.material), cb = late(b.material); if (ca !== cb) return ca - cb; if (a.program !== b.program) return a.program.id - b.program.id; if (a.material.id")
    rep("  function sort(a, b) { if (a.groupOrder", "  /* (1 Jan 2027) the road and the open ground fill most of the picture and are the dearest to shade: they come after everything that stands in front of them. Measured on an Intel UHD 630: 61.1 to 57.1 ms */\n  function late(m) { var l = m._late; if (l === undefined) { var k = ''; try { k = m.customProgramCacheKey ? String(m.customProgramCacheKey()) : ''; } catch (e) { } l = /^road2-asphalt/.test(k) ? 1 : /^grain-ground|^w2land/.test(k) ? 2 : 0; Object.defineProperty(m, '_late', { value: l, writable: true, enumerable: false }); } return l; }\n  function sort(a, b) { if (a.groupOrder")
    n = 0
    for m in list(re.finditer(re.escape(VN), s))[::-1]:
        if HS in s[max(0, m.start() - 400):m.start()]: s = s[:m.start()] + NV + s[m.end():]; n += 1
    assert n >= 1, f; print(f, 'noise', n)
    rep("float zn = vn(vec2(a * 0.011 + fk * 9.0, 31.0 + fk));',\n    '    if (hs(q) < 0.55 && zn > 0.32) {',", "',\n    '    if (hs(q) < 0.55 && vn(vec2(a * 0.011 + fk * 9.0, 31.0 + fk)) > 0.32) {',")
    rep("float x1 = min(L * 0.97, x0 + L * (0.20 + 0.55 * hs(q + 2.9)));',", "float x1 = min(L * 0.97, x0 + L * (0.20 + 0.55 * hs(q + 2.9))); if (x <= x0 || x >= x1 || abs(l - c) > 1.05 + aa) continue;',       /* (past its ends, or further off than it or its fork can wander, a crack adds exactly nothing) */")
    rep("vec2 q = vec2(id, 41.0); float zn = vn(vec2(a * 0.014, 57.0));',\n    '    if (hs(q) < 0.24 && zn > 0.40) {',", "vec2 q = vec2(id, 41.0);',\n    '    if (hs(q) < 0.24 && abs(x - 1.0 - hs(q + 1.3) * (L - 2.0)) < 0.27 + aa && vn(vec2(a * 0.014, 57.0)) > 0.40) {',")
    rep("try { tr = W.wxReady(THREE, world, qName, carObj); } catch (e) { }", "fxReady(); try { tr = W.wxReady(THREE, world, qName, carObj); } catch (e) { }")
    rep("  function raceWarm(full) {", "  /* the turning wheels, hot brakes and hot air are made here, behind the loading screen, and not the first time they are needed (that stopped the race for about a tenth of a second just after GO) */\n  function fxReady() { try { if (window.TGKWheelFX && TGKWheelFX.ready && carObj && carObj.wheels && carObj.wheels.length === 4) TGKWheelFX.ready(THREE, scene, carObj, renderer, qName === 'high'); } catch (e) { window.__wfxErr = String(e && e.stack || e); } }\n  function raceWarm(full) {")
    rep("  function shStep(all) {\n", "  function shStep(all) {\n    fxReady();\n")
    # tire tracks in snow, slush and mud lay over the bottom of the tires: their depth was pulled toward the eye, most of all seen low from the side
    rep("    var U = { uNow: { value: 0 }, uRain: { value: 0 } }, m = new THREE.MeshLambertMaterial({ color: 0xffffff, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });",
        "    var U = { uNow: { value: 0 }, uRain: { value: 0 }, uWh: { value: [0, 1, 2, 3].map(function () { return new THREE.Vector2(1e6, 1e6); }) } }, m = new THREE.MeshLambertMaterial({ color: 0xffffff, transparent: true, depthWrite: false, side: THREE.DoubleSide });")
    rep("sh.uniforms.uNow = U.uNow; sh.uniforms.uRain = U.uRain;", "sh.uniforms.uNow = U.uNow; sh.uniforms.uRain = U.uRain; sh.uniforms.uWh = U.uWh;")
    rep("'#include <common>\\nattribute vec3 aT; attribute vec4 aK;", "'#include <common>\\nvarying vec2 vWp9; uniform vec2 uWh[4]; attribute vec3 aT; attribute vec4 aK;")
    rep("'#include <common>\\nvarying vec3 vT; varying vec4 vK; varying float vD; uniform float uNow; uniform float uRain;", "'#include <common>\\nvarying vec2 vWp9; uniform vec2 uWh[4]; varying vec3 vT; varying vec4 vK; varying float vD; uniform float uNow; uniform float uRain;")
    rep("diffuseColor.a = al * vK.w; if (al < 0.012) discard;", "float nw9 = min(min(distance(vWp9, uWh[0]), distance(vWp9, uWh[1])), min(distance(vWp9, uWh[2]), distance(vWp9, uWh[3]))); al *= smoothstep(0.24, 0.50, nw9);       /* it starts behind the tire, never in front of it */ diffuseColor.a = al * vK.w; if (al < 0.012) discard;")
    rep("'#include <project_vertex>\\nvT = aT; vK = aK; vD = -mvPosition.z;'", "'#include <project_vertex>\\nvT = aT; vK = aK; vD = -mvPosition.z; { vec4 q9 = mvPosition; vec2 wp = position.xz; vWp9 = wp; float nw = min(min(distance(wp, uWh[0]), distance(wp, uWh[1])), min(distance(wp, uWh[2]), distance(wp, uWh[3]))); q9.xyz *= 1.0 - mix(0.004, 0.10, smoothstep(0.55, 1.10, nw)) / max(0.4, length(q9.xyz)); vec4 c9 = projectionMatrix * q9; gl_Position.z = c9.z / c9.w * gl_Position.w; }       /* judged a hand nearer to the eye so bumps do not cut it, but not beside a tire: there it would lie over the rubber */'")
    rep("return 'wxTracks2'", "return 'wxTracks3'")
    rep("var D = M.userData, A = D.A, i, lo = -1, hi = -1, wrap = false, j; D.now += dt;", "var D = M.userData, A = D.A, i, lo = -1, hi = -1, wrap = false, j; D.now += dt; for (i = 0; i < 4; i++) D.U.uWh.value[i].set(pts[i].x, pts[i].z);")
    # a car that stands still has standing wheels. Nearly stopped, the tire model lets the free wheels creep round by themselves; only the picture is corrected
    rep("vis.spinW[i] += sim.dw[i] * dt;", "var w9 = sim.dw[i]; if (w9 !== 0 && Math.abs(sim.u) < 1.5 && !(lastBits & B.THR) && Math.abs(w9) < 4) w9 = Math.abs(sim.u) < 0.15 ? 0 : sim.u / 0.381; vis.spinW[i] += w9 * dt;")
    for k in ('wheelfx', 'heat'): s, c = re.subn(k + r'\.js\?v=[0-9a-f]+', k + '.js?v=' + H('assets/tires/' + k + '.js'), s); assert c == 1
    p.write_bytes(s.encode()); print(f, 'patched')
for f in sys.argv[1:]: patch(f)
