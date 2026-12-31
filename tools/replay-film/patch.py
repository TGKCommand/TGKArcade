#!/usr/bin/env python3
"""Replays that look filmed, looks only (Jon 2026-12-30 19:37: "i want replays to always be full quality when its only 1 car. the cars look very fake and the tire marks are square and in the wheels from the outside. I need this to be cinematic,
hyper, realistic." 19:43: "this is mainly in rally"). Run on a clean page: patch.py index.html; patch.py rally.html. film.js: the camera pass. tire.js: the rally tire's shape (rally.html only). marks.js: skid marks as one ribbon."""
import sys, os, re
H = os.path.dirname(os.path.abspath(__file__)); p = sys.argv[1]; s = open(p, encoding='utf-8').read(); rally = 'TGKRallyTire = function' in s; R = lambda f: open(os.path.join(H, f), encoding='utf-8').read()
def one(a, b, n=1):
    global s
    assert s.count(a) == n, (s.count(a), a[:110]); s = s.replace(a, b)
assert 'TGKFilm' not in s
one("window.TGKCarLook = (function () {", R('film.js') + "window.TGKCarLook = (function () {")
# 1. one car: always the full sharpness, on every device and every setting
one("return Math.max(0.55, Math.min(dpr, qpr, qbud) * (state === 'menu'", "if (typeof rv !== 'undefined' && rv && !(typeof crowd !== 'undefined' && crowd)) return Math.max(0.55, Math.min(dpr, 2, Math.sqrt(3.6e6 / Math.max(1, window.innerWidth * window.innerHeight))));       /* (tools/replay-film) a replay of one car is always drawn at full sharpness */\n    return Math.max(0.55, Math.min(dpr, qpr, qbud) * (state === 'menu'")
one("    perf.ema += (ms - perf.ema) * 0.05;\n", "    if (rv && !crowd) { perf.bad = perf.good = 0; TGKFilm.pace(ms); return; }\n    perf.ema += (ms - perf.ema) * 0.05;\n")
# 2. the camera pass
one("{ renderer.render(scene, camera); if (carObj && carObj.wxC", "{ if (!filmDraw(dt)) renderer.render(scene, camera); if (carObj && carObj.wxC")
one("  function rvSwapCar(run) {", """  /* (tools/replay-film) a replay of one car, seen from outside, goes through the film camera */
  var filmSpin = [0, 0, 0, 0];
  function filmDraw(dt) { if (!rv || crowd || !carObj || state === 'menu') return false; var id = camId(); var ins = id === 'cockpit' || id === 'clear' || id === 'hood' || id === 'bumper', run = rv.paused || rv.ended || rv.seek ? 0 : RV_SPEEDS[rv.si], v = sim.u / 0.381; for (var i = 0; i < 4; i++) filmSpin[i] = sim.dw && sim.dw.length > 3 && (typeof gt3v === 'undefined' || (track && track.vehicle)) ? sim.dw[i] : v; filmWet(!ins); return TGKFilm.draw(THREE, renderer, scene, camera, { car: carObj, spin: filmSpin, speed: run, dt: dt, small: coarse, inside: ins, low: track && track.rally ? 0.12 : 0.055 }); }
  /* the car gathers the road as the replay goes on, as it did in the race (a replay used to show it as clean as it left the garage). rate: 0 to 1, how far into the run */
  function rvDirt(f, force) { if (!rv || crowd || !carObj) return; var top = track && track.rally ? 0.62 : 0.26, d = Math.max(rv.dirt0 || 0, 0.05 + top * Math.pow(C.clamp(f, 0, 1), 0.7)); if (!force && Math.abs(d - (rv.dirtN || -1)) < 0.02) return; rv.dirtN = d; dustGround(); dirtOn(d); }
  function dirtOn(d) { try { carObj.dirt = d; if (carObj.paint && carObj.paint.userData.dustU) carObj.paint.userData.dustU.uDirt.value = d; dustSkins(); } catch (e) { } }
  function rvSwapCar(run) {""")
