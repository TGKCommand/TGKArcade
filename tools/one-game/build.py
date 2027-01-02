#!/usr/bin/env python3
"""ONE GAME (S3, staff preview). Makes staff-one.html from index.html: the main game with Rally as a guest in it, no second page.
   python3 tools/one-game/build.py            staff-one.html (sealed: nothing is saved or sent) and assets/one/*
   python3 tools/one-game/build.py --open X   the same page without the seal, as X, for the tests only (never put online)
index.html, rally.html and every live file stay as they are. Rally's engine and stages are loaded from assets/rally, byte for byte."""
import os, re, sys, json, hashlib
R = os.path.abspath(os.path.join(os.path.dirname(__file__), '../..')); os.chdir(R)
rd = lambda f: open(f, encoding='utf-8', newline='').read(); sha = lambda f: hashlib.sha256(open(f, 'rb').read()).hexdigest()[:8]
s = rd('index.html'); A = s.split('\n'); B = rd('rally.html').split('\n')
def rep(a, b, n=1):
    global s
    if s.count(a) != n: sys.exit('STOP: %d x (want %d) %s' % (s.count(a), n, a[:150]))
    s = s.replace(a, b)
def cut(i, j=None):  # the text of lines i..j of index.html
    return '\n'.join(A[i - 1:(j or i)])
def ral(i, j=None): return '\n'.join(B[i - 1:(j or i)])
def both(i, j, k, l, test='RLY'):  # lines i..j of the main game, and lines k..l of Rally's page in their place while Rally is in
    rep(cut(i, j), '    if (%s) {\n%s\n    } else {\n%s\n    }' % (test, ral(k, l), cut(i, j)))

# ---------------- 1. the answers to the shared code when Rally is not in ----------------
GUEST0 = """<script>/* ONE GAME: where a game may have its own way, the shared code asks TGKGame. This is the answer of Arcade, Realistic and Drift: nothing of its own. Rally brings its own answers (assets/rally/connect.js) while it is in */
window.TGKGame = window.TGKGameMain = (function () { var F = function () { return false; }, N = function () { }, Z = function () { return null; }; return { on: false, noLimits: F, ghostSeconds: function () { return 150; }, coverShown: N, coverFrom: function () { return 0.04; }, courseShown: N, ownCountry: F, ownWater: F, hasSea: F, seaName: '', ownLines: F, dress: N, relief: function () { return 0; }, worldStep: N, dustTint: Z, dustFilm: Z, wheelDirt: Z, groundFx: function (SF) { return SF; }, ownTracks: F, launchFlames: F, beforeStart: N, wipe: N, liveStep: N }; })();
/* files are asked for once, whoever asks first */
window.__oneLoad = (function () { var M = {}; return function (u) { var k = u.split('?')[0]; return M[k] || (M[k] = new Promise(function (ok, no) { var e = document.createElement('script'); e.src = u; e.onload = ok; e.onerror = function () { delete M[k]; e.remove(); no(new Error(k)); }; document.head.appendChild(e); })); }; })();</script>
<script src="assets/rally/sound.js?v=%s"></script><script src="assets/one/life.js?v=@LIFE@"></script><script src="assets/one/guest.js?v=@GUEST@"></script>""" % sha('assets/rally/sound.js')
rep('<script src="assets/tires/heat.js?v=34c9cc97"></script>', '<script src="assets/tires/heat.js?v=34c9cc97"></script>\n' + GUEST0)

# ---------------- 2. the world ----------------
i = [k for k, l in enumerate(B) if 'window.TGKTW = TWORD' in l][0]; prev = B[i - 1]; rep('\n' + prev + '\n', '\n' + prev + '\n' + B[i] + '\n')
rep("if (s.phase !== 'racing')", "if (s.phase !== 'racing' || window.TGKGame.noLimits(t))") if s.count("if (s.phase !== 'racing')") == 1 else rep("    if (s.phase !== 'racing') { L.now = false; return L; }", "    if (s.phase !== 'racing' || window.TGKGame.noLimits(t)) { L.now = false; return L; }")
rep("function kbSurf(t) { var P = t && t.surf; if (!P || !P.kL || !KBGAP) return P;", "function kbSurf(t) { var P = t && t.surf; if (!P || !P.kL || !KBGAP || t.rally) return P;")
i = [k for k, l in enumerate(B) if 'window.__surfTex = surfTex' in l][0]; prev = B[i - 1]; rep('\n' + prev + '\n', '\n' + prev + '\n' + B[i] + '\n')
a = s.index("    var terrain = { mesh: look2 ? terrainMeshV2("); b = s.index("    var hzG = hazardMarkers(THREE, track)", a); q = s[a:b]; n = q
n = n.replace("    var terrain = { mesh: look2 ?", "    var RW = window.TGKGame.ownCountry(track) ? new THREE.Group() : null, terrain = { mesh: RW ? new THREE.Group() : look2 ?").replace("if (look2 && W2(track)) {", "if (look2 && W2(track) && !RW) {").replace("    root.add(roadMesh(", "    if (!RW) root.add(roadMesh("); assert n.count('RW') == 4, n.count('RW'); s = s[:a] + n + s[b:]
rep("    var hzG = hazardMarkers(THREE, track);", "    var hzG = RW ? new THREE.Group() : hazardMarkers(THREE, track);")
rep("    root.add(cliffSkirts(THREE, track, pal));", "    if (!RW) root.add(cliffSkirts(THREE, track, pal));")
a = s.index("    if (!RW) root.add(cliffSkirts(THREE, track, pal));"); b = s.index("waterMeshes(THREE, track); water.meshes.forEach(", a); q = s[a:b]; L = q.split('\n'); R0 = ral(13668, 13697).split('\n')
# the lines between the cliffs and the water: every one of them that builds something asks first whether the country is Rally's own
NEW = []
for l in L[1:]:
    t = l.strip()
    if t.startswith("if (track.t2) root.add(t2Strip"): l = l.replace("if (track.t2) root", "if (RW) { } else if (track.t2) root", 1)
    elif t.startswith("if (look2 && !track.t2 && !(typeof window"): l = l.replace("if (look2", "if (!RW && look2", 1)
    elif t.startswith("if (look2 && ROCK4"): l = l.replace("if (look2", "if (!RW && look2", 1)
    elif t.startswith("else if (LOOKV2 && (roadPair"): l = l.replace("else if (LOOKV2", "else if (!RW && LOOKV2", 1)
    elif t.startswith("if (road2On(track) && !track.t2)"): l = l.replace("if (road2On(track)", "if (!RW && road2On(track)", 1)
    elif t.startswith("if (kbSurf(track)"): l = l.replace("if (kbSurf(track)", "if (!RW && kbSurf(track)", 1)
    elif t.startswith("if (SURF3 && look2 && REAL() && !window.__noLip3)"): l = l.replace("if (SURF3", "if (!RW && SURF3", 1)
    elif t.startswith("var sceneryMeshes = scatter("): l = l.replace("= scatter(", "= RW ? [] : scatter(", 1).replace("d2on = ", "d2on = !RW && ", 1)
    elif t.startswith("sceneryMeshes = sceneryMeshes.concat(propsMeshes("): l = l.replace("sceneryMeshes =", "if (!RW) sceneryMeshes =", 1)
    elif t.startswith("if (CLIFF2 && track.biome === 'mountain'"): l = l.replace("if (CLIFF2", "if (!RW && CLIFF2", 1)
    elif t.startswith("var knock = null; if (look2 &&"): l = l.replace("if (look2 &&", "if (!RW && look2 &&", 1)
    NEW.append(l)
