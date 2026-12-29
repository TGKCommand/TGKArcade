#!/usr/bin/env python3
"""Builds staff-biomes.html (staff review page) from index.html: the biomes of Realistic and Drift with the new look.
Looks only: road, ground shape and everything solid come from the game's own code, untouched. Practice only: the page keeps its own storage and cannot reach the server.
Run from the repo root: python3 tools/modes-world/build.py"""
import re, json, pathlib
R = pathlib.Path(__file__).resolve().parents[2]; H = R / 'tools/modes-world'; rd = lambda n: (H / n).read_text(encoding='utf-8')
p = (R / 'index.html').read_text(encoding='utf-8')
def one(a, b, first=False):
    global p
    n = p.count(a); assert n == 1 or (first and n > 0), (n, a[:140]); p = p.replace(a, b, 1)
one('<head><script>window.__TGK_DEMO=true;', '<head>' + rd('head.html').strip() + '<script>window.__TGK_DEMO=true;')
one("    else { track = C.generateTrack(raceDate, (hintAttempt || dsalt)", "    else if (window.__stMode === 'real' && !pastDate) { C = TGKCore; W.setCore(C); track = TGKModes.course(C, window.__stMode, raceDate, 'env1ab', 0); if (!track) throw new Error('staff course'); track.pageSalt = null; track.sig += '.bio'; }\n    else { track = C.generateTrack(raceDate, (hintAttempt || dsalt)")
one("scene.fog = new THREE.Fog(world.pal.fog, world.fogNear || 120, q.fogFar * (world.fogMul || 1));\n", "scene.fog = new THREE.Fog(world.pal.fog, world.fogNear || 120, q.fogFar * (world.fogMul || 1));\n    if (!lite && window.TGKBiomes && !window.__bioOff) try { TGKBiomes.dress(THREE, world, track, C, qName, scene, renderer); } catch (eBi) { window.__bioErr = String(eBi && eBi.stack || eBi); console.error('biomes', eBi); }\n")
one("  var driftMode = false, driftLast = 0;", "  var driftMode = window.__stMode === 'drift', driftLast = 0;")
one("    var pal = PALETTE[LK(track)], look2 = q.look === 2; LOOKV2 = look2;", "    if (window.__stWx !== 'day') track.wxNo = true; var pal = PALETTE[LK(track)], look2 = q.look === 2; LOOKV2 = look2;")
one("  function updateFx(dt) {\n", "  function updateFx(dt) {\n    if (world && world._bio) try { TGKBiomes.step(world, camera, sim, dt); } catch (eBs) { window.__bioErr = window.__bioErr || String(eBs && eBs.stack || eBs); }\n")
w = (R / 'tools/rally-world/rally_world.js').read_text(encoding='utf-8')
def cut(a, b, src=w):
    assert src.count(a) == 1 and src.count(b) >= 1, (src.count(a), a[:80]); i = src.index(a); return src[i:src.index(b, i)]
bio = rd('biomes.js')
helpers = cut("  var B = 'assets/rally-world/'", "  api.preload = ").replace(', CO = window.TGKRWCountries, api = { info: {} };', ';') + cut("  function b64(s, C)", "  /* the eight grounds in one") + cut("  var CAM = '#define camAt", "  api.build = ")
far = cut("    var farTx = pic(T, CY.trees, 4)", "    /* TREE SHADOWS, painted once.")
near = cut("    /* near trees: a trunk and its branches", "    var t3 = performance.now();")
def r1(s, a, b):
    assert s.count(a) == 1, (s.count(a), a[:80]); return s.replace(a, b)
