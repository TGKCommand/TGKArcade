#!/usr/bin/env python3
"""THE CAR LOOK (looks only): paint that mirrors the sky, body metal, joined light bars, even hoods, finer rain beads, road dirt low on the body. Puts car.js and the lines that call it into a game page.
index.html has it since 29 Dec 2026; tools/rally-live/build_rally_page.py calls dress() for Rally. After a change to car.js run: python3 tools/car-look/patch.py (it swaps the script inside index.html), then the Rally and staff builds. ?paint=old shows the old look.
Wheels, tires and brakes are not touched here: see tools/brakes."""
import pathlib, re, sys
H = pathlib.Path(__file__).resolve().parent; sys.path.insert(0, str(H)); A, Z = '<script>/*CARLOOK-BEGIN*/', '/*CARLOOK-END*/</script>'
def script(cab=False): return A + "if (window.__carOld === undefined) window.__carOld = /[?&]paint=old\\b/.test(location.search);\n" + (H / 'car.js').read_text(encoding='utf-8') + ((H / 'cabin.js').read_text(encoding='utf-8') if cab else '') + Z
def dress(p, cab=True):       # cab: also the inside of the car: light, glass, driver (cabin.js) and dash (dash.py). In every game since Jon's "Push to live game", 29 Dec 2026
    if A in p: i = p.index(A); q = p[:i] + script(cab) + p[p.index(Z, i) + len(Z):]; return cabin(q) if cab else q
    def one(a, b):
        nonlocal p
        assert p.count(a) == 1, (p.count(a), a[:140]); p = p.replace(a, b, 1)
    one("(Array.isArray(o.material) ? o.material : [o.material]).forEach(function (m) { if (!m || !m.isMeshStandardMaterial) return; var ei = m.isMeshPhysicalMaterial ? 0.8", "(Array.isArray(o.material) ? o.material : [o.material]).forEach(function (m) { if (!m || !m.isMeshStandardMaterial) return; if (window.TGKCarLook) { TGKCarLook.wrap(THREE, m); if (c === carObj && m.isMeshPhysicalMaterial) try { TGKCarLook.panels(o.geometry); } catch (ePn) { window.__pnErr = String(ePn); } } var ei = m.isMeshPhysicalMaterial ? 0.8")
    one("vec3 c = textureCube(t, n).rgb; float l = max(c.r, max(c.g, c.b)); c *=", "vec3 c = textureCube(t, n).rgb; float l = max(c.r, max(c.g, c.b)); vec3 c9 = c * (n.y > 0.0 ? 1.12 : mix(0.62, 0.34, smoothstep(0.0, -0.45, n.y))) + c * 1.1 * pow(l, 7.0); c *=")
    one("c = pow(c, vec3(1.18)) * gain;", "c = pow(c, vec3(1.18)) * gain; if (cNew > 0.5) c = pow(c9, vec3(1.22)) * gain;")
    one("uniform float gain; void main(){ vec3 n = normalize(d);", "uniform float gain; uniform float cNew; void main(){ vec3 n = normalize(d);")
    one("gar: { value: 0 }, gain: { value: 1 } }", "gar: { value: 0 }, gain: { value: 1 }, cNew: { value: window.TGKCarLook && TGKCarLook.on ? 1 : 0 } }")
    one("  function updateFx(dt) {\n", "  function updateFx(dt) {\n    if (window.TGKCarLook && carObj && carObj.group) TGKCarLook.step(THREE, world, carObj.group.position.y, carObj);\n")
    # road dirt: a little film from the road itself on every lap, low down and behind the wheels first; the thin film over the whole car only comes with real dirt from driving off the road
    one("carDirt = Math.min(1, carDirt + dt * (sim.offroad || 0) * 0.028 * Math.min(1, au / 20));", "carDirt = Math.min(1, carDirt + dt * (sim.offroad || 0) * 0.028 * Math.min(1, au / 20)); if (!window.__carOld && carDirt < 0.42 && !(sim.offroad > 0.2)) carDirt += dt * 0.0036 * Math.min(1, au / 30);")
    one("' float d=0.10+0.70*pow(1.0-t,2.4)+0.95*fn", "(window.__carOld ? '' : ' float ltop=smoothstep(0.18,0.75,amt);\\n') + (window.__carOld ? ' float d=0.10' : ' float d=0.10*ltop') + (window.__carOld ? '+0.70*pow(1.0-t,2.4)' : '+mix(1.35*pow(1.0-t,5.0),0.70*pow(1.0-t,2.4),ltop)') + (window.__carOld ? '+0.95*fn' : '+1.45*fn') + '")
    one("+0.24*smoothstep(0.6,0.95,n.y)+0.10*smoothstep(0.5,0.9,n.z); d*=", "' + (window.__carOld ? '+0.24' : '+(0.03+0.21*ltop)') + '*smoothstep(0.6,0.95,n.y)+0.10*smoothstep(0.5,0.9,n.z); d*=")
    # the livery's own faint glow follows what lies on it: it used to shine through dirt
    one("totalEmissiveRadiance += wrC.rgb * 0.20;", "totalEmissiveRadiance += ' + (window.__carOld ? 'wrC.rgb' : 'min(wrC.rgb, diffuseColor.rgb * wrC.a)') + ' * 0.20;")
    # rain on the paint: beads the size of real ones (they were up to 3 cm across)
    for x, y, z in (("wxDrop(qr * ", "27.0", "50.0"), ("wxDrop(qr * ", "71.0", "125.0"), ("wxHt = wxBd * ", "0.0052", "0.0030")): one(x + y, x + "' + (window.__carOld ? '" + y + "' : '" + z + "') + '")
    i = p.index('/* TGK DAILY RACE - simulation core'); i = p.rindex('<script', 0, i); q = p[:i] + script(cab) + p[i:]; return cabin(q) if cab else q