assert sum(x != y for x, y in zip(L[1:], NEW)) == 11, sum(x != y for x, y in zip(L[1:], NEW))
s = s[:a] + L[0] + '\n' + '\n'.join(NEW) + s[b:]
rep("waterMeshes(THREE, track); water.meshes.forEach(function (m) {", "waterMeshes(THREE, track); water.meshes.forEach(function (m, wi) { if (RW && window.TGKGame.ownWater(track, wi)) return;")
rep("    if (LK(track) === 'beach') { var seaY = 1e9", "    if (LK(track) === 'beach' || (RW && window.TGKGame.hasSea(track))) { var seaY = 1e9")

rep("    root.add(groundQuad(THREE, track, track.finishIdx, stripe, 2.4));", "    if (!window.TGKGame.ownLines(track)) root.add(groundQuad(THREE, track, track.finishIdx, stripe, 2.4));")
rep("    root.add(groundQuad(THREE, track, track.startIdx + 6, startTex, 0.5));", "    if (!window.TGKGame.ownLines(track)) root.add(groundQuad(THREE, track, track.startIdx + 6, startTex, 0.5));")
def frag(line, a, b):  # one change inside a line that Rally's page has the same way: the piece a becomes b, and both pages must agree on it
    if ral(line).count(b) < 1: sys.exit('STOP: rally.html %d has not: %s' % (line, b[:120]))
    rep(a, b)
frag(15988, "return; } if (wheel) put(m, ", "return; } if (wheel) put(m, window.TGKGame.wheelDirt(o) || ")
i = A[19421]; j = B[16333]; k = "glassFree: function () { if (GWX) { gwFree(GWX); GWX = null; } }, "; assert k in j and i.strip().startswith('return {'); rep(i, i.replace('return { ', 'return { ' + k + 'rocksFree: function () { bakeRocks.R = bakeRocks.M = null; }, ', 1))
# smoke: soft edges stay Rally's own (a number of the material, 0 in the other games)
q = "float a = smoothstep(ero, ero + 0.60, t)"; rep(q, "float a = (uSoft > 0.5 ? 1.0 - smoothstep(0.40, 0.49, length(p)) : 1.0) * smoothstep(ero, ero + 0.60, t)")
rep("var PUFF_FS = 'vec4 tgkPuff(", "var PUFF_SOFT = window.__oneSoft = { value: 0 }, PUFF_FS = 'uniform float uSoft; vec4 tgkPuff(")

rep("uMap: { value: puffTex(THREE) }, uLit: { value: 1 } };", "uMap: { value: puffTex(THREE) }, uLit: { value: 1 }, uSoft: PUFF_SOFT };")
rep("uDim: { value: 1 }, uLit: { value: 1 } };", "uDim: { value: 1 }, uLit: { value: 1 }, uSoft: PUFF_SOFT };")
frag(16467, "    var C0 = tint || K.c;", "    var C0 = tint || (K === KINDS.dust && window.TGKGame.dustTint()) || K.c;")

