"""FOUR GAMES ON ONE PAGE: index.html with Rally inside.   python3 tools/rally-one/build.py OUT.html [--staff]
Every change is a named replacement that must fit exactly once (or n times), so a change to index.html that touches one of these places stops the build instead of being lost.
Rally's side of each place is the text of rally.html. R = window.TGKOne.on: Rally is the open game."""
import re, sys, hashlib, os, subprocess
SRC = '7804655'        # index.html and rally.html to build from: the live game taken into the S2 work. OLD: the same two at the approved preview; the numbers below are its lines, found again by their text
OLD = 'e3dafb2'
git = lambda c, f: subprocess.run(['git', 'show', c + ':' + f], capture_output=True, check=True).stdout.decode('utf-8')
OUT, STAFF = sys.argv[1], '--staff' in sys.argv
rd = lambda f: open(f, encoding='utf-8', newline='').read(); stamp = lambda f: hashlib.sha256(open(f, 'rb').read()).hexdigest()[:8]; D = 'assets/rally-one/'
s, ral = git(SRC, 'index.html'), git(SRC, 'rally.html'); oldA, oldB = git(OLD, 'index.html').split('\n'), git(OLD, 'rally.html').split('\n'); ralL = set(ral.split('\n')); n_edits = 0
def rp(a, b, n=1):
    global s, n_edits; c = s.count(a); assert c == n, (c, n, a[:160]); s = s.replace(a, b); n_edits += 1
def after(a, b): rp(a, a + b)
def before(a, b): rp(a, b + a)
def rline(start, k=1):
    """the line(s) of rally.html that begin with this text"""
    i = ral.index('\n' + start) + 1; assert ral.count('\n' + start) >= 1; j = i
    for _ in range(k): j = ral.index('\n', j) + 1
    return ral[i:j - 1]
R = 'window.TGKOne.on'

# ---- the start of the page: the manager, and Rally's gearbox sound (the sound of all games is made from one text, once)
V = {D + f: stamp(D + f) for f in sorted(os.listdir(D)) if f != 'one.js'}; V['assets/world/world-light.js'] = re.search(r"world-light\.js\?v=(\w+)", s).group(1)
import json
after('<script src="assets/tires/heat.js?v=34c9cc97"></script>\n', '<script>window.__oneV=' + json.dumps(V, separators=(',', ':')) + ';</script><script src="' + D + 'one.js?v=' + stamp(D + 'one.js') + '"></script><script src="' + D + 'sound.js?v=' + V[D + 'sound.js'] + '"></script>\n')
rp("if(c&&g&&d&&g[1]==='rally'){location.replace('rally.html?rr='+c[1]+'&kind=ghost&d='+d[1]);return;}", "if(c&&g&&d&&g[1]==='rally'){window.__oneRun=[d[1],c[1],'ghost'];return;}")
after('<div class="lsTrack" id="lsTrack"></div>', re.search(r'<div id="lsRally" hidden>.*?</div>', ral).group(0))
rp('#loadScr [hidden]{display:none!important}', rline('#loadScr #lsRally'))

