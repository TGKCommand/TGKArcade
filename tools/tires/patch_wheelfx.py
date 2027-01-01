"""WHEELS AND THE GROUND (31 Dec 2026, Jon: "Build them"): contact under the tires, smear at speed, rubber that wears the ground, a dark space behind the spokes. Looks only. Run once on index.html and rally.html."""
import hashlib,pathlib,sys
def patch(f):
    p = pathlib.Path(f); s = p.read_bytes().decode()
    def rep(a, b):
        nonlocal s
        assert s.count(a) == 1, (f, s.count(a), a[:90]); s = s.replace(a, b)
    h = hashlib.sha256(pathlib.Path('assets/tires/wheelfx.js').read_bytes()).hexdigest()[:8]
    i = s.index('\n', s.index('assets/tires/tires.js?v=')); s = s[:i + 1] + '<script src="assets/tires/wheelfx.js?v=%s"></script>\n' % h + s[i + 1:]
    # the shader: what lies on the rubber, the turning tire, the space behind the spokes
    rep("float trSp = 1.0; float trAo = 1.0;\\nvoid trFace(", "float trSp = 1.0; float trAo = 1.0; uniform vec4 trG; uniform float trWt;\\nvoid trFace(")
    rep("float kd = floor(vWd.x + 0.5) - 1.0, q = vWd.y,", "float kd = floor(vWd.x + 0.5) - 1.0, fast = step(3.5, kd); kd -= 4.0 * fast; float q = vWd.y,")
    rep("dist = length(vViewPosition), fd = 1.0 - smoothstep(7.0, 16.0, dist);\\n  float ds", "dist = length(vViewPosition), fd = (1.0 - smoothstep(7.0, 16.0, dist)) * (1.0 - 0.94 * fast); ax += fast * 0.22;\\n  float cov = 0.0, ds")
    rep("trSp = 0.50 * trAo;\\n", "trSp = 0.50 * trAo; cov = trG.a * clamp(0.30 + 0.55 * deep + 0.55 * (1.0 - run) + 0.5 * (ds - 0.5), 0.0, 1.0);\\n")
    rep("rg = mix(rg, 0.72, h.g); } } }", "rg = mix(rg, 0.72, h.g); } cov = trG.a * clamp(0.18 + 0.75 * v * v + 0.30 * low - 0.25 * up + 1.1 * (ds - 0.5), 0.0, 1.0); }\\n  c = mix(c, trG.rgb * (0.80 + 0.40 * ds), cov); rg = mix(rg, 0.95, cov); trSp *= 1.0 - 0.7 * cov;       /* dust, mud or snow: thick in the grooves and up the shoulder, thin on the lettering */\\n  c *= 1.0 - 0.20 * trWt; rg = mix(rg, 0.24, 0.80 * trWt * (1.0 - 0.6 * cov)); trSp = mix(trSp, 1.15, 0.85 * trWt * trAo); }")
    rep("if (k > 0.5 && k < 4.5) { trFace(c, rg); return; }", "if (k > 0.5 && k < 8.5) { trFace(c, rg); return; } if (abs(vWm.x - 0.9) < 0.005 && abs(vWm.y - 0.1) < 0.005) { c = vec3(0.0035); rg = 0.97; trSp = 0.04; trAo = 0.10; return; }")
    rep("sh.uniforms.trW = { value: TRX.wall }; }", "sh.uniforms.trW = { value: TRX.wall }; sh.uniforms.trG = TRU.g; sh.uniforms.trWt = TRU.w; }")
    rep("TGKTireOn() : null; wheelMat.onBeforeCompile", "TGKTireOn() : null, TRU = wheelMat.userData.trG = { g: { value: new THREE.Vector4() }, w: { value: 0 } }; wheelMat.onBeforeCompile")
    rep("(TRX ? 'r' : '')", "(TRX ? 'r2' : '')")
    a = "    else for (var i = 0; i < 4; i++) carObj.wheels[i].rotation.x = vis.spin;\n    dt = dt0;"
    rep(a, a + """
    if (window.TGKWheelFX && track && carObj.wheels.length === 4) {       /* contact under the tires, smear at speed, what lies on the rubber (assets/tires/wheelfx.js) */
      var mnu = state === 'menu', mx9 = world.root && world.root.scale.x < 0 ? -1 : 1, rt9 = rv ? RV_SPEEDS[rv.si] : 1; carObj.group.updateMatrixWorld(true);
      TGKWheelFX.tick({ T: THREE, scene: scene, car: carObj, sim: sim, track: track, world: world, view: view, dt: dt, menu: mnu, still: mnu || !!sim.rolled || !!(rv && window.TGKFilm && TGKFilm.on), paused: !!(rv && (rv.paused || rv.ended || rv.seek)), reset: mnu || sim.phase === 'countdown', hide: mnu && !!world.pit || !!sim.rolled || camId() === 'cockpit' && !rv,
        rate: [0, 1, 2, 3].map(function (i) { return (gt3v && sim.dw ? sim.dw[i] : sim.u / 0.381) * rt9; }), gy: function (x, z) { return glowGroundY(x * mx9, z, sim.idx, true); }, at: function (x, z) { var g9 = C.groundAt(track, x * mx9, z, sim.idx, {}); return g9 ? { s: g9.s, lat: g9.lat, off: Math.abs(g9.lat) > track.width / 2 + 0.2 } : null; } }); }""")
    p.write_bytes(s.encode()); print(f, 'patched')
for f in sys.argv[1:]: patch(f)