# ---------------- 3. the sound: Rally's gearbox, stones and the co-driver's way through the game's own sound ----------------
k = B[16783]; assert 'TGKRallyGearbox(Gearbox' in k; prev = B[16782]; rep('\n' + prev + '\n', '\n' + prev + '\n' + k + '\n')
frag(16906, "if(m.crash)cr.hit(m.crash[0],m.crash[1],m.crash[2]);", "if(m.crash)cr.hit(m.crash[0],m.crash[1],m.crash[2]);if(m.gear)gb.shift(m.gear);if(m.gin&&gb.q&&!gb.q.in)gb.q.d=Math.min(gb.q.d,gb.q.t);")
rep("gb.ctl(dt,S[0],thr,S[2]);if(S[30])", "var SQ=S[32]===1;if(SQ)gb.seq(dt,S[0],thr,S[2],S[33],S[34],S[35],S[36],S[37]);else{gb.q=null;gb.ctl(dt,S[0],thr,S[2]);}if(S[30])")
rep("limT<=0&&gb.ph===0){eng.cutFor(0.011", "limT<=0&&gb.ph===0&&!gb.q){eng.cutFor(0.011")
rep("var lv=S[10],cb=S[16]||0", "var lv=S[10]*(SQ?gb.loud(dt):1),cb=S[16]||0")
n9 = s.count("(rl?0:gb.tick())"); assert n9 == 2, n9; s = s.replace("(rl?0:gb.tick())", "(SQ?gb.seqTick():(rl?0:gb.tick()))")
rep("punch = ctx.createGain(); master2.connect(trim);", "punch = ctx.createGain(); var dk = ctx.createGain(); dk.connect(trim); master2.connect(dk);")
rep("    master.connect(comp); comp.connect(trim); trim.connect(ctx.destination);", "    master.connect(comp); comp.connect(dk); trim.connect(ctx.destination);")
rep("    function tireVoices(T, spd, gnd, on, now) {", B[17070] + "\n    function tireVoices(T, spd, gnd, on, now) {"); assert 'TGKRallyStones' in B[17070]
rep(A[20165], B[17081])
rep("        var src = 'var TGKDSP=' + TGKDSP.toString()", "        var src = (window.TGKRallyGearbox ? 'var TGKRallyGearbox=' + window.TGKRallyGearbox.toString() + ';' : '') + 'var TGKDSP=' + TGKDSP.toString()")
rep("    function update(st, now, demo) {\n", "    function update(st, now, demo) { var sq9 = model.on && st.seq || null; model.seq = !!sq9;\n"); assert 'sq9 = model.on && st.seq' in B[17119]
assert B[17147].strip().startswith('if (sq9) rpmM'); rep(A[20230] + '\n', A[20230] + '\n' + B[17147] + '\n')
rep(".concat([st.twoStep ? 1 : 0, st.simGear ? 1 : 0])", ".concat([st.twoStep ? 1 : 0, st.simGear ? 1 : 0]).concat(window.TGKRallyFeed.state(sq9))")
frag(17206, "var bg = !!(extra && extra.big), rq0 = Math.random(); if (name === 'pop')", "var bg = !!(extra && extra.big), rq0 = Math.random(); if (model.seq && (name === 'pop' || name === 'shiftBang' || name === 'bang')) return; if (name === 'pop')")
q = "      tap: function () { try { if (!this._tap)"; u = B[17266]; rep(q, u[:u.index('tap: function ()')] + q.strip())
frag(18069, "if (tier < need || !n) return;", "if ((tier < need && !(window.TGKGame.launchFlames() && need === 3)) || !n) return;")
frag(18079, "if (enabled && flames.length && tier > 0) {", "if (enabled && flames.length && (tier > 0 || (window.TGKGame.launchFlames() && (s.phase === 'countdown' || st.phase === 'countdown')))) {")
frag(18101, "return enabled && tier >= 3 && ((st.phase", "return enabled && (tier >= 3 || (window.TGKGame.launchFlames() && st.phase === 'countdown')) && ((st.phase")
frag(18103, "if (tier < 1) dispose(); }", "if (tier < 1 && !window.TGKGame.launchFlames()) dispose(); }")
frag(20268, "car.stance = d; ", "car.stance = d; car._st0 = d; ")
frag(23489, "aud.update({ simGear:", "aud.update({ seq: BOX.boxSound(), simGear:")
frag(24185, "  function applyAudioParts(acc) { try {", "  function applyAudioParts(acc) { BOX.parts(acc); try {") if "  function applyAudioParts(acc) { BOX.parts(acc); try {" in B[24184] else rep("  function applyAudioParts(acc) { try {", "  function applyAudioParts(acc) { BOX.parts(acc); try {")

# ---------------- 4. the game itself: the switch ----------------
q = "  /* ---------------- quality ---------------- */\n  var QUALITY = {"
rep(q, """  /* ONE GAME: Rally as a guest (assets/one/guest.js). RLY: Rally is in. RR, BOX: how its car rides and what its gearbox sounds like; for the other games they answer 'nothing of my own' */
  var RLY = false, MINE9 = function () { }, NO9 = function () { return false; }, RR0 = { before: MINE9, vfit: MINE9, vhub: MINE9, springs: NO9, holds: NO9, leans: NO9, headLean: function (a) { return a; }, roadPitch: function () { return 0; }, roadRoll: function () { return 0; }, vpose: function () { return null; } }, BOX0 = { a: null, boxSound: function () { return null; }, parts: function (a) { BOX0.a = a; } }, RR = RR0, BOX = BOX0;
  /** which game is this? Rally drives in Realistic's place, with rules and physics of its own; for the menus, the boards and the server it is 'rally' */
  function gameOf(m) { return m ? m.rally ? 'rally' : m.mode : null; }
""" + q)
# the settings that follow the account (prefs.js) wrap the store: Rally's own names go past them
q = "try { if (PRF) PRF.attach(store, { changed: function () { prefPush(); } }); } catch (e) { PRF = null; }"
rep(q, "var RAW9 = { get: store.get, set: store.set, del: store.del }; " + q + """
  /* ONE GAME: Rally's own times, runs, ghosts and camera stay apart from Realistic's, under the names its own page has always used. Everything else (controls, sound, picture, units, garage) is one and the same in all four games */
  (function () { var OWN9 = /(runs|best|pb|ghost|cam2|posted|outline|par2)/i; ['get', 'set', 'del'].forEach(function (f) { var g = store[f]; store[f] = function (k, v) { return RLY && OWN9.test(k) ? RAW9[f]('rally.' + k, v) : g.call(store, k, v); }; }); })();""")

# ---------------- 5. leaving and entering. loadDaily() is the one place where a course and the physics for it are chosen, so Rally is brought in and taken out there ----------------
q = "  function loadDaily(forDate) {\n"
rep(q, """  /* ONE GAME. want: the Rally course to drive, or null for any other game. The stage on the screen goes first, then everything Rally holds is given back, then the next game is built */
  function oneGame(want) {
    if (RLY && !(want && TGKOne.is(want.stage, want.sky))) { var t0 = performance.now();
      TGKOne.leave(function () { if (carObj) { RR.vfit(carObj, null); if (carObj.wfit) carObj.holders.forEach(function (h) { h.userData.in7 = undefined; }); if (carObj.group.parent) carObj.group.parent.remove(carObj.group); } disposeWorld(); crowd = null; ghost = null; ghostCar = null; ghostExh = null;
        try { if (W.glassFree) W.glassFree(); if (typeof CX_WEB !== 'undefined' && CX_WEB) for (var w9 in CX_WEB) if (CX_WEB[w9] && CX_WEB[w9].dispose) CX_WEB[w9].dispose(); if (window.TGKCarLook) TGKCarLook.w = null; if (window.TGKCabLook) TGKCabLook.lr = TGKCabLook.ls = null; } catch (eF) { window.__oneErr = String(eF && eF.stack || eF); } });       /* (S2.3) the drops on the glass, the cracked glass, and what the car's paint and cabin had taken from the stage */
      RLY = false; RR = RR0; BOX = BOX0; RIDE = RIDE0; rideI = rideI0; window.__oneSoft.value = 0; C = TGKCore; W.setCore(C); ownChoices(); TGKOne.outMs = performance.now() - t0; }
    if (want && !RLY) { if (W.rocksFree) W.rocksFree(); TGKOne.enter(want.stage, want.sky); RLY = true; if (!RRg) { RRg = window.TGKRallyRide(GX9); BOXg = window.TGKRallyBox(GX9); } RR = RRg; BOX = BOXg; BOX.parts(BOX0.a); RIDE = RR.RIDE; rideI = RR.rideI; window.__oneSoft.value = 1; C = TGKCore; W.setCore(C); ownChoices(); }
  }
  /** the camera and the ghost switch are remembered per game: Rally has its own */
  function ownChoices() { var v = store.get('tgk.cam2'), i, n = -1; for (i = 0; i < CAMS.length; i++) if (CAMS[i].id === v) n = i; if (n < 0) { var o = RLY ? 0 : parseInt(store.get('tgk.cam'), 10) || 0; n = o === 1 ? 2 : o === 2 ? 4 : 0; } if (!rv) camMode = n; try { $('ghostSel').value = $('setGhost').value = store.get('tgk.ghost') === '0' ? '0' : '1'; } catch (e) { } }
  var RRg = null, BOXg = null, GX9 = { @GX@ };
""" + q)
gx = []
for n in 'C GND ROAD_LIFT THREE TIRE_R _gS carObj gndH sim track view vis ENGMAP aud'.split(): gx.append('get %s() { return %s; }' % (n, n))
rep('@GX@', ', '.join(gx))
rep("    raceDate = pastDate || todayD;\n    var rs = CORES", "    raceDate = pastDate || todayD; oneGame(modeSel && modeSel.rally && !oldPhys && !arcPrev && !envPrev ? modeSel : null);\n    var rs = CORES")