# ---- the world
after("  var MODES = {\n", "") if False else None
i = ral.index("  if (typeof window !== 'undefined') window.TGKTW = TWORD;"); prev = ral[ral.rindex('\n', 0, i - 1) + 1:i]; after(prev, "  if (typeof window !== 'undefined') window.TGKTW = TWORD;\n")
i = ral.index("  if (typeof window !== 'undefined') window.__surfTex = surfTex;"); prev = ral[ral.rindex('\n', 0, i - 1) + 1:i]; nxt = ral[ral.index('\n', i) + 1:]; nxt = nxt[:nxt.index('\n') + 1]
if s.count(nxt) == 1: before(nxt, "  if (typeof window !== 'undefined') window.__surfTex = surfTex;\n")
else: after(prev, "  if (typeof window !== 'undefined') window.__surfTex = surfTex;\n")
rp("    if (s.phase !== 'racing') { L.now = false; return L; }", "    if (s.phase !== 'racing' || (typeof window !== 'undefined' && window.TGKGame && window.TGKGame.noLimits(t))) { L.now = false; return L; }")
rp("if (!P || !P.kL || !KBGAP) return P;", "if (!P || !P.kL || !KBGAP || t.rally) return P;")
rp("if (window.__noCliffLift || LK(track) !== 'alps') return", "if (window.__noCliffLift || track.rw || LK(track) !== 'alps') return", 2)
rp("    var terrain = { mesh: look2 ? terrainMeshV2(", "    var RW = window.TGKGame.ownCountry(track) ? new THREE.Group() : null, terrain = { mesh: RW ? new THREE.Group() : look2 ? terrainMeshV2(")
rp("if (look2 && W2(track)) { try { w2 = w2Country(", "if (look2 && W2(track) && !RW) { try { w2 = w2Country(")
for a in ("    root.add(roadMesh(THREE, track", "    root.add(cliffSkirts(THREE, tr", "    sceneryMeshes = sceneryMeshes."): rp('\n' + a, '\n    if (!RW) ' + a.strip())
rp("    var hzG = hazardMarkers(THREE, track);", "    var hzG = RW ? new THREE.Group() : hazardMarkers(THREE, track);")
rp("    if (track.t2) root.add(t2Strip(THR", "    if (RW) { } else if (track.t2) root.add(t2Strip(THR")
rp("    if (road2On(track) && !track.t2) {", "    if (!RW && road2On(track) && !track.t2) {"); rp("    if (look2 && !track.t2 && !(typeof", "    if (!RW && look2 && !track.t2 && !(typeof")
rp("    if (kbSurf(track)) { var lowQ", "    if (RW) { } else if (kbSurf(track)) { var lowQ"); rp("\n    if (SURF3 && look2 && REAL() && !w", "\n    if (!RW && SURF3 && look2 && REAL() && !w")
rp("    var sceneryMeshes = scatter(THREE, track, terrain, pal, rng, q.scenery, root), d2on = look2 &&", "    var sceneryMeshes = RW ? [] : scatter(THREE, track, terrain, pal, rng, q.scenery, root), d2on = !RW && look2 &&")
rp("    if (CLIFF2 && track.biome === 'mou", "    if (!RW && CLIFF2 && track.biome === 'mou"); rp("    var knock = null; if (look2 && !(typeof window !== '", "    var knock = null; if (!RW && look2 && !(typeof window !== '"); rp("    if (look2 && ROCK4 && !(typeof win", "    if (!RW && look2 && ROCK4 && !(typeof win")
rp("water.meshes.forEach(function (m) { root.add(m); });", "water.meshes.forEach(function (m, wi) { if (!(RW && window.TGKGame.ownWater(track, wi))) root.add(m); });")
rp("    if (LK(track) === 'beach') { var seaY = 1e9", "    if (LK(track) === 'beach' || (RW && window.TGKGame.hasSea(track))) { var seaY = 1e9")
L = [l for l in s.split('\n') if l.startswith("    if (LK(track) === 'beach' || (RW")][0]; assert L.count(".fill(6), 1));") == 1; rp(L, L.replace(".fill(6), 1));", ".fill(6), 1)); if (RW) sea.name = window.TGKGame.seaName;"))
rp("\n    root.add(groundQuad(THREE, tra", "\n    if (!window.TGKGame.ownLines(track)) root.add(groundQuad(THREE, tra", 2)
rp("if (wheel) put(m, { flat: 0.85, k: 0.9 });", "if (wheel) put(m, window.TGKGame.wheelDirt(o) || { flat: 0.85, k: 0.9 });")
rp("  return { wetMirror: wetMirror,", "  return { glassFree: function () { if (GWX) { gwFree(GWX); GWX = null; } }, wetMirror: wetMirror,")

# ---- dust and smoke
rp("(1.0 - T.b) * 0.20 * age; float a = smoothstep(ero, ero + 0.60, t)", "(1.0 - T.b) * 0.20 * age; float a = (1.0 - uSoft * smoothstep(0.40, 0.49, length(p))) * smoothstep(ero, ero + 0.60, t)")
rp("fragmentShader: 'uniform sampler2D uMap; uniform float uLit;", "fragmentShader: 'uniform sampler2D uMap; uniform float uLit; uniform float uSoft;", 2)
rp("uMap: { value: puffTex(THREE) }, uLit: { value: 1 } };", "uMap: { value: puffTex(THREE) }, uLit: { value: 1 }, uSoft: window.TGKOne.uSoft };"); rp("uDim: { value: 1 }, uLit: { value: 1 } };", "uDim: { value: 1 }, uLit: { value: 1 }, uSoft: window.TGKOne.uSoft };")
rp("    var C0 = tint || K.c;", "    var C0 = tint || (K === KINDS.dust && window.TGKGame.dustTint()) || K.c;")
rp("dustT = track; var c = DUST_OF", "dustT = track; var c = window.TGKGame.dustFilm(track) || DUST_OF")