one("run.garage && run.garage.acc && run.garage.acc.exhaust);       // the replay shows that driver's flames too", "run.garage && run.garage.acc && run.garage.acc.exhaust);       // the replay shows that driver's flames too\n    try { if (carEnv) envCar(c); } catch (eEv) { }       /* (tools/replay-film) again, now that it is the car being watched: its panels get the same smooth light as in the race */")
one("dressCar(c, run.garage, run.hex, run); if (carEnv) envCar(c);", "dressCar(c, run.garage || TGKGarage.sanitize({ v: 1, car: normCar(run.car), decals: [], customs: [], acc: {} }, function () { return true; }), run.hex, run); if (carEnv) envCar(c);       /* (a run saved without its parts wears the real stock wheels and brakes, not the plain stand-ins the car is built on) */")
one("var kb = lastBits & 0xff; if (kb !== rvCache.keys || force)", "rvDirt(f, force); var kb = lastBits & 0xff; if (kb !== rvCache.keys || force)")
one("var r = rv; rvRestoreCar(); rv = null;", "var r = rv; rvRestoreCar(); rv = null; dirtOn(carDirt); TGKFilm.end(); filmWet(false);")
# 3. wheels stand still when the replay does, and turn at its speed
one("    vis.spin += sim.u * dt / 0.381;\n", "    var dt0 = dt; if (rv) dt *= rv.paused || rv.ended || rv.seek ? 0 : RV_SPEEDS[rv.si];\n    vis.spin += sim.u * dt / 0.381;\n")
one("    else for (var i = 0; i < 4; i++) carObj.wheels[i].rotation.x = vis.spin;\n", "    else for (var i = 0; i < 4; i++) carObj.wheels[i].rotation.x = vis.spin;\n    dt = dt0;\n")
# 4. skid marks: one ribbon on the road, with the tread's grooves and soft edges
a = s.index("  Trails.prototype.addQuad = function"); b = s.index("  /** pts: array of {x,z}; amt: 0..1 per wheel", a); s = s[:a] + R('marks.js') + s[b:]
one("this.col = new Float32Array(MAXQ * V * 4);\n", "this.col = new Float32Array(MAXQ * V * 4); this.uvs = new Float32Array(MAXQ * V * 2);\n")
one("g.setAttribute('position', this.aPos); g.setAttribute('color', this.aCol);\n    g.setDrawRange(0, 0);", "this.aUv = new THREE.BufferAttribute(this.uvs, 2); this.aUv.setUsage(THREE.DynamicDrawUsage); g.setAttribute('position', this.aPos); g.setAttribute('color', this.aCol); g.setAttribute('aM', this.aUv);\n    g.setDrawRange(0, 0);")
one("    this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.renderOrder = 2;\n", """    m.onBeforeCompile = function (sh) {       /* it lies on the road (a hair nearer to the eye, so the road never cuts it), darker under the tire's ribs, broken up by the road's grain, soft at both edges */
      sh.vertexShader = 'attribute vec2 aM; varying vec2 vM;\\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\\n vM = aM; { vec4 q = mvPosition; q.xyz *= 1.0 - min(0.5, (0.035 + 0.004 * length(q.xyz)) / max(0.2, length(q.xyz))); vec4 cq = projectionMatrix * q; gl_Position.z = cq.z / cq.w * gl_Position.w; }');
      sh.fragmentShader = 'varying vec2 vM;\\nfloat mH(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }\\nfloat mN(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(mH(i), mH(i + vec2(1.0, 0.0)), f.x), mix(mH(i + vec2(0.0, 1.0)), mH(i + 1.0), f.x), f.y); }\\n' + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\\n { float x = abs(vM.x - 0.5) * 2.0, n = mN(vec2(vM.x * 5.0, vM.y * 1.3)), g = mN(vec2(vM.x * 26.0, vM.y * 60.0)), far = smoothstep(0.02, 0.12, fwidth(vM.x)), rib = mix(0.72 + 0.28 * smoothstep(0.10, 0.30, abs(fract(vM.x * 4.0) - 0.5)), 0.86, far); diffuseColor.a *= (1.0 - smoothstep(0.62, 1.0, x + (n - 0.5) * 0.22)) * rib * (0.70 + 0.42 * n) * mix(0.72 + 0.50 * g, 0.95, far) * 1.25; if (diffuseColor.a < 0.004) discard; }'); };
    m.extensions = { derivatives: true }; m.customProgramCacheKey = function () { return 'skid2'; };
    this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.renderOrder = 2;
""")
one("y: s.gy + (onRoad ? 0.075 : 0.14), dirt: !onRoad", "y: this.gy ? this.gy(pts[i].x, pts[i].z) + 0.010 : s.gy + (onRoad ? 0.052 : 0.12), dirt: !onRoad")
one("this.aPos.updateRange.offset = off;", "this.aUv.updateRange.offset = a * this.V * 2; this.aUv.updateRange.count = (b - a + 1) * this.V * 2; this.aUv.needsUpdate = true; this.aPos.updateRange.offset = off;")
one("TIRE.reset(); fxTickP = fxTickG = -1;       /* the ghost's smoke has a pool", "FX.trails.gy = function (x, z) { return glowGroundY(x, z); }; TIRE.reset(); fxTickP = fxTickG = -1;       /* the ghost's smoke has a pool")
# 6. the TV broadcast also cuts to the cockpit (Jon 2026-12-30 20:10): the third shot, then every fourth. Everything that asks for the camera is told 'cockpit' while it lasts, so it is the real cockpit view
one("function camId() { return (CAMS[camMode].rv && !rv)", "function camId() { if (rv && TV.inc && camMode === CAM_TV && !crowd) return 'cockpit'; return (CAMS[camMode].rv && !rv)")
one("    updateCar(dt, alpha); if (XM)", "    tvInc(dt); updateCar(dt, alpha); if (XM)")
one("  function tvCut(v, again) {\n", """  /** the end of a cockpit shot, at the start of a picture so everything in it agrees on the view */
  function tvInc(dt) { var ti = TV.inc; if (!ti) return; if (!rv || crowd || camMode !== CAM_TV) { TV.inc = null; return; } if (!rv.paused) ti.t += dt; if (ti.t > ti.sec || sim.rolled || sim.rb || rv.ended || rv.seek || sim.phase === 'finished') { TV.inc = null; TV.has = false; TV.shot = null; cam.init = false; cam.bl = null; } }
  function tvCut(v, again) {
    if (!again && TV.shot && rv && !crowd) { TV.sh = (TV.sh || 0) + 1; if (TV.sh % 4 === 2 && Math.hypot(sim.u, sim.v) > 8 && sim.phase === 'racing' && !sim.rolled && !sim.rb && !rv.ended) { TV.inc = { t: 0, sec: 4 + Math.random() * 1.5 }; cam.init = false; cam.bl = null; return TV.shot; } }       /* into the car: this picture still shows the old shot, the next one is the cockpit */
""")
one("    snapshot(); accum = 0; cam.init = false; cam.shake = 0; vis.pitch = vis.roll", "    TV.inc = null; snapshot(); accum = 0; cam.init = false; cam.shake = 0; vis.pitch = vis.roll")
one("camMode = CAM_TV; TV.has = false; TV.shot = null; try { camMenuPaint(); } catch (eC) { }", "camMode = CAM_TV; TV.has = false; TV.shot = null; TV.inc = null; TV.sh = 0; try { camMenuPaint(); } catch (eC) { }")
# the cockpit's shaders are made as the replay opens, not in the picture where the broadcast first cuts to the driver
one("|| !renderer || rv || crowd) return; var on = camId() === 'cockpit'", "|| !renderer || crowd) return; var on = camId() === 'cockpit'")
one("keys: -1 }; rvGoTo(rv.goTick); rvSync(); rvUi(true);\n  }", "keys: -1 }; rvGoTo(rv.goTick); rvSync(); rvUi(true); if (!crowd) try { warmOtherView(); TV.has = false; TV.shot = null; } catch (eWv) { }\n  }")
# 7. rain, replays: the road mirrors the car that is there (its own body, colors, wing and wheels), attached at the tires, in place of a worked-out dark shape
one("  function pitMirror(THREE, renderer, scene, world, car, camera) {", """  /** the car seen in the wet road: drawn once more from below the road, then laid into the wet surface. g: four points of the road under the tires, in the world. No points: off */
  var _wT = null, _wC = null, _wV = null;
  function wetMirror(THREE, renderer, scene, world, car, camera, g) {
    var U = WXU ? wxRoadR(THREE) : null; if (!U) return; if (!g) { U.uWxMo.value = 0; if (_wT) { _wT.dispose(); _wT = null; U.uWxMt.value = null; } return; }
    if (!_wC) { _wC = new THREE.PerspectiveCamera(); _wV = [0, 1, 2, 3, 4].map(function () { return new THREE.Vector3(); }); } var cv = renderer.domElement, w = Math.max(64, Math.min(720, Math.round(cv.width * 0.45))), h = Math.max(64, Math.round(w * cv.height / cv.width)); if (h > 720) { w = Math.round(w * 720 / h); h = 720; }
    if (!_wT) _wT = new THREE.WebGLRenderTarget(w, h, { minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true }); else if (_wT.width !== w || _wT.height !== h) _wT.setSize(w, h);
    var a = _wV[1].copy(g[3]).sub(g[0]), n = _wV[0].copy(g[2]).sub(g[1]).cross(a).normalize(), o = _wV[1].copy(g[0]).add(g[1]).add(g[2]).add(g[3]).multiplyScalar(0.25); if (n.y < 0) n.negate(); if (!(n.y > 0.5)) { U.uWxMo.value = 0; return; }
    var fl = function (v, pt) { return v.addScaledVector(n, -2 * (pt ? v.dot(n) - o.dot(n) : v.dot(n))); }; camera.updateMatrixWorld(); var e = camera.matrixWorld.elements;
    fl(_wC.position.setFromMatrixPosition(camera.matrixWorld), true); fl(_wV[2].set(-e[8], -e[9], -e[10]), false); fl(_wV[3].set(e[4], e[5], e[6]), false); _wC.up.copy(_wV[3]); _wC.lookAt(_wV[4].copy(_wC.position).add(_wV[2])); _wC.projectionMatrix.copy(camera.projectionMatrix); _wC.projectionMatrixInverse.copy(camera.projectionMatrixInverse); _wC.near = camera.near; _wC.far = camera.far; _wC.layers.mask = camera.layers.mask; _wC.updateMatrixWorld(); _wC.matrixWorldInverse.copy(_wC.matrixWorld).invert();
    U.uWxMm.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(_wC.projectionMatrix).multiply(_wC.matrixWorldInverse);
    var hid = [], bg = scene.background, sa = renderer.shadowMap.autoUpdate, tg = renderer.getRenderTarget(), ca = renderer.getClearAlpha(); [scene, car.group.parent].forEach(function (q) { if (q) q.children.forEach(function (k) { if (k !== car.group && k !== car.group.parent && k !== world.lights && k.visible) { hid.push(k); k.visible = false; } }); }); scene.background = null; renderer.shadowMap.autoUpdate = false; U.uWxMt.value = null;
    try { renderer.setClearAlpha(0); renderer.setRenderTarget(_wT); renderer.clear(); renderer.render(scene, _wC); } finally { renderer.setRenderTarget(tg); renderer.setClearAlpha(ca); renderer.shadowMap.autoUpdate = sa; scene.background = bg; hid.forEach(function (k) { k.visible = true; }); } U.uWxMt.value = _wT.texture; U.uWxMo.value = 1; }
  function pitMirror(THREE, renderer, scene, world, car, camera) {""")