q = "mood: dayMood(), moodAuto: !moodSet(), scn2: scn2On() }); if (world) world.moodAsk = dayMood();"
rep(q, q)
rep("  function dayMood() { var m = moodSet();", "  function dayMood() { if (RLY) return 'day'; var m = moodSet();")
rep("    scene.background = new THREE.Color(world.pal.horizon);\n    scene.fog = new THREE.Fog(world.pal.fog", "    if (!lite) window.TGKGame.dress(THREE, world, track, C, qName, scene, renderer, 'look');\n    scene.background = new THREE.Color(world.pal.horizon);\n    scene.fog = new THREE.Fog(world.pal.fog")
rep("window.__bioDress = function () { if (!world || world._bio || world.homeOnly", "window.__bioDress = function () { if (!world || world._bio || world.homeOnly || track && track.rally")
rep("if (!lite) window.__bioDress(); if (!lite) try { tunFoot(world.root, track); }", "if (!lite) window.__bioDress(); if (!lite) window.TGKGame.dress(THREE, world, track, C, qName, scene, renderer, 'world'); if (!lite && !RLY) try { tunFoot(world.root, track); }")
rep("window.__bioPre = function () { try { TGKBiomes.preload(", "window.__bioPre = function () { if (RLY) return; try { TGKBiomes.preload(")
rep("dustT = track; var c = DUST_OF[track.biome]", "dustT = track; var c = window.TGKGame.dustFilm(track) || DUST_OF[track.biome]")

# ---------------- 6. how the car is drawn: Rally's own ride, wheels and head movement (assets/rally/ride.js) ----------------
rep("    var bp = susp ? (sim.sTh || 0) : -(sim.ax || 0) * 0.0032, br = susp ? (sim.sPh || 0) * SUSP_ROLL_SIGN", "    var bp = susp ? (sim.sTh || 0) + RR.roadPitch() : -(sim.ax || 0) * 0.0032, br = susp ? ((sim.sPh || 0) - RR.roadRoll()) * SUSP_ROLL_SIGN")
i = [k for k, l in enumerate(B) if 'TV.job = { L: L.filter(' in l][0]; j = [k for k, l in enumerate(B) if l.startswith('  function tvGridStep(ms)')][0]
rep("ok: false }; TV.job = { L: L, m: 0, t: 0 }; TV.w = world; TV.shot = null;\n  }\n", B[i][B[i].index('ok: false }; TV.job'):] + '\n' + '\n'.join(B[i + 1:j]) + '\n')
k = [l for l in B if 'if (!tvTrees(J, G, put, end)) return;' in l][0]; rep('\n' + A[25731] + '\n', '\n' + A[25731] + '\n' + k + '\n')
rep("var HA = HEAD.amt; hx =", "var HA = RR.headLean(HEAD.amt); hx =")
rep("var rkB = 0.6 + 0.4 * cam.rollK, rkW = 0.4 * (1 - cam.rollK);", "var ln9 = RR.leans(HEAD.amt), rkB = ln9 ? 1 : 0.6 + 0.4 * cam.rollK, rkW = ln9 ? 0 : 0.4 * (1 - cam.rollK);")
rep("  function snapshot() { prev.x", "  function snapshot() { RR.before(); prev.x")
rep("  function gndH(x, z, top) { var best", "  function gndH(x, z, top) { if (window.TGKRallyGround) { var w2 = TGKRallyGround.y && TGKRallyGround.y(x, z, top); if (w2 !== null && w2 !== undefined) return w2; } var best")
rep("r = [0.020 * Math.tanh(r[0] / 0.05), 0.003 * Math.tanh(r[1] / 0.02)];", "r = RLY ? [0.08 * Math.tanh(r[0] / 0.08), 0.022 * Math.tanh(r[1] / 0.022)] : [0.020 * Math.tanh(r[0] / 0.05), 0.003 * Math.tanh(r[1] / 0.02)];")