# ---- sound
i = ral.index("  if (typeof TGKRallyGearbox === 'function') TGKRallyGearbox("); ln = ral[i:ral.index('\n', i) + 1]; prev = ral[ral.rindex('\n', 0, i - 1) + 1:i]; nxt = ral[i + len(ln):ral.index('\n', i + len(ln)) + 1]
before(nxt, ln) if s.count(nxt) == 1 else after(prev, ln)
def words(idx, old_start, k=1):
    """a line of the sound text that only Rally's page has more in: taken from rally.html whole"""
    global s, n_edits; a = [l for l in s.split('\n') if l.startswith(old_start)]; b = [l for l in ral.split('\n') if l.startswith(old_start)]; assert len(a) == len(b) == k, (len(a), len(b), old_start)
    for x, y in zip(a, b): assert x != y; s = s.replace(x, y); n_edits += 1
import pickle, difflib
def hunk(al, bl):
    """lines al..: replaced whole by rally.html's lines (only where the other three games hear or see the same)"""
    global s, n_edits
    A, B = oldA, oldB
    for x, y in zip(al, bl): a, b = A[x - 1], B[y - 1]; assert s.count('\n' + a + '\n') == 1 and b in ralL, (x, y, s.count(a), b in ralL); s = s.replace(a + '\n', b + '\n'); n_edits += 1
def insert(after_line, bl):
    global s, n_edits
    A, B = oldA, oldB; a = A[after_line - 1]; k = after_line - 1
    ctx = '\n'.join(A[k - 2:k + 1]) + '\n'; assert s.count(ctx) == 1 and all(B[y - 1] in ralL for y in bl), (after_line, s.count(ctx)); s = s.replace(ctx, ctx + '\n'.join(B[y - 1] for y in bl) + '\n'); n_edits += 1
# lines where everything Rally's page has more is asleep without Rally (no gear box messages, no stones, no flames before the start)
for x, y, k in ((19991, 16906, 1), (19993, 16908, 4), (20020, 16935, 2), (20166, 17082, 1), (20184, 17100, 1), (20204, 17120, 1), (20233, 17150, 1), (20289, 17206, 1), (20350, 17267, 1), (21152, 18069, 1), (21162, 18079, 1), (21184, 18101, 1), (21186, 18103, 1), (23351, 20268, 1)): hunk(range(x, x + k), range(y, y + k))
insert(20155, [17071]); insert(20231, [17148])

# ---- the game: its settings, the way a course is loaded and let go
rp("PRF.attach(store, { changed:", "PRF.attach(store, { skip: window.TGKOne.skip, changed:")
rp("GND.ready = false; DEB.length = DEBR.length = 0;       /* (S2.1", "GND.ready = false; DEB.length = DEBR.length = 0; if (" + R + " || window.TGKOne.was) { window.TGKOne.was = " + R + "; if (W.glassFree) W.glassFree(); if (CX_WEB) for (var w9 in CX_WEB) if (CX_WEB[w9] && CX_WEB[w9].dispose) CX_WEB[w9].dispose(); if (window.TGKCarLook) TGKCarLook.w = null; if (window.TGKCabLook) TGKCabLook.lr = TGKCabLook.ls = null; }       /* (S2.3, Rally's stages) */       /* (S2.1")
rp("C = modeSel.mode === 'arcade' ? window.TGKCoreArcadeA : TGKCore;", "C = modeSel.mode === 'arcade' ? window.TGKCoreArcadeA : " + R + " ? window.TGKCoreRally : TGKCore;")
rp("  function tunFoot(root, t) {\n", "  function tunFoot(root, t) { if (t && t.rw) return;\n")
before("    window.__bioDress = function () {", "    if (!lite) window.TGKGame.dress(THREE, world, track, C, qName, scene, renderer, 'look');\n    if (!lite) window.TGKGame.dress(THREE, world, track, C, qName, scene, renderer, 'world');\n")
rp("if (!world || world._bio || world.homeOnly || !window.TGKBiomes", "if (!world || world._bio || world.homeOnly || (track && track.rw) || !window.TGKBiomes")
rp("|| (track && track.physics) || C !== TGKCore && !pastDate)", "|| (track && track.physics) || C !== (" + R + " ? window.TGKCoreRally : TGKCore) && !pastDate)")