near = r1(near, "attribute float iB; uniform float uT;", "attribute float iB; attribute float iT; uniform float uT;")          # the trunk as thick as what the car hits
near = r1(near, "vC = aC.x * iB; ", "vC = aC.x * iB; if (iT > 0.0 && aC.y < 0.0001) transformed.xz += normalize(normal.xz + vec2(1e-4)) * iT * (1.0 - 0.9 * smoothstep(0.0, 9.0, position.y)); ")
near = r1(near, "g.setAttribute('iB', new T.InstancedBufferAttribute(new Float32Array(MAXN), 1));", "g.setAttribute('iB', new T.InstancedBufferAttribute(new Float32Array(MAXN), 1)); g.setAttribute('iT', new T.InstancedBufferAttribute(new Float32Array(MAXN), 1));")
near = r1(near, "return 'rwNear5' + K0;", "return 'bioNear1' + K0;")
plm = cut("    var plTx = pic(T, CY.pl, 4)", "    var pq = [], pi2")
plm = r1(plm, "uniform float uT; uniform float uF; varying float vC; varying float vFp;", "uniform float uT; uniform float uF; uniform vec3 uCarP; varying float vC; varying float vFp;")          # plants lie down under the car
plm = r1(plm, "float h = position.y * sz.y;", "float h = position.y * sz.y * mix(0.28, 1.0, smoothstep(0.9, 2.0, length(iP.xz - uCarP.xz)));")
plm = r1(plm, "sh.uniforms.uT = S.uT;", "sh.uniforms.uT = S.uT; sh.uniforms.uCarP = S.uCarP;")
plm = r1(plm, "return 'rwPlants3'", "return 'bioPlants1'")
for k, v in (('HELPERS', helpers), ('FAR', far), ('NEAR', near), ('PLANTM', plm)): bio = r1(bio, '/*@%s*/' % k, v)
one("  function drawnH(track, x, z) {", "  window.__bioX = { LK: LK, snow: function () { return WXU ? WXU.g.value.y : 0; }, drawnH: function (t, x, z) { return drawnH(t, x, z); }, caveNear: function (t, x, z, r) { return caveNear(t, x, z, r); }, gorgeZone: gorgeZone, standKeep: function (x, z) { return standKeep(x, z); }, field: function (x, z) { return w2Field(x, z); }, runoff: function (t, sd, i) { var S = t.surf; if (!S) return 0; var A = sd > 0 ? S.roL : S.roR; return A && (A[i] === 1 || A[i] === 3) ? 9.6 : 0; } };\n  function drawnH(track, x, z) {")
one("  function richProp(THREE, name, lod, opt) {", "  function richProp(THREE, name, lod, opt) { var g9 = richProp0(THREE, name, lod, opt); if (g9 && g9.attributes) g9.attributes.position._rp = name; return g9; }\n  function richProp0(THREE, name, lod, opt) {")
one("  function vegProp(THREE, name, seed) {", "  function vegProp(THREE, name, seed) { var g9 = vegProp0(THREE, name, seed); if (g9 && g9.attributes) g9.attributes.position._rp = name; return g9; }\n  function vegProp0(THREE, name, seed) {")
look = (R / 'tools/world-look/look.js').read_text(encoding='utf-8').replace('/*@SKIES*/', json.dumps({k: {a: b for a, b in v.items() if a != 'kb'} for k, v in json.loads((R / 'tools/world-look/skies.json').read_text()).items() if not k.startswith('r_')}))
# ---- how the cars answer the light (tools/car-look), a switch on this page ----
one("(Array.isArray(o.material) ? o.material : [o.material]).forEach(function (m) { if (!m || !m.isMeshStandardMaterial) return; var ei = m.isMeshPhysicalMaterial ? 0.8", "(Array.isArray(o.material) ? o.material : [o.material]).forEach(function (m) { if (!m || !m.isMeshStandardMaterial) return; if (window.TGKCarLook) { TGKCarLook.wrap(THREE, m); if (m.isMeshPhysicalMaterial) try { TGKCarLook.panels(o.geometry); } catch (ePn) { window.__pnErr = String(ePn); } } var ei = m.isMeshPhysicalMaterial ? 0.8")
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
js = '<script src="assets/rally-world/data.js"></script><script src="assets/rally-world/data2.js"></script><script>' + look + '</script><script>' + bio + '</script><script>' + (R / 'tools/car-look/car.js').read_text(encoding='utf-8') + '</script>'
i = p.index('/* TGK DAILY RACE - simulation core'); i = p.rindex('<script', 0, i); p = p[:i] + js + p[i:]
i = p.rfind('</body>'); p = p[:i] + rd('panel.html') + p[i:]
(R / 'staff-biomes.html').write_text(p, encoding='utf-8'); print('wrote staff-biomes.html', len(p))