rep("  function seatWheels(car, hint, onGround, tumbling, dt, snap) {\n", "  function seatWheels(car, hint, onGround, tumbling, dt, snap) {\n    RR.vfit(car, snap || !track ? null : track.vehicle);\n")
rep("over = 0, W9 = []; if (RM && track.ax === true)", "over = 0, W9 = []; if (RR.holds(car)) RM = RR.room(); if (RM && track.ax === true)")
rep("var rT = (car.tireR || TIRE_R); if (!SEAT_OLD)", "var rT = car._vr || car.tireR || TIRE_R; if (!SEAT_OLD)")
rep("up9 = car === carObj && RIDE.on ? Math.max(up9 - 0.05", "up9 = car === carObj && RIDE.on && !RLY ? Math.max(up9 - 0.05")
rep("h.userData.susOff = now; if (car.wfit) car.wfit.at(h, i,", "h.userData.susOff = now; if (RR.holds(car)) RR.vhub(car, h); else if (car.wfit) car.wfit.at(h, i,")
rep("    var o = C.groundAt(track, x, z, hint, _gT), gy = o.gy, half", "    var o = C.groundAt(track, x, z, hint, _gT), gy = o.gy + window.TGKGame.relief(track, C, o, _gS), half"); assert 'gy = o.gy + window.TGKGame.relief(track, C, o, _gS), half' in B[22945]
k = B[23005]; assert 'RR.vpose(s)' in k; prev = [l for l in A if l.startswith('    if (susp) { tp = -Math.atan(slopeAlong) + s.sTh;')][0]; rep(prev + '\n', prev + '\n' + k + '\n')
k = B[23011]; assert 'RR.springs() && !atRest) return ROAD_LIFT' in k; rep("  function liftFor(c, s, vx, vz, dt, atRest) {\n", "  function liftFor(c, s, vx, vz, dt, atRest) {\n" + k + '\n')
rep("var k = 1 - Math.exp(-9 * dt), kr = 1 - Math.exp(-20 * dt);\n    var put16", "var k = 1 - Math.exp(-9 * dt), kr = 1 - Math.exp(-20 * dt); if (RR.springs() && !atRest) k = kr = RR.follow(dt);\n    var put16")
q = "else if (vis.bob > BOB_MAX) { vis.bob = BOB_MAX; if (vis.bobV > 0) vis.bobV = 0; }"; rep(q, q + " if (RR.springs()) vis.bob = vis.bobV = 0;       /* (Rally) a landing is in the springs already */")
rep("    carObj.body.rotation.x = pitchTum ? -rollA : vis.pitch; carObj.body.rotation.y = y16; carObj.body.rotation.z = pitchTum ? 0 : rollA;", "    if (RLY && window.TGKRallyGround && TGKRallyGround.press && track.rally) TGKRallyGround.press(track, sim, view); var RD = RLY ? RR.rideStep(dt, atRest || sim.rolled || !!sim.rb || !susp, put16 ? 1 : alpha) : RD0; carObj.body.rotation.x = pitchTum ? -rollA : vis.pitch + RD.p; carObj.body.rotation.y = y16; carObj.body.rotation.z = pitchTum ? 0 : rollA + RD.r;")
assert 'TGKRallyGround.press(track, sim, view); var RD = RR.rideStep(dt, atRest || sim.rolled || !!sim.rb || !susp, put16 ? 1 : alpha);' in B[23064]
rep("px = sim.rolled ? 0 : track && track.ax === true ? -0.8", "px = sim.rolled || RD.on ? 0 : track && track.ax === true ? -0.8")
rep("px * (1 - Math.cos(rRel)), vis.bob + (carObj.stance || 0)", "px * (1 - Math.cos(rRel)), vis.bob + RD.h + (carObj.stance || 0)"); assert 'vis.bob + RD.h + (carObj.stance || 0)' in B[23066]
rep("    if (carObj.wfit) carObj.wfit.calm = !atRest; var rideOn = false; try { rideOn = rideStep(", "    if (carObj.wfit) carObj.wfit.calm = !atRest && !RLY; var rideOn = false; if (!RLY) try { rideOn = rideStep(")
k = B[23086]; assert 'RR.springs() && !atRest) try { var B9' in k
q = "    else if (!sim.rolled && !sim.rb) try { var by4 = carObj.body.position.y;"; rep(q, "    else if (RLY && " + k.strip()[4:] + "\n" + q)
rep("atRest || (sim.grounded && !sim.rolled), sim.rolled, dt, atRest);", "atRest || ((sim.grounded || (RR.springs() && !sim.rb)) && !sim.rolled), sim.rolled, dt, atRest);")
rep("if (carObj.wfit) { for (q4 = 0;", "if (carObj.wfit) { if (!RR.holds(carObj)) for (q4 = 0;")
rep("    if (!atRest) rideLast(dt);\n", "    if (RLY) { if (RIDE.on) try { RR.rideTire(true); } catch (eRt) { window.__rtErr2 = String(eRt && eRt.stack || eRt); } } else if (!atRest) rideLast(dt);\n")
rep("  window.__rideS = RIDE;\n", "  window.__rideS = RIDE; var RIDE0 = RIDE, rideI0 = rideI, RD0 = { on: false, p: 0, r: 0, h: 0 };\n")
q = [l for l in A if l.startswith("    try { if (gc && !gc._lodSt) lodRebuild(gc); } catch (e) { }")]; assert len(q) == 1
rep(q[0] + '\n', B[23250].replace('if (full) try', 'if (full && RLY) try') + '\n' + B[23251] + '\n' + q[0] + '\n'); assert '__rideWarm' in B[23250] and 'beforeStart' in B[23251]
rep("    $('lsTrack').textContent = title || ''; $('lsStep').textContent = 'Loading the course';", "    window.TGKGame.coverShown(title === 'Rally Daily' ? 'Rally' : title); $('lsTrack').textContent = title || ''; $('lsStep').textContent = 'Loading the course';")
rep("    try { $('lsTrack').textContent = track && track.name ? track.name : '';", "    window.TGKGame.courseShown(track); try { $('lsTrack').textContent = track && track.name ? track.name : '';"); assert 'window.TGKGame.courseShown(track);' in B[23313]
rep('<div class="lsTrack" id="lsTrack"></div><div ', '<div class="lsTrack" id="lsTrack"></div>' + re.search(r'<div id="lsRally" hidden>.*?<span id="lsTire"></span></div>', '\n'.join(B)).group(0) + '<div ')

# ---------------- 7. smoke, dust, tracks, the world's own step ----------------
k = B[23413]; assert 'window.__cdAud' in k; q = "  /** every shader of the race handed to the graphics chip at once"; rep(q, k + "\n" + q)
rep("var SF = SURF_FX[o.kind] || SURF_FX[0], loose = o.kind >= 10", "var SF = SURF_FX[o.kind] || SURF_FX[0]; if (RLY && window.TGKGame.ownTracks(track)) SF = window.TGKGame.groundFx(SF, o.kind, isGhost ? ghost && ghost.sim : sim, i); var loose = o.kind >= 10"); assert "SF = window.TGKGame.groundFx(SF, o.kind, isGhost ? ghost && ghost.sim : sim, i); var loose" in B[25857]
rep("var SK = !SMK || loose ? SMK1", "var SK = !SMK || loose || RLY ? SMK1")
rep("    if (world && world._bio) try { TGKBiomes.step(", "    window.TGKGame.worldStep(world, camera, sim, dt); if (world && world._bio) try { TGKBiomes.step(")
assert 'TGKGame.wipe(track, world)' in B[26015] and 'TGKGame.liveStep(' in B[26016]; rep(A[29203] + '\n', A[29203] + '\n' + B[26015] + '\n' + B[26016] + '\n')