def cabin(p):
    """the light inside the car (cabin.js), clear glass from the driver's seat and the driver's small movements"""
    if 'TGKCabLook.step(' in p[p.index(Z):]: return p
    def one(a, b):
        nonlocal p
        if p.count(b) == 1: return       # Rally copies its driver and cabin lines from index.html, so part of this is there already
        assert p.count(a) == 1, (p.count(a), a[:140]); p = p.replace(a, b, 1)
    one("if (window.TGKCarLook && carObj && carObj.group) TGKCarLook.step(THREE, world, carObj.group.position.y, carObj);", "if (window.TGKCarLook && carObj && carObj.group) { TGKCarLook.step(THREE, world, carObj.group.position.y, carObj); if (window.TGKCabLook) try { TGKCabLook.step(THREE, carObj, camera); } catch (eCb) { window.__cbErr = String(eCb); } }")
    one("dvr.update(dvr.wa, dvr.lat || 0, dvr.ba); }", "if (dvr._cbY && window.TGKCabLook) { dvr.head.position.y -= dvr._cbY; dvr.head.rotation.x -= dvr._cbX; dvr.head.position.z -= dvr._cbZ; dvr._cbY = dvr._cbX = dvr._cbZ = 0; } dvr.update(dvr.wa, dvr.lat || 0, dvr.ba); if (window.TGKCabLook) try { TGKCabLook.driver(dvr, sim, dt, state !== 'menu'); } catch (eDv) { window.__cbErr = String(eDv); } }")
    one("root.userData.eye = [xd, eyeY, eyeZ]; root.userData.gt3 = true;", "root.userData.eye = [xd, eyeY, eyeZ]; root.userData.dims = m; root.userData.gt3 = true;")
    import dash; p = dash.add(p)
    one("tube(AB(-1), AB(1));", "if (m.lite || !window.TGKCabLook || !TGKCabLook.on) tube(AB(-1), AB(1));")       # the cage's dash bar runs inside the dash: it cut across the race screen
    # from the driver's seat glass is clear: it used to take a third of the light away. Bought window film still darkens it
    one("tgkLamp > 0.5 ? 0.0 : (tgkWs > 0.5 ? tgkTintW : tgkTintA)); gl_FragColor = vec4( outgoingLight, gA );'); };", "tgkLamp > 0.5 ? 0.0 : (tgkWs > 0.5 ? tgkTintW : tgkTintA)); if (cbIn > 0.5 && tgkLamp < 0.5) { float t9 = tgkWs > 0.5 ? tgkTintW : tgkTintA; gA = mix(mix(0.055, 0.30, gF), 1.0, t9); } else if (cbNew > 0.5 && tgkLamp < 0.5) { float t9 = tgkWs > 0.5 ? tgkTintW : tgkTintA; gA = mix(mix(0.17, 0.86, gF), 1.0, t9); } gl_FragColor = vec4( outgoingLight, gA );'); sh.uniforms.cbIn = window.TGKCabLook ? TGKCabLook.inside : { value: 0 }; sh.uniforms.cbNew = { value: window.TGKCabLook && TGKCabLook.on ? 1 : 0 }; sh.fragmentShader = 'uniform float cbIn; uniform float cbNew;\\n' + sh.fragmentShader; };")
    return p
def core(s): return [m for m in re.findall(r'<script[^>]*>([\s\S]*?)</script>', s) if 'TGK DAILY RACE - simulation core' in m], s[s.index('/*TGKMODES-BEGIN*/'):s.index('/*TGKMODES-END*/')]
if __name__ == '__main__':
    I = H.parents[1] / 'index.html'; a = I.read_text(encoding='utf-8'); b = dress(a); assert core(a) == core(b), 'the simulation or modes code changed'; I.write_text(b, encoding='utf-8'); print('index.html', len(a), '->', len(b))