one("return (WXU.r = { uWxCube: { value: null },", "return (WXU.r = { uWxMo: { value: 0 }, uWxMt: { value: null }, uWxMm: { value: new THREE.Matrix4() }, uWxCube: { value: null },") if "return (WXU.r = {" in s else one("WXU.r || (WXU.r = { uWxCube: { value: null },", "WXU.r || (WXU.r = { uWxMo: { value: 0 }, uWxMt: { value: null }, uWxMm: { value: new THREE.Matrix4() }, uWxCube: { value: null },")
one("uniform vec3 uWxDc; uniform float uWxRn;\\n/* the car as the road", "uniform vec3 uWxDc; uniform float uWxRn; uniform float uWxMo; uniform highp sampler2D uWxMt; uniform highp mat4 uWxMm;\\n/* the car as the road")
one("float cH = 0.0; if (uWxCar.w > 0.5 && r2D < 60.0) {", "float cH = 0.0; if (uWxMo > 0.5) { vec4 m9 = uWxMm * vec4(vWw, 1.0); vec2 u9 = m9.xy / m9.w; if (m9.w > 0.0 && u9.x > 0.0 && u9.x < 1.0 && u9.y > 0.0 && u9.y < 1.0) { vec4 a9 = vec4(0.0); float s9 = mix(0.020, 0.004, wPud), l9 = mix(1.8, 0.4, wPud); for (int i = 0; i < 5; i++) { float f9 = float(i) - 2.0; a9 += textureLod(uWxMt, u9 + vec2(f9 * s9 * 0.12, f9 * s9 * 0.5), l9) * (i == 2 ? 0.30 : (i == 1 || i == 3) ? 0.22 : 0.13); } cH = clamp(a9.a, 0.0, 1.0); mirC = mix(mirC, a9.rgb / max(0.05, a9.a) * 0.80, cH * 0.95); } } vec3 hp = vec3(0.0); if (uWxCar.w > 0.5 && r2D < 60.0) {")
one("vec3 hp = o + d * tN; float soft = mix(0.30", "hp = o + d * tN; float soft = mix(0.30")
one("if (tF > 0.0 && tF - tN > -0.6) { float tt", "if (uWxMo < 0.5 && tF > 0.0 && tF - tN > -0.6) { float tt")
one("smoothstep(0.24, 0.44, length(vec2(abs(hp.z) - 1.36, hy - 0.33)))); mirC = mix(mirC, bc, cH * 0.92);", "smoothstep(0.24, 0.44, length(vec2(abs(hp.z) - 1.36, hy - 0.33)))); if (uWxMo < 0.5) mirC = mix(mirC, bc, cH * 0.92);")
one("return { farSunBake: farSunBake,", "return { wetMirror: wetMirror, farSunBake: farSunBake,")
one("  function filmDraw(dt) {", """  var filmG = null;
  function filmWet(on) { try { var A = world && world.wx && world.wx.A; if (!on || !TGKFilm.on || !A || A.snow > 0.3 || track.rally || !carObj || !(carObj.wheels && carObj.wheels.length === 4)) { if (filmG) { filmG = null; W.wetMirror(THREE, renderer, scene, world, carObj, camera, null); } return; } if (!filmG) filmG = [0, 1, 2, 3].map(function () { return new THREE.Vector3(); }); carObj.group.updateMatrixWorld(true); var mx = world.root.scale.x < 0 ? -1 : 1; for (var i = 0; i < 4; i++) { var e = carObj.wheels[i].matrixWorld.elements; filmG[i].set(e[12], glowGroundY(e[12] * mx, e[14]), e[14]); } W.wetMirror(THREE, renderer, scene, world, carObj, camera, filmG); } catch (eFW) { window.__filmErr = String(eFW && eFW.stack || eFW); } }
  function filmDraw(dt) {""")
one("speed: run, dt: dt, small: coarse", "speed: run, dt: dt, small: coarse") if False else None
# 5. the dirt on the paint: finer specks (they read as holes up close)
one("vec3 c=floor(p*42.0), f=fract(p*42.0)-0.5;", "vec3 c=floor(p*96.0), f=fract(p*96.0)-0.5;")
if rally:
    one("if (wheel) put(m, { flat: 0.85, k: 0.9 });", "if (wheel) put(m, o.name === 'rallyTire' ? { flat: 0.30, k: 0.62 } : { flat: 0.85, k: 0.9 });")
    a = s.index("  function make(K, B, flip) { var pos = [], col = []"); b = s.index("/* (RALLY 3.3, STAFF PREVIEW ONLY) the tracks the tires leave", a); s = s[:a] + R('tire.js') + "\n" + s[b:]
open(p, 'w', encoding='utf-8').write(s); print('replay-film ok', p)