k = [l for l in B if 'if (window.TGKGame.ownTracks(track)) fxTrail[0]' in l]; assert len(k) == 1; rep("      FX.trails.update(fxPts, fxTrail, 0.2);", k[0] + "\n      FX.trails.update(fxPts, fxTrail, 0.2);")
rep("kEnd = s.cdTicks + 120 * 150,", "kEnd = s.cdTicks + 120 * window.TGKGame.ghostSeconds(track),"); assert 'kEnd = s.cdTicks + 120 * window.TGKGame.ghostSeconds(track),' in B[26517]
rep("    if (!FX || !m.near || SMK && m.rk >= SMK.cars ||", "    if (!FX || !m.near || SMK && !RLY && m.rk >= SMK.cars ||")

# ---------------- 8. the menu, the boards and the server: Rally is a game like the other three ----------------
def many(a, b, n): rep(a, b, n)
rep('<option value="drift">Drift Daily</option></select>', '<option value="drift">Drift Daily</option><option value="rally">Rally Daily</option></select>')
rep("var m = ($('setMode').value === 'arcade' || $('setMode').value === 'real') ? $('setMode').value : null;", "var m = /^(arcade|real|rally)$/.test($('setMode').value) ? $('setMode').value : null;")
rep("if (state !== 'menu') { $('setMode').value = modeSel ? modeSel.mode : (driftMode", "if (state !== 'menu') { $('setMode').value = modeSel ? gameOf(modeSel) : (driftMode")
rep("$('setMode').value = modeSel ? modeSel.mode : (driftMode ? 'drift' : '0'); } catch (e) { } $('setOld')", "$('setMode').value = modeSel ? gameOf(modeSel) : (driftMode ? 'drift' : '0'); } catch (e) { } $('setOld')")
rep("      courseCall(m, today).then(function (r) { var b = r.body || {};", "      (m === 'rally' ? rallyCourse(today) : courseCall(m, today)).then(function (r) { var b = r.body || {};")
rep("modeSel = { mode: m, date: today, attempt: b.attempt, salt: b.salt,", "modeSel = { mode: m === 'rally' ? 'real' : m, rally: m === 'rally', stage: b.stage, sky: b.sky, test: b.test === true, date: today, attempt: b.attempt, salt: b.salt,")
rep("if (b.physics !== TGKModes.physicsFor(m, today, b.salt)) {", "if (b.physics !== (m === 'rally' ? TGKOne.phys(today, b.salt) : TGKOne.main('TGKModes').physicsFor(m, today, b.salt))) {")
rep("  /** the day's course for Arcade / Realistic.", """  /** ONE GAME: the stage of the day, and Rally's files the first time it is picked, both at once. (A staff page may name another stage: window.__oneStage) */
  function rallyCourse(day) { var T9 = window.__oneStage ? window.__oneStage() : null; return Promise.all([TGKOne.load(), T9 ? null : courseCall('rally', day)]).then(function (q) { if (q[1]) { if (q[1].status === 200 && q[1].body && q[1].body.status === 'ok' && !(q[1].body.salt && TGKOne.keys.indexOf(q[1].body.stage) >= 0)) return { status: 503, body: { reason: 'The Rally stage could not be read. Tap it again' } }; return q[1]; }
    var s = TGKRally.SAMPLE[T9.stage]; return { status: 200, body: { status: 'ok', test: true, stage: T9.stage, sky: T9.sky, salt: s[0], attempt: s[1], physics: TGKOne.phys(day, s[0]), courseId: TGKRally.courseId(T9.stage, day, s[0], s[1]) } }; }); }
  /** a finished Rally run: the server drives it again in parts, one request each. What it hands back between two parts goes along with the next one; a part that gets no answer is asked for again, twice */
  function rallyParts(path, opts) { var step = function (resume, miss, left) { var q = Object.assign({}, opts.body, { parts: 1 }); if (resume) q.resume = resume;
      return api(path, Object.assign({}, opts, { body: q, part: 1 })).then(function (r) { if (r.status >= 500 && miss < 2) return new Promise(function (ok) { setTimeout(ok, 700 * (miss + 1)); }).then(function () { return step(resume, miss + 1, left); }); if (r.status === 200 && r.body && r.body.status === 'more' && r.body.resume && left > 0) return step(r.body.resume, 0, left - 1); return r; }); }; return step(null, 0, 14); }
  /** the day's course for Arcade / Realistic.""")