# a guest's run is sent after the login, Rally's too, whether Rally is open or not
i = s.index("  function postGuestRun() {"); j = s.index("\n  }\n", i) + 5; g9 = s[i:j]; assert g9.count("'tgk.guestrun'") == 5, g9.count("'tgk.guestrun'")
rp(g9, "  function postGuestRun() { postGuest1('tgk.guestrun'); if (!" + R + ") postGuest1('rally.tgk.guestrun'); }\n" + g9.replace("function postGuestRun()", "function postGuest1(key)").replace("'tgk.guestrun'", "key"))

# ---- the view and the car on its wheels
rp("var bp = susp ? (sim.sTh || 0) : ", "var bp = susp ? (sim.sTh || 0) + RR.roadPitch() : "); rp("br = susp ? (sim.sPh || 0) * SUSP_ROLL_SIGN", "br = susp ? ((sim.sPh || 0) - RR.roadRoll()) * SUSP_ROLL_SIGN")
rp("function tunList() { return (track && track.tunnels) || []; }", "function tunList() { return (track && !track.rw && track.tunnels) || []; }"); rp("var L = (track && track.gorges) || [], q, k; BRI.k = -1;", "var L = (track && !track.rw && track.gorges) || [], q, k; BRI.k = -1;")
A, B = oldA, oldB; assert 'TV.job = { L: L, m: 0, t: 0 }' in A[25726]
rp(A[25726] + '\n', '\n'.join(B[22569:22585]) + '\n'); insert(25732, [22591])
rp("var HA = HEAD.amt;", "var HA = RR.headLean(HEAD.amt);"); rp("dt * 8); var rkB = 0.6 + 0.4 * cam.rollK, rkW = 0.4 *", "dt * 8); var ln9 = RR.leans(HEAD.amt); var rkB = ln9 ? 1 : 0.6 + 0.4 * cam.rollK, rkW = ln9 ? 0 : 0.4 *")
rp("  function snapshot() { prev.x = sim.x;", "  function snapshot() { RR.before(); prev.x = sim.x;")
rp("  function gndH(x, z, top) { ", "  function gndH(x, z, top) { if (" + R + " && window.TGKRallyGround) { var w2 = TGKRallyGround.y && TGKRallyGround.y(x, z, top); if (w2 !== null && w2 !== undefined) return w2; } ")
rp("r = [0.020 * Math.tanh(r[0] / 0.05), 0.003 * Math.tanh(r[1] / 0.02)];", "r = " + R + " ? [0.08 * Math.tanh(r[0] / 0.08), 0.022 * Math.tanh(r[1] / 0.022)] : [0.020 * Math.tanh(r[0] / 0.05), 0.003 * Math.tanh(r[1] / 0.02)];")
GX = re.search(r"var RR = window\.TGKRallyRide\((\{.*?\})\), RIDE = ", B[22900]).group(1)
before(A[26042] + '\n' if False else "  function seatWheels(car, hint, onGround, tumbling, dt, snap) {\n", """  /* a game's own way for a car to stand and ride. Rally brings one (assets/rally-one/ride.js) and its own gear box sound; for the other three games these answers change nothing */
  var NIL0 = function () { return 0; }, NO0 = function () { return false; }, RD0 = { on: false, h: 0, p: 0, r: 0 }, RR0 = { springs: NO0, holds: NO0, leans: NO0, room: null, follow: null, vfit: function () { }, vhub: null, vpose: function () { return null; }, before: function () { }, roadPitch: NIL0, roadRoll: NIL0, headLean: function (x) { return x; }, rideStep: function () { return RD0; }, rideTire: null }, RR = RR0, RRL = null, RIDE0 = null, BOX0 = { boxSound: function () { return null; }, parts: function () { } }, BOX = BOX0, BOXL = null, partsNow = null;
  function camLoad() { var v = store.get('tgk.cam2'), i; for (i = 0; i < CAMS.length; i++) if (CAMS[i].id === v) { camMode = i; return; } camMode = 0; }
  window.TGKOne.hook({
    on: function () { if (!RRL) { RRL = window.TGKRallyRide(""" + GX + """); BOXL = window.TGKRallyBox({ get ENGMAP() { return ENGMAP; }, get aud() { return aud; }, get sim() { return sim; } }); }
      TGKRallyLife.menu = function () { if (rv) { rvExit(); if (state !== 'menu') toMenu(); return true; } if (state === 'menu' || postHolding()) return false; toMenu(); return true; };
      RR = RRL; BOX = BOXL; BOX.parts(partsNow); RIDE0 = RIDE; RIDE = RRL.RIDE; window.TGKOne.was = true; if (carObj.wfit) carObj.wfit.calm = false; modeSel = null; ghostPick = null; camLoad(); },
    off: function () { try { RRL.vfit(carObj, null); } catch (e) { window.TGKOne.err.push(String(e && e.stack || e)); } RR = RR0; BOX = BOX0; RIDE.on = false; RIDE.E = null; RIDE = RIDE0; RIDE.on = false; RIDE.E = null; RIDE.L = null; RIDE.age = 0; modeSel = null; ghostPick = null; },
    gone: function () { camLoad(); } });
""")
after("  function seatWheels(car, hint, onGround, tumbling, dt, snap) {\n", "    RR.vfit(car, snap || !track ? null : track.vehicle);\n")
rp("var RM = car.wfit && car.wfit.room, over = 0, W9 = []; if (RM && track.ax", "var RM = car.wfit && car.wfit.room, over = 0, W9 = []; if (RR.holds(car)) RM = RR.room(); if (RM && track.ax")
rp("if (RM && !snap && car === carObj && RIDE.on) RM =", "if (RM && !snap && car === carObj && RIDE.on && !" + R + ") RM =")
rp("hy = h.position.y - had, hz = h.position.z + shz, x1 =", "hy = h.position.y - had, hz = RR.holds(car) ? (h.position.z + shz) * (b.scale.z || 1) : h.position.z + shz, x1 =")
rp("          var rT = (car.tireR || TIRE_R); if (!SEAT_OLD)", "          var rT = car._vr || car.tireR || TIRE_R; if (!SEAT_OLD)")
rp("up9 = car === carObj && RIDE.on ? Math.max(up9 - 0.05,", "up9 = car === carObj && RIDE.on && !" + R + " ? Math.max(up9 - 0.05,")
rp("h.userData.susOff = now; if (car.wfit) car.wfit.at(h, i, ca", "h.userData.susOff = now; if (RR.holds(car)) RR.vhub(car, h); else if (car.wfit) car.wfit.at(h, i, ca")
rp("    var o = C.groundAt(track, x, z, hint, _gT), gy = o.gy, half", "    var o = C.groundAt(track, x, z, hint, _gT), gy = o.gy + window.TGKGame.relief(track, C, o, _gS), half")
t9 = [l for l in s.split('\n') if l.startswith('    if (!s.grounded && !atRest) { if (track && track.air2 && s.aOn) {')]; assert len(t9) == 1; after(t9[0] + '\n', B[23005] + '\n'); insert(26150, [23012])       # (the line itself is newer on live: Arcade's tip, 2027-01-02)
rp("kr = 1 - Math.exp(-20 * dt);\n", "kr = 1 - Math.exp(-20 * dt); if (RR.springs() && !atRest) k = kr = RR.follow(dt);\n")
rp("else if (vis.bob > BOB_MAX) { vis.bob = BOB_MAX; if (vis.bobV > 0) vis.bobV = 0; }\n", "else if (vis.bob > BOB_MAX) { vis.bob = BOB_MAX; if (vis.bobV > 0) vis.bobV = 0; } if (RR.springs()) vis.bob = vis.bobV = 0;       /* a landing is in the springs already */\n")
hunk([26255, 26256, 26257], [23065, 23066, 23067]); rp("if (window.TGKRallyGround && TGKRallyGround.press && track.rally)", "if (" + R + " && window.TGKRallyGround && TGKRallyGround.press && track.rally)")
rp("if (carObj.wfit) carObj.wfit.calm = !atRest; var rideOn = false; try { rideOn = rideStep(", "if (carObj.wfit) carObj.wfit.calm = !atRest && !" + R + "; var rideOn = false; if (!" + R + ") try { rideOn = rideStep(")
b9 = B[23086]; assert b9.startswith("    if (!sim.rolled && !sim.rb && RR.springs() && !atRest) try {"); before("    else if (!sim.rolled && !sim.rb) try { var by4 = carObj.body.position.y;", "    else " + b9.strip() + "\n")
rp("    seatWheels(carObj, atRest ? -1 : sim.idx, atRest || (sim.grounded && !sim.rolled), sim.rolled,", "    seatWheels(carObj, atRest ? -1 : sim.idx, atRest || ((sim.grounded || (RR.springs() && !sim.rb)) && !sim.rolled), sim.rolled,")
rp("if (carObj.wfit) { for (q4 = 0; q4 < carObj.holders.length; q4++)", "if (carObj.wfit) { if (!RR.holds(carObj)) for (q4 = 0; q4 < carObj.holders.length; q4++)")
before("    if (!on6 && track && track.ax === true) calm6(carObj, dt, false);", "    if (" + R + " && RIDE.on) try { RR.rideTire(true); } catch (eRt) { window.__rtErr2 = String(eRt && eRt.stack || eRt); }\n")
rp("    if (!atRest) rideLast(dt);\n", "    if (!atRest && !" + R + ") rideLast(dt);\n")

