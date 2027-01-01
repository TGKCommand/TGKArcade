#!/usr/bin/env python3
"""patch.py <page.html> ...: puts tools/bull-bars/bar.js in a page (or replaces the copy there) and connects it: bull bars, the rally bar, and bar and roof lights that follow the headlights and light the road. Looks only."""
import sys, os, re
JS = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'bar.js'), encoding='utf8').read(); A0 = '<script id="tgkBars">\n'; A1 = '</script><!-- tgkBars -->\n'
for f in sys.argv[1:]:
    s = open(f, encoding='utf8', newline='').read()
    if A0 in s: i = s.index(A0) + len(A0); j = s.index(A1); s = s[:i] + JS + s[j:]; open(f, 'w', encoding='utf8', newline='').write(s); print(f, 'bar.js replaced'); continue
    def rep(a, b, n=1):
        global s
        if s.count(a) != n: raise SystemExit('%s: anchor %d: %s' % (f, s.count(a), a[:130]))
        s = s.replace(a, b)
    i = s.index('<script src="assets/tires/tires.js'); s = s[:i] + A0 + JS + A1 + s[i:]
    # the new bars, on every car with its own measured body
    i = s.index("      /* ---- bull bars: tubes bent to the nose's own curve"); j = s.index("    })();", i)
    s = s[:i] + "      /* ---- bull bars and the rally bar: tools/bull-bars/bar.js ---- */\n      if (a.bullbar && a.bullbar !== 'none') TGKBars.build({ THREE: THREE, kind: a.bullbar, at: at, U: U, yb: yb, SZ: SZ, io: io, group: group });\n" + s[j:]
    # catalog
    rep("winch: 'Bar + winch', skid: 'Skid plate' }", "winch: 'Bar + winch', rally: 'Rally bar + lights', skid: 'Skid plate' }")
    rep("set('bullbar:', { tube: 140, skid: 90, winch: 220 });", "set('bullbar:', { tube: 140, skid: 90, winch: 220, rally: 260 });")
    rep('    "bullbar:none": "Bull bar: None",', '    "bullbar:none": "Bull bar: None",\n    "bullbar:rally": "Bull bar: Rally bar + lights",')
    # every roof light uses the same kind of lamp
    i = s.index("    var lamp = new THREE.MeshBasicMaterial({ color: 0xfff1b8 }), darkD"); s = s[:i] + s[i:].replace("var lamp = new THREE.MeshBasicMaterial({ color: 0xfff1b8 })", "var lamp = TGKBars.mats(THREE, 'roof').core", 1)
    rep("refl9 = new THREE.MeshStandardMaterial({ color: 0xdfe4ea, roughness: 0.22, metalness: 0.55, emissive: 0xffffff, emissiveIntensity: 0.22, side: THREE.DoubleSide })", "refl9 = TGKBars.mats(THREE, 'roof').bowl")
    rep("group.remove(o); rackGrp.add(o); }); mergeByMaterial(THREE, rackGrp);", "group.remove(o); rackGrp.add(o); }); TGKBars.roofGlow(THREE, rackGrp); mergeByMaterial(THREE, rackGrp);")
    rep("    if (MERGE) mergeByMaterial(THREE, group);", "    TGKBars.roofGlow(THREE, group); if (MERGE) mergeByMaterial(THREE, group);")
    # a broken lamp goes dark
    rep("if (o.isMesh && o.material && o.material.isMeshBasicMaterial && o.material.color && o.material.color.r > 0.8) lamp = true;", "if (o.isMesh && o.material && (o.material.userData.tgkLamp || o.material.isMeshBasicMaterial && o.material.color && o.material.color.r > 0.8)) lamp = true;")
    # once per frame: on with the headlights
    rep("try { lampGlow(carObj, LS0, brT); } catch (eLG)", "try { TGKBars.tick(lampsNow() || 'day', state === 'menu', renderer.domElement.height / Math.tan((camera.fov || 60) * Math.PI / 360)); } catch (eBr) { window.__barErr = String(eBr); } try { lampGlow(carObj, LS0, brT); } catch (eLG)")
    # headlights, bar and roof lights share one switch: night, dusk, and now also fog, rain, snow and dust storms by day
    rep("lnN = !!(world && (world.mood === 'night' || world.mood === 'dusk'))", "lnN = !!lampsNow()")
    rep("  /* the small halo round a lit lamp after dark", "  /** are the headlights on? 'night', 'dusk', 'wx' (bad weather by day) or '' */\n  var LAMPWX = { mist: 1, fog: 1, rain: 1, heavyrain: 1, storm: 1, snow: 1, heavysnow: 1, blizzard: 1, duststorm: 1 };\n  function lampsNow() { if (!world) return ''; if (world.mood === 'night' || world.mood === 'dusk') return world.mood; var P = world.wx && world.wx.e && world.wx.e.plan, t = sim && sim.raceTick ? sim.raceTick / 120 : 0, k = '', i; if (P) for (i = 0; i < P.length; i++) if (!i || P[i].t <= t) k = P[i].kind; return LAMPWX[k] ? 'wx' : ''; }\n  /* the small halo round a lit lamp after dark")
    # the light on the road and on what stands beside it
    rep("U.ext.value.set(window.__noHigh ? 0 : LS.h, LS.v, 0, 0);", "U.ext.value.set(window.__noHigh ? 0 : LS.h, LS.v, auxPower(), 0);")
    rep("  function beamShaderUpdate(g, yaw, hint, dt) {", "  function auxPower() { var c = carObj, gp = c.garage && c.garage.parts, a = c.garage && c.garage.acc; if (c._auxK !== gp) { c._auxK = gp; c._auxA = a || (garage && garage.acc) || {}; } return TGKBars.power(c._auxA, c.rackInfo && c.rackInfo.parts ? Object.keys(c.rackInfo.parts) : null); }       /* the light the bar's and the roof's own lamps add to the beam */\n  function beamShaderUpdate(g, yaw, hint, dt) {")
    rep("  float nd = dot(N, normalize(-r)), fl", "  if (tgkBmX.z > 0.01) { float up = min(0.0, degrees(atan(drop, dh)) + pit); I += tgkBmX.z * exp(-up * up / 14.0) * (0.62 * exp(-az * az / 150.0) * tgkSm(4.0, 16.0, dh) / (1.0 + dh * dh / 3000.0) * (1.0 - tgkSm(85.0, 165.0, dh)) + 0.34 * exp(-az * az / 1500.0) * tgkSm(1.5, 7.0, dh) / (1.0 + dh * dh / 420.0) * (1.0 - tgkSm(40.0, 80.0, dh))); }\\n  float nd = dot(N, normalize(-r)), fl")
    rep("tgkBmX.x * 0.7 * exp(-el * el / 26.0) * exp(-az * az / 160.0))", "tgkBmX.x * 0.7 * exp(-el * el / 26.0) * exp(-az * az / 160.0) + tgkBmX.z * 0.55 * exp(-el * el / 70.0))")
    open(f, 'w', encoding='utf8', newline='').write(s); print(f, 'connected')
