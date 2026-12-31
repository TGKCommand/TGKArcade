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
  function filmDraw(dt) { if (!rv || crowd || !carObj || state === 'menu') return false; var id = camId(); var ins = id === 'cockpit' || id === 'clear' || id === 'hood' || id === 'bumper', run = rv.paused || rv.ended || rv.seek ? 0 : RV_SPEEDS[rv.si], v = sim.u / 0.381; for (var i = 0; i < 4; i++) filmSpin[i] = sim.dw && sim.dw.length > 3 && (typeof gt3v === 'undefined' || (track && track.vehicle)) ? sim.dw[i] : v; return TGKFilm.draw(THREE, renderer, scene, camera, { car: carObj, spin: filmSpin, speed: run, dt: dt, small: coarse, inside: ins, low: track && track.rally ? 0.12 : 0.045 }); }
  /* the car gathers the road as the replay goes on, as it did in the race (a replay used to show it as clean as it left the garage). rate: 0 to 1, how far into the run */
  function rvDirt(f, force) { if (!rv || crowd || !carObj) return; var top = track && track.rally ? 0.62 : 0.26, d = Math.max(rv.dirt0 || 0, 0.05 + top * Math.pow(C.clamp(f, 0, 1), 0.7)); if (!force && Math.abs(d - (rv.dirtN || -1)) < 0.02) return; rv.dirtN = d; dustGround(); dirtOn(d); }
  function dirtOn(d) { try { carObj.dirt = d; if (carObj.paint && carObj.paint.userData.dustU) carObj.paint.userData.dustU.uDirt.value = d; dustSkins(); } catch (e) { } }
  function rvSwapCar(run) {""")
one("run.garage && run.garage.acc && run.garage.acc.exhaust);       // the replay shows that driver's flames too", "run.garage && run.garage.acc && run.garage.acc.exhaust);       // the replay shows that driver's flames too\n    try { if (carEnv) envCar(c); } catch (eEv) { }       /* (tools/replay-film) again, now that it is the car being watched: its panels get the same smooth light as in the race */")
one("dressCar(c, run.garage, run.hex, run); if (carEnv) envCar(c);", "dressCar(c, run.garage || TGKGarage.sanitize({ v: 1, car: normCar(run.car), decals: [], customs: [], acc: {} }, function () { return true; }), run.hex, run); if (carEnv) envCar(c);       /* (a run saved without its parts wears the real stock wheels and brakes, not the plain stand-ins the car is built on) */")
one("var kb = lastBits & 0xff; if (kb !== rvCache.keys || force)", "rvDirt(f, force); var kb = lastBits & 0xff; if (kb !== rvCache.keys || force)")
one("var r = rv; rvRestoreCar(); rv = null;", "var r = rv; rvRestoreCar(); rv = null; dirtOn(carDirt); TGKFilm.end();")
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
# 5. the dirt on the paint: finer specks (they read as holes up close)
one("vec3 c=floor(p*42.0), f=fract(p*42.0)-0.5;", "vec3 c=floor(p*96.0), f=fract(p*96.0)-0.5;")
if rally:
    one("if (wheel) put(m, { flat: 0.85, k: 0.9 });", "if (wheel) put(m, o.name === 'rallyTire' ? { flat: 0.30, k: 0.62 } : { flat: 0.85, k: 0.9 });")
    a = s.index("  function make(K, B, flip) { var pos = [], col = []"); b = s.index("/* (RALLY 3.3, STAFF PREVIEW ONLY) the tracks the tires leave", a); s = s[:a] + R('tire.js') + "\n" + s[b:]
open(p, 'w', encoding='utf-8').write(s); print('replay-film ok', p)