# the race chassis under the car: Rally's own floor
rp("driftMode ? 'drift' : 'gt3'", "driftMode ? 'drift' : " + R + " ? 'rally' : 'gt3'")

# ---- race, loading screen, sound
rp("    modeLim = (modeSel && modeSel.mode === 'real' && track && track.mode === 'real') ? TGKModes.limitsNew() : null;", "    modeLim = (modeSel && modeSel.mode === 'real' && track && track.mode === 'real' && !track.rally) ? TGKModes.limitsNew() : null;")
before("    try { if (gc && !gc._lodSt) lodRebuild(gc); } catch (e) { }\n", "    if (full && " + R + ") try { if (window.__rideWarm) window.__rideWarm(carObj); } catch (eRw) { window.__rwErr = String(eRw && eRw.stack || eRw); }\n    if (full) window.TGKGame.beforeStart(THREE, world, track, C, sim, view, renderer, camera, qName, FX, glowGroundY);\n")
hunk([26462, 26463], [23281, 23282]); hunk([26502], [23321])
before(A[26526 + 1] + '\n' if s.count(A[26526 + 1] + '\n') == 1 else A[26526] + '\n', B[23422] + '\n') if False else None
insert(26601, [23423])
hunk([26675], [23498])
rp("  function applyAudioParts(acc) { ", "  function applyAudioParts(acc) { partsNow = acc; BOX.parts(acc); ")
NM = "(" + R + " ? 'Rally' : 'Realistic')"
i = 0
for start in ("ecapButtons() { var g = recapGame(), nm = { arcade: 'Arcade', real: '", "    var MS = modeSel, nm = ({ arcade: 'Arcade', real: '", "track && track.mode) ? (({ arcade: 'Arcade', real: '"): rp(start + "Realistic'", start[:-1] + NM)
rp("+ best.id + '&g=' + MS.mode + '&d='", "+ best.id + '&g=' + (" + R + " ? 'rally' : MS.mode) + '&d='")
rp("s.cdTicks + 120 * 150, job", "s.cdTicks + 120 * window.TGKGame.ghostSeconds(track), job")