rep("  function api(path, opts) {\n    opts = opts || {};", "  function api(path, opts) {\n    opts = opts || {}; if (opts.body && opts.body.mode === 'rally' && !opts.body.action && !opts.part && path === '/functions/v1/submit-mode') return rallyParts(path, opts);")
many("body: { mode: MS.mode, action: 'replays'", "body: { mode: gameOf(MS), action: 'replays'", 2)
rep("window.__tgkRaceAhead(MS.mode, MS.date", "window.__tgkRaceAhead(gameOf(MS), MS.date")
rep("'?c=' + best.id + '&g=' + MS.mode + '&d='", "'?c=' + best.id + '&g=' + gameOf(MS) + '&d='")
rep("window.__rivalOn || !/^(arcade|real)$/.test(MS.mode)) return;", "window.__rivalOn || MS.rally || !/^(arcade|real)$/.test(MS.mode)) return;")
rep("    var MS = modeSel, nm = ({ arcade: 'Arcade', real: 'Realistic', drift: 'Drift' }[MS.mode] || '') + ' Daily', lim = modeLim;", "    var MS = modeSel, nm = ({ arcade: 'Arcade', real: 'Realistic', drift: 'Drift', rally: 'Rally' }[gameOf(MS)] || '') + ' Daily', lim = modeLim; if (MS.test) { el.textContent = 'Test drive of a stage: nothing is posted.'; el.className = 'prac'; return; }")
# a run driven as a guest: Realistic's, Arcade's and Rally's own are kept apart, as today
a = s.index("  function postGuestRun() {\n"); b = s.index("  /** \"beat my time\"", a); q = s[a:b]
n = q.replace("  function postGuestRun() {\n", "  function postGuestRun() { postGuest9('tgk.guestrun'); postGuest9('rally.tgk.guestrun'); }\n  function postGuest9(key9) {\n").replace("'tgk.guestrun'", "key9").replace("postGuest9(key9); postGuest9('rally.tgk.guestrun')", "postGuest9('tgk.guestrun'); postGuest9('rally.tgk.guestrun')").replace("if (!g || !loggedIn()", "if (g && key9.charAt(0) === 'r') g.mode = 'rally'; if (!g || !loggedIn()"); assert n.count('key9') == 7, n.count('key9'); s = s[:a] + n + s[b:]
rep("JSON.parse(store.get('tgk.guestrun') || 'null'); } catch (eGo)", "JSON.parse(store.get(MS.rally ? 'rally.tgk.guestrun' : 'tgk.guestrun') || 'null'); } catch (eGo)")
rep("var gRun = { mode: MS.mode, raceDate", "var gRun = { mode: gameOf(MS), raceDate")
rep("|| gOld.mode !== gRun.mode ||", "|| !MS.rally && gOld.mode !== gRun.mode ||")
rep("store.set('tgk.guestrun', JSON.stringify(gRun));", "store.set(MS.rally ? 'rally.tgk.guestrun' : 'tgk.guestrun', JSON.stringify(gRun));")
rep("durable('mode', '/functions/v1/submit-mode', { mode: MS.mode, raceDate", "durable('mode', '/functions/v1/submit-mode', { mode: gameOf(MS), raceDate")
rep("    var g = MS.mode, D = MS.date || raceDate; if (!loggedIn())", "    var g = gameOf(MS), D = MS.date || raceDate; if (!loggedIn())")
many("(modeSel.mode === 'real' || modeSel.mode === 'arcade') ? modeSel.mode :", "(modeSel.mode === 'real' || modeSel.mode === 'arcade') ? gameOf(modeSel) :", 2)
rep("var g = recapGame(), nm = { arcade: 'Arcade', real: 'Realistic', drift: 'Drift' }[g]", "var g = recapGame(), nm = { arcade: 'Arcade', real: 'Realistic', drift: 'Drift', rally: 'Rally' }[g]")
rep("(({ arcade: 'Arcade', real: 'Realistic', drift: 'Drift' }[track.mode] || '')", "((modeSel.rally ? 'Rally' : { arcade: 'Arcade', real: 'Realistic', drift: 'Drift' }[track.mode] || '')")
rep("var NAMES = { arcade: 'Arcade', real: 'Realistic', drift: 'Drift' };", "var NAMES = { arcade: 'Arcade', real: 'Realistic', drift: 'Drift', rally: 'Rally' };")
many("hk = modeSel ? modeSel.mode : (driftMode ? 'drift' : null)", "hk = modeSel ? gameOf(modeSel) : (driftMode ? 'drift' : null)", 1)
rep("var hk = open ? null : (modeSel ? modeSel.mode : (driftMode", "var hk = open ? null : (modeSel ? gameOf(modeSel) : (driftMode")
rep("lab = modeSel ? MODES[modeSel.mode].name + ' Daily'", "lab = modeSel ? (modeSel.rally ? 'Rally' : MODES[modeSel.mode].name) + ' Daily'")
rep("((modeSel && modeSel.mode === pending.g && modeSel.date === pending.D)", "((modeSel && gameOf(modeSel) === pending.g && modeSel.date === pending.D)")
many("if (modeSel && modeSel.mode === g && modeSel.date === D) { ensureMenu(); return; }", "if (modeSel && gameOf(modeSel) === g && modeSel.date === D) { ensureMenu(); return; }", 2)
rep("var g = (modeSel && modeSel.mode) || (driftMode ? 'drift' : null); modeSel = null; driftPastDate", "var g = (modeSel && gameOf(modeSel)) || (driftMode ? 'drift' : null); modeSel = null; driftPastDate")
many("modeSel = { mode: g, date: D, attempt: b.attempt,", "modeSel = { mode: g === 'rally' ? 'real' : g, rally: g === 'rally', stage: b.stage, sky: b.sky, date: D, attempt: b.attempt,", 2)
rep("else toast('The Arcade physics could not be loaded'); }); else startPast();", "else toast('The Arcade physics could not be loaded'); }); else if (g === 'rally') TGKOne.load().then(startPast, function () { pastFail('Rally could not be loaded'); }); else startPast();")
rep("else pastFail('The Arcade physics could not be loaded'); }); else startPast();", "else pastFail('The Arcade physics could not be loaded'); }); else if (g === 'rally') TGKOne.load().then(startPast, function () { pastFail('Rally could not be loaded'); }); else startPast();")
rep("    var runById = function (g, D, id, kind, expect) { if (g === 'rally') { goRallyRun(D, id, kind); return; } ", "    var runById = function (g, D, id, kind, expect) { ")
rep("ba.onclick = function () { if (g === 'rally') { goRallyRun(D, 0, V); return; } ", "ba.onclick = function () { ")
a = s.index("    /* a Rally run opens on Rally's own page"); b = s.index("    window.addEventListener('pageshow', function (e) { if (e.persisted)", a); s = s[:a] + s[b:]
rep("/* RALLY, the fourth game (2026-12-28). It drives on its own page (rally.html), loaded only when somebody opens it, so the other three games keep exactly the code and physics they had.", "/* RALLY, the fourth game (2026-12-28). One game since S3: its files are loaded only when somebody picks it (assets/one/guest.js), so the other three games keep exactly the code and physics they had.")
a = s.index("      if (m === 'rally') { var q4 = e.target;"); b = s.index('\n', a) + 1; s = s[:a] + s[b:]
rep("if (m === 'rally') { goRally(false); return; } quickGo = null;", "quickGo = null;")
rep("$('dpMeta').textContent = txt(['trackMeta', 'mlMeta'])", "$('dpMeta').textContent = modeSel && modeSel.rally ? TGKOne.meta(track) : txt(['trackMeta', 'mlMeta'])")
rep("if(c&&g&&d&&g[1]==='rally'){location.replace('rally.html?rr='+c[1]+'&kind=ghost&d='+d[1]);return;}", '')
for w9 in ('goRally', 'rally.html', 'rallyCover'):
    if w9 in s: sys.exit('STOP: something still opens the other page: ' + w9)

