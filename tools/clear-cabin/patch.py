#!/usr/bin/env python3
"""Nothing inside the car (dust, smoke, spray, rain, snow, grass, branches), and roadside posts that break where the car touches them. Looks only, every game. python3 -B tools/clear-cabin/patch.py (safe to run twice)"""
import os, hashlib, re
here = os.path.dirname(os.path.abspath(__file__)); rd = lambda p: open(p, encoding='utf8', newline='').read(); CJ, KJ = rd(here + '/cabin.js'), rd(here + '/knock.js')
def wr(p, s): open(p, 'w', encoding='utf8', newline='').write(s)
def once(s, a, b, p):
    if b in s: return s
    assert s.count(a) == 1, (p, s.count(a), a[:90]); return s.replace(a, b)
def leaves(w, n):
    for m in ('plM', 'brM'): w = once(w, m + ".onBeforeCompile = function (sh) { sh.uniforms.uW = S.uW;", m + ".onBeforeCompile = function (sh) { if (window.TGKCab) TGKCab.leaves(sh); sh.uniforms.uW = S.uW;", n)
    return w
W = 'assets/rally/world.js'; w = rd(W)
w = leaves(once(w, "S.o.renderOrder = 3.95; world.root.add(S.o); }", "S.o.renderOrder = 3.95; if (window.TGKCab) TGKCab.puffs(S.o); world.root.add(S.o); }", W), W)
wr(W, w); ST = hashlib.sha256(w.encode()).hexdigest()[:8]
V = 'assets/world/world-light.js'; v = leaves(rd(V), V); wr(V, v); SV = hashlib.sha256(v.encode()).hexdigest()[:8]
for p in ('index.html', 'rally.html'):
    s = rd(p); A, Z = '<script id="tgkCab">\n', '</script><!--/tgkCab-->'
    if A in s: i = s.index(A); s = s[:i + len(A)] + CJ + s[s.index(Z, i):]
    else:
        three = '<script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"></script>'; assert s.count(three) == 1; s = s.replace(three, three + '\n' + A + CJ + Z)
    A, Z = '  /* POSTS, SIGNS AND STAKES MEET THE CAR (tools/clear-cabin)', '  /* (end of clear-cabin knock) */\n'
    if A in s: i = s.index(A); s = s[:i] + KJ + s[s.index(Z, i) + len(Z):]
    else: s = once(s, "  function knockFx(list) {\n", KJ + "  function knockFx(list) {\n", p)
    for a, b in (
        ("this.mesh.renderOrder = 3.9;       /* (after", "this.mesh.renderOrder = 3.9; if (window.TGKCab) TGKCab.puffs(this.mesh);       /* (after"),
        ("this.mesh.renderOrder = 4; parent.add(this.mesh); this.geo = g;", "this.mesh.renderOrder = 4; if (window.TGKCab) TGKCab.puffs(this.mesh); parent.add(this.mesh); this.geo = g;"),
        ("m.renderOrder = 6; m.name = 'fall3';", "m.renderOrder = 6; if (window.TGKCab) TGKCab.puffs(m); m.name = 'fall3';"),
        ("m.renderOrder = 6; m.visible = false; m.userData.U = U; return m; }\n  /* the front of a dust storm", "m.renderOrder = 6; if (window.TGKCab) TGKCab.puffs(m); m.visible = false; m.userData.U = U; return m; }\n  /* the front of a dust storm"),
        ("o.renderOrder = 6; o.name = 'wxRoost';", "o.renderOrder = 6; if (window.TGKCab) TGKCab.puffs(o); o.name = 'wxRoost';"),
        ("m.renderOrder = 6; m.name = 'rain3';", "m.renderOrder = 6; if (window.TGKCab) TGKCab.drops(m, 'w + uCam'); m.name = 'rain3';"),
        ("mat.onBeforeCompile = function (sh) { if (prev) prev.apply(this, arguments);\n      sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', 'vec4 lfT", "mat.onBeforeCompile = function (sh) { if (prev) prev.apply(this, arguments); if (window.TGKCab) TGKCab.leaves(sh);\n      sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', 'vec4 lfT"),
        ("var kh = W.knockDecor(world, sim.x, sim.z, knockPx, knockPz); knockPx = sim.x; knockPz = sim.z; if (kh) knockFx(kh); } else knockPx = NaN;", "var kh = knockNow(dt); if (kh) knockFx(kh); } else KNK.p = null;"),
        ("W.resetKnock(world);", "KNK.L.length = 0; KNK.p = null; W.resetKnock(world);"),
        ("    debrisUpdate(dt); try { caveFound4();", "    if (window.TGKCab) TGKCab.tick(carObj, renderer.domElement.height, state !== 'menu'); debrisUpdate(dt); try { caveFound4();"),
        ("    cam.shake = Math.min(3, cam.shake + 0.12 * list.length); if (!FX) return;", "    cam.shake = Math.min(3, cam.shake + 0.12 * list.length); try { var kn9 = list[0], kl9 = (kn9.x - sim.x) * Math.cos(sim.yaw) - (kn9.z - sim.z) * Math.sin(sim.yaw); if (aud && aud.event) aud.event('crash', 2 + Math.min(4, Math.hypot(sim.u, sim.v) * 0.09), undefined, { kind: 'tree', pan: Math.max(-1, Math.min(1, -kl9)) }); } catch (eKn) { } if (!FX) return;"),
    ): s = once(s, a, b, p)
    if p == 'rally.html': s = re.sub(r'assets/rally/world\.js\?v=[0-9a-f]{8}', 'assets/rally/world.js?v=' + ST, s)
    if p == 'index.html': s, k = re.subn(r'assets/world/world-light\.js\?v=[0-9a-f]{8}', 'assets/world/world-light.js?v=' + SV, s); assert k == 1
    wr(p, s); print(p, 'ok')