# ---- smoke, dust and tracks
a = A[29046]; assert "var SF = SURF_FX[o.kind] || SURF_FX[0], loose = o.kind >= 10 && o.kind !== 13; if (loose" in a
rp("var SF = SURF_FX[o.kind] || SURF_FX[0], loose = o.kind >= 10 && o.kind !== 13; if (loose", "var SF = SURF_FX[o.kind] || SURF_FX[0]; if (window.TGKGame.ownTracks(track)) SF = window.TGKGame.groundFx(SF, o.kind, isGhost ? ghost && ghost.sim : sim, i); var loose = o.kind >= 10 && o.kind !== 13; if (loose")
rp("var SK = !SMK || loose ? SMK1", "var SK = !SMK || loose || " + R + " ? SMK1"); rp("|| SMK && m.rk >= SMK.cars ||", "|| SMK && !" + R + " && m.rk >= SMK.cars ||")
before("    if (world && world._bio) try { TGKBiomes.step(", "    window.TGKGame.worldStep(world, camera, sim, dt);\n")
insert(29204, [26025, 26026]); insert(29243, [26066])

# ---- the graphics chip taken away: Rally's way (S2.3) while Rally is open, and Rally opens again after it. The other games as they were. (The text stands twice in the page; the last one is in force)
g0 = s.rindex("  document.addEventListener('visibilitychange', function () { GPR.seen = performance.now(); });\n"); g1 = s.index("    try { L = JSON.parse(localStorage.getItem('tgk.gpureset')", g0)
s = s[:g0] + """  document.addEventListener('visibilitychange', function () { GPR.seen = performance.now(); if (document.hidden) return; GPR.back = GPR.seen; if (GPR.away) { GPR.away = false; try { if (window.TGKOne.on) gpuAway(); } catch (eA) { window.__gpuErr = String(eA); } } });
  function gpuAway() { if (GPR.busy) return false; GPR.busy = true; var n = Date.now(), L = [], again; try { L = JSON.parse(sessionStorage.getItem('tgk.gpuaway') || '[]'); } catch (e) { } if (!Array.isArray(L)) L = []; L = L.filter(function (t) { return n - t < 18e4; }); L.push(n); again = L.length <= 2; try { sessionStorage.setItem('tgk.gpuaway', JSON.stringify(L)); sessionStorage.setItem('tgk.oneback', '1'); } catch (e) { }
    var run = state === 'racing' || state === 'paused' || state === 'finishing'; try { state = 'paused'; if (aud) aud.setMuted(true); } catch (e) { } try { if (LGF.w) LGF.w.off(); } catch (e) { }
    var d = document.createElement('div'); d.id = 'gpuMsg'; d.setAttribute('role', 'alert'); d.style.cssText = 'position:fixed;inset:0;z-index:2147483000;background:#0d0f11;color:#e8eaec;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:24px;text-align:center;font:16px/1.5 system-ui,sans-serif';
    d.innerHTML = '<b style="font-size:22px">Welcome back</b><span style="max-width:460px">The graphics were cleared while you were away. ' + (again ? 'Rally is loading again.' : 'Press the button to load Rally again.') + (run ? ' This run is not counted.' : '') + '</span>'; var b = document.createElement('button'); b.type = 'button'; b.className = 'btn2'; b.textContent = 'Reload now'; b.onclick = function () { location.reload(); }; d.appendChild(b); document.body.appendChild(d); if (again) setTimeout(function () { location.reload(); }, 1500); return true; }
  function gpuLost() {
    if (window.TGKOne.on && !gpuGone && !GPR.busy) { if (document.hidden) { GPR.away = true; return true; } if (GPR.back && performance.now() - GPR.back < 4000) return gpuAway(); }
    if (gpuGone || GPR.busy || document.hidden || performance.now() - GPR.seen < 4000) return false; GPR.busy = true; if (window.TGKOne.on) try { sessionStorage.setItem('tgk.oneback', '1'); } catch (e) { } var L = [], n = Date.now(), again = true;
""" + s[g1:]; n_edits += 1