rep("    panel.querySelector('#dpTabs').addEventListener('click',", "    window.__tgkPickGame = function (m) { if (state === 'menu' && !loading) { quickGo = null; enterGame(m); } };\n    panel.querySelector('#dpTabs').addEventListener('click',")

rep("  window.__tgk = { thumbDebug:", "  window.__tgk = { one: function () { return { rally: RLY, game: modeSel ? gameOf(modeSel) : driftMode ? 'drift' : null, cam: camId() }; }, thumbDebug:")

rep("m = driftMode ? 'drift' : modeSel ? modeSel.mode : window.__stMode", "m = driftMode ? 'drift' : modeSel ? gameOf(modeSel) : window.__stMode")       # Rally's weather is not Realistic's
rep("(modeSel.past !== true && modeSel.date === todayD ? modeSel.mode : null)", "(modeSel.past !== true && modeSel.date === todayD && !modeSel.rally ? modeSel.mode : null)")       # nor is its course outline

# ---------------- 9. the page: Rally's pace notes, its style sheet, the shared pictures, the co-driver's switch ----------------
k = [l for l in A if l.startswith('(function () { var WV = ')]; assert len(k) == 1
q = "var s = document.createElement('script'); s.src = L[n++]; s.onload = next; document.body.appendChild(s); }"; rep(q, "window.__oneLoad(L[n++]).then(next, function () { }); }")
rep("as in assets/rally/codriver.js */ (function () { var KEY = 'tgk.codriver';", "as in assets/rally/codriver.js */ (function () { var KEY = 'rally.tgk.codriver';")
# ---------------- 10. Rally's own files for one page ----------------
os.makedirs('assets/one', exist_ok=True)
def own(src, out, reps):
    x = rd(src)
    for a, b in reps:
        if x.count(a) < 1: sys.exit('STOP: %s has not: %s' % (src, a[:120]))
        x = x.replace(a, b)
    open(out, 'w', encoding='utf-8', newline='').write(x)
own('assets/rally/life.js', 'assets/one/life.js', [("L = { on: true, gen: 1, err: [] }", "L = { on: false, gen: 0, err: [] }"), ("L.part = null; }; L.own();       /* (today leaving Rally is leaving its page) */", "L.part = null; };       /* (one page: nothing of Rally runs until it is entered) */")])
own('assets/rally/light.js', 'assets/one/light.js', []); own('assets/rally/world.js', 'assets/one/world.js', [])
own('assets/world-shared/rally-ground.js', 'assets/one/rally-ground.js', [("window.TGKGame.worldStep", "TGKOne.mine('TGKGame').worldStep")])
own('assets/rally/staff-meter.js', 'assets/one/meter.js', []); own('assets/rally/codriver.js', 'assets/one/codriver.js', [("'tgk.codriver'", "'rally.tgk.codriver'")])
x = rd('assets/rally/screens.js'); a = x.index("  document.getElementById('rlC').textContent"); x = x[:a] + "  TGKRallyLife.add('screens', function (L9) { L9.undo(function () { key = ''; H.style.display = 'none'; }); L9.every(tick, 100); });\n})();\n"; open('assets/one/screens.js', 'w', encoding='utf-8', newline='').write(x)
c = rd('assets/rally/screens.css').split('\n'); n9 = [k for k, l in enumerate(c) if l.startswith('@media (max-height:480px)')][0]; y = '\n'.join(l for l in c[:n9 + 1] if not re.match(r'#rlB|html body #demoPanel', l)); assert y.count('#rlN') > 6
y += """
/* in the game's own timer: under the clock, in the middle of the whole row */
body.rallygame #hud .timer #rlH{grid-column:1/-1;justify-self:center}
body.rallygame.touch.portrait.racing #hud .timer #rlH{justify-self:start;margin-top:2px;height:44px}
body.rallygame.touch.portrait.racing #rlN{transform-origin:0 0}body.rallygame.touch.portrait.racing #rlN>div{padding:5px 11px}
body.rallygame.touch.portrait.racing .ckpanel,body.rallygame.touch.portrait.racing .speedbox{top:calc(env(safe-area-inset-top,0px) + 122px)}
body.rallygame.touch.landscape.racing #hud .timer #rlH{margin-top:2px}body.rallygame.touch.landscape.racing #rlN{transform:scale(.6);transform-origin:50% 0}body.rallygame.touch.landscape.racing #rlN>div{background:rgba(9,10,12,.5)}
"""
y += '\n/* what the results of a Rally stage do not have */\n#linesBtn,#resRival,#resDouble,#resPts{display:none!important}\n'; open('assets/one/screens.css', 'w', encoding='utf-8', newline='').write(y)
FILES = re.findall(r"'(assets/[^']+)'", rd('assets/one/guest.js')); V = {f: sha(f) for f in FILES if f.startswith('assets/') and '/rally-world/' not in f}; V['assets/world/world-light.js'] = re.search(r"world-light\.js\?v=(\w+)", s).group(1)
rep('@LIFE@', sha('assets/one/life.js')); rep('@GUEST@', sha('assets/one/guest.js')); rep("window.__oneLoad = (function () {", "window.__oneV = " + json.dumps(V) + ";\nwindow.__oneLoad = (function () {")
rep('<style id="pRowFix">', '<link rel="stylesheet" id="rlCss" media="not all" href="assets/one/screens.css?v=' + sha('assets/one/screens.css') + '"><div id="rlH"><div id="rlN"></div></div><style>#rlH{display:none}</style>\n<style id="pRowFix">')

# ---------------- 11. out ----------------
if '--open' in sys.argv: out = sys.argv[sys.argv.index('--open') + 1]; open(out, 'w', encoding='utf-8', newline='').write(s); print(out, len(s)); sys.exit()
src = rd('tools/stage3/staff.py'); SEAL = eval(src[src.index('SEAL = ') + 7:src.index("\nfor f, out in")]).replace('tgk.staffSmooth', 'tgk.staffOne').replace('STAFF TEST: smooth racing.', 'STAFF TEST: one game.')
s = s.replace('<head>', '<head>' + SEAL + '<script>window.__mtrStore = window.sessionStorage;</script><script src="assets/one/staff.js?v=' + sha('assets/one/staff.js') + '"></script><script src="assets/one/meter.js?v=' + sha('assets/one/meter.js') + '"></script>', 1)
open('staff-one.html', 'w', encoding='utf-8', newline='').write(s); print('staff-one.html', len(s))