# ---- the main menu: Rally opens here
rp("var HEAD = { rally: ['Rally Daily'", "var HREAL = null, HEAD = { get real() { return " + R + " ? HEAD.rally : HREAL; }, rally: ['Rally Daily'")
i = s.index("real: ['Realistic Daily', 'Point to point. Stay on track.'"); j = s.index("]", i) + 1; arr = s[i + 6:j]; k = s.index("\n", j); tail = s[j:k]
s = s[:i] + s[j:].lstrip(', ') if False else s
rp(s[i:j], "real0: " + arr); rp("var HREAL = null, HEAD = {", "var HEAD = {"); rp("? HEAD.rally : HREAL; }", "? HEAD.rally : HEAD.real0; }")
rp("$('dpMeta').textContent = txt(['trackMeta', 'mlMeta'])", "$('dpMeta').textContent = " + R + " && window.__rlMeta ? window.__rlMeta() : txt(['trackMeta', 'mlMeta'])")
rp("var cur = counts[painted];", "var cur = counts[painted === 'real' && " + R + " ? 'rally' : painted];")
rp("      var NAMES = { arcade: 'Arcade', real: 'Realistic', drift: 'Drift' };", "      var NAMES = { arcade: 'Arcade', get real() { return " + NM + "; }, drift: 'Drift' };")
i = s.index("    var goRallyRun = function (D, id, kind) {"); j = s.index("    window.addEventListener('pageshow', function (e) { if (e.persisted)", i)
s = s[:i] + """    /* RALLY OPENS IN THIS PAGE (assets/rally-one/one.js): its files the first time only, then a change of game like the others */
    var goneSeq = 0, rallyIn = function (D) { var go = function () { return window.TGKOne.enter(RALLY.stage, RALLY.sky).then(function () { modeSel = null; driftMode = false; painted = null; lastTab = null; }); }; if (RALLY.stage || D) return go(); return api('/rest/v1/rpc/rally_state', { method: 'POST', body: {}, timeout: 4000 }).then(function (r) { rallyTake(r && r.status === 200 ? r.body : null); }).catch(function () { }).then(go); };
    var rallyMiss = function (e) { window.TGKOne.err.push(String(e && e.stack || e)); uncover(); toast('Rally could not load. Check your connection and tap it again', true); };
    var goRallyRun = function (D, id, kind) { if (state !== 'menu') return; var my = ++goneSeq; rallyCover(kind === 'ghost', 'Loading replay'); rallyIn(D).then(function () { if (my !== goneSeq) return; if (kind === 'ghost' && D === C.chicagoDate(Date.now())) window.__tgkRaceAhead('real', D, id); else if (kind === 'all' || kind === 'best') watchAllRuns('real', D, kind); else runById('real', D, id, kind); }).catch(rallyMiss); };
    var goRally = function (quick) { if (state !== 'menu') { toast('Go back to the menu first'); return; } if (window.TGKOne.on) return; var my = ++goneSeq; rallyCover(quick, 'Loading Rally Daily'); var t0 = Date.now(); rallyIn().then(function () { if (my !== goneSeq || (quick && !window.__rcv)) { window.__tgkRallyOut('home'); return; } quickGo = quick ? { m: 'real', t: Date.now(), home: 1 } : null; enterGame('real'); window.TGKOne.openMs = Date.now() - t0; }).catch(rallyMiss); };       /* (Cancel pressed meanwhile: back out again) */
    window.__tgkRallyIn = goRally;
    /* out of Rally: its race is over, its timers and loops stop, the other game or the main menu takes the stage's place, and then what it held in memory is given back */
    window.__tgkRallyOut = function (q) { if (!window.TGKOne.on || window.TGKOne.leaving) return; quickGo = null; pending = null; var g = /^game:(arcade|real|drift)$/.exec(q); if (q !== 'home') { $('demoLoadT').textContent = g ? 'Loading ' + (g[1] === 'real' ? HEAD.real0 : HEAD[g[1]])[0] : 'Loading'; loadEl.style.display = ''; }
      window.TGKOne.leave(function () { painted = null; lastTab = null; if (g) { enterGame(g[1]); return; } if ($('setMode').value === '0') $('setMode').value = 'real'; showHome(); if (q === 'lb') demoBoard('rally', 'today'); else if (q !== 'home') { var b = panel.querySelector('[data-a="' + q + '"]'); if (b) b.click(); } }); };
    (function () { var back = null, run = window.__oneRun; try { back = sessionStorage.getItem('tgk.oneback'); sessionStorage.removeItem('tgk.oneback'); } catch (e) { } if (!back && !run && !/[?&]game=rally(?:&|$)/.test(location.search)) return; var t0 = Date.now(), iv = setInterval(function () { if (Date.now() - t0 > 60000) { clearInterval(iv); return; } if (state !== 'menu' || loading || document.body.classList.contains('booting') || !$('loading').classList.contains('hidden')) return; clearInterval(iv); if (run) goRallyRun(run[0], run[1], run[2]); else goRally(false); }, 200); })();
""" + s[j:]; n_edits += 1
rp("var showHome = function () { if (state !== 'menu') {", "var showHome = function () { if (" + R + ") { if (!window.TGKOne.leaving) window.__tgkRallyOut('home'); return; } if (state !== 'menu') {")
rp("if (/^(arcade|real|drift)$/.test(m)) store.set('tgk.lastGame', m);", "if (/^(arcade|real|drift)$/.test(m)) store.set('tgk.lastGame', m);")
# the pictures of the country, shared by Rally and the others: each file once
i = s.index("<script>/* WORLD LOOK LIVE:"); j = s.index("</script>", i); w = s[i:j]; s = s[:i] + """<script>/* WORLD LOOK LIVE: the pictures of the country, loaded after the menu is up, each file once however it is asked for (Rally uses the same two). ?world=old: without them */
(function () { var on = !/[?&]world=old\\b/.test(location.search), L = TGKOne; window.__worldOn = on; if (!on) return; var done = function () { try { if (window.__bioDress && !document.body.classList.contains('racing')) window.__bioDress(); if (window.__bioPre) window.__bioPre(); } catch (e) { } };
  L.script('assets/rally-world/data.js'); L.script('assets/rally-world/data2.js'); L.script('assets/world/world-light.js', L.worldLook).then(done, function () { }); })();
""" + s[j:]; n_edits += 1
if STAFF: exec(rd('tools/rally-one/staffpart.py'))
open(OUT, 'w', encoding='utf-8', newline='').write(s); print(OUT, len(s), 'places changed:', n_edits)
