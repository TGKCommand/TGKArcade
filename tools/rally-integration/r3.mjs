/* RALLY R3: Rally's own code out of the shared code of rally.html (31 Dec 2026). Run once: node tools/rally-integration/r3.mjs, then r2.py stamp.
   Moved functions keep their text. The only change in them: a name that belongs to the game's own scope (track, sim, view ...) is written GX.name, and the page hands over GX, which always answers with the value of that moment.
   Shared code asks window.TGKGame (connect.js) named questions. Not touched: PR 475 (tvTrees), menus, the start of the page, shared fixes that only one page has. */
import fs from 'fs'; import { createRequire } from 'module';
const acorn = createRequire('/opt/npm-tools/node_modules/')('acorn'), walk = createRequire('/opt/npm-tools/node_modules/')('acorn-walk');
const P = 'rally.html', D = 'assets/rally/'; let s = fs.readFileSync(P, 'utf8');
const one = (a) => { const n = s.split(a).length - 1; if (n !== 1) throw new Error(n + ' x ' + a.slice(0, 90)); return s.indexOf(a); };
const rep = (a, b) => { one(a); s = s.split(a).join(b); };
const take = (a, b) => { const i = one(a), j = s.indexOf(b, i); if (j < 0) throw new Error('end ' + b.slice(0, 60)); const t = s.slice(i, j); s = s.slice(0, i) + s.slice(j); return t; };
const GLOBAL = new Set('window document location Math String Array Object Number Float32Array performance Date Error undefined NaN Infinity JSON console isNaN parseInt TGKRallyTire'.split(' '));
/** names the text uses but does not declare: they become GX.name */
function open(text) { if (/\bGX\b/.test(text)) throw new Error('GX is taken'); const pre = 'function __w(){\n', ast = acorn.parse(pre + text + '\n}', { ecmaVersion: 2020, locations: false }), free = new Map(), writes = new Set();
  const scopeOf = (fn) => { if (fn._d) return fn._d; const d = new Set(['arguments']); (fn.params || []).forEach((p) => d.add(p.name)); if (fn.type === 'FunctionExpression' && fn.id) d.add(fn.id.name);
    const go = (n) => { if (!n || typeof n !== 'object') return; if (Array.isArray(n)) return n.forEach(go); if (n.type === 'FunctionDeclaration') { d.add(n.id.name); return; } if (/Function/.test(n.type || '')) return; if (n.type === 'VariableDeclarator') d.add(n.id.name); if (n.type === 'CatchClause' && n.param) d.add(n.param.name); for (const k in n) if (k !== '_d' && typeof n[k] === 'object') go(n[k]); };
    go(fn.body); return fn._d = d; };
  walk.fullAncestor(ast, (n, anc) => { if (n.type !== 'Identifier' || n.start < pre.length) return; if (anc.some((f) => /Function/.test(f.type) && scopeOf(f).has(n.name)) || GLOBAL.has(n.name)) return; free.set(n.start - pre.length, n.name); });
  walk.full(ast, (n) => { const t = n.type === 'AssignmentExpression' ? n.left : n.type === 'UpdateExpression' ? n.argument : null; if (t && t.type === 'Identifier' && free.has(t.start - pre.length)) writes.add(t.name); if (n.type === 'Property' && n.shorthand) throw new Error('shorthand'); });
  if (writes.size) throw new Error('writes to ' + [...writes]); let out = text; [...free.keys()].sort((a, b) => b - a).forEach((i) => { out = out.slice(0, i) + 'GX.' + out.slice(i); }); return { out, names: [...new Set(free.values())].sort() }; }
const X = (names) => '{ ' + names.map((n) => `get ${n}() { return ${n}; }`).join(', ') + ' }';

/* 1. how the car rides (looks only) */
const A = take('  /** (V1) sets the car on its wheels for a course that names a specification.', '  function seatWheels(car, hint, onGround, tumbling, dt, snap) {');
const B = take('  /* HOW THE CAR RIDES, stage 1 (Jon\'s brief, 30 Dec, 09:18), looks only', '  function updateCar(dt, alpha) {');
const V = `  /** the view from the seat: what the road's own slope puts into the body's pitch and roll is left out, and High is the strong view of the leaning car */
  function roadPitch() { return track && track.vehicle && sim.sPl ? sim.sPl[1] : 0; }
  function roadRoll() { return track && track.vehicle && sim.sPl ? sim.sPl[2] : 0; }
  function headLean(amt) { return amt > 1 && window.__v11 && window.__v11.lean ? 1.7 : amt; }
  function leans(amt) { return !!(window.__v11 && window.__v11.lean && amt > 1); }
  /** the pose before this tick, for drawing between ticks */
  function before() { RIDE.P = window.__v11 && window.__v11.ride ? rideTake() : null; }
`;
const R = open(A + B + V); fs.writeFileSync(D + 'ride.js', `/* RALLY: HOW THE CAR STANDS ON ITS WHEELS AND RIDES. Looks only: nothing here is read by the driving, a replay or the server. Taken out of the shared game code word for word (R3, tools/rally-integration/r3.mjs).
   GX: the game's own values at this moment (the course, the car, the view ...), handed over by the page. Only read, never written. */
window.TGKRallyRide = function (GX) {
  'use strict';
${R.out}  return { RIDE: RIDE, vfit: vfit, vhub: vhub, vpose: vpose, rideI: rideI, rideStep: rideStep, rideTire: rideTire, before: before, roadPitch: roadPitch, roadRoll: roadRoll, headLean: headLean, leans: leans };
};
`);
rep('  function seatWheels(car, hint, onGround, tumbling, dt, snap) {', `  /* the game's own way for a car to stand and ride (Rally: assets/rally/ride.js) */
  var RR = window.TGKRallyRide(${X(R.names)}), RIDE = RR.RIDE, rideI = RR.rideI;
  function seatWheels(car, hint, onGround, tumbling, dt, snap) {`);
rep('    vfit(car, snap || !track ? null : track.vehicle);', '    RR.vfit(car, snap || !track ? null : track.vehicle);');
rep('if (car._vk) vhub(car, h); else', 'if (car._vk) RR.vhub(car, h); else');
rep('var VP = susp ? vpose(s) : null;', 'var VP = susp ? RR.vpose(s) : null;');
rep('var RD = rideStep(', 'var RD = RR.rideStep(');
rep('if (RIDE.on) try { rideTire(true); }', 'if (RIDE.on) try { RR.rideTire(true); }');
rep('function snapshot() { RIDE.P = window.__v11 && window.__v11.ride ? rideTake() : null; ', 'function snapshot() { RR.before(); ');
rep('(sim.sTh || 0) + (track && track.vehicle && sim.sPl ? sim.sPl[1] : 0)', '(sim.sTh || 0) + RR.roadPitch()');
rep('((sim.sPh || 0) - (track && track.vehicle && sim.sPl ? sim.sPl[2] : 0))', '((sim.sPh || 0) - RR.roadRoll())');
rep('var HA = HEAD.amt > 1 && window.__v11 && window.__v11.lean ? 1.7 : HEAD.amt;', 'var HA = RR.headLean(HEAD.amt);');
rep('var ln9 = !!(window.__v11 && window.__v11.lean && HEAD.amt > 1);', 'var ln9 = RR.leans(HEAD.amt);');

/* 2. sound */
const G = take("  /* (V1.1 GEARBOX) the rally car's box. e: {", "  /** the garage's blow-off part and its preview button");
const S1 = take("    var stB = null; function stoneHit(a, now) {", '    function tireVoices(T, spd, gnd, on, now) {').trimEnd();
const BX = take('  /* (V1.1 GEARBOX) what the sound needs to know about the box this frame.', '  var GEARS = ['), K = open(BX);
fs.writeFileSync(D + 'sound.js', `/* RALLY: SOUND. Taken out of the shared game code word for word (R3, tools/rally-integration/r3.mjs). */
/** the rally car's gearbox, on top of the game's own one. This text also runs in the audio thread, so it may use nothing but what it is handed */
window.TGKRallyGearbox = function (Gearbox, fs, TAU, rnd) {
${G}};
/** what the sound needs to know about the box each frame. GX: the game's own values at this moment */
window.TGKRallyBox = function (GX) {
  'use strict';
${K.out}  return { boxSound: boxSound, parts: function (acc) { BXS.acc = acc; BXS.v = ''; } };
};
/** stones thrown up against the floor of the car, and the note of loose ground */
window.TGKRallyStones = function (ctx, bp, g, tireL) {
${S1}
    return { road: function () { return window.__rlOn && window.__rlSnd; }, hit: stoneHit };
};
`);
rep("  /** the garage's blow-off part and its preview button", "  if (typeof TGKRallyGearbox === 'function') TGKRallyGearbox(Gearbox, fs, TAU, rnd);       /* another kind of gearbox (Rally: assets/rally/sound.js) */\n  /** the garage's blow-off part and its preview button");
rep("var src = 'var TGKDSP=' + TGKDSP.toString()", "var src = (window.TGKRallyGearbox ? 'var TGKRallyGearbox=' + window.TGKRallyGearbox.toString() + ';' : '') + 'var TGKDSP=' + TGKDSP.toString()");
rep('  function buildCkBar() {', `  var BOX = window.TGKRallyBox(${X(K.names)});       /* the game's own gearbox sound (Rally: assets/rally/sound.js) */\n  function buildCkBar() {`);
rep('aud.update({ seq: boxSound(),', 'aud.update({ seq: BOX.boxSound(),'); rep("function applyAudioParts(acc) { BXS.acc = acc; BXS.v = ''; try", 'function applyAudioParts(acc) { BOX.parts(acc); try');
rep('    function tireVoices(T, spd, gnd, on, now) {', '    var STN = window.TGKRallyStones(ctx, bp, g, tireL);\n    function tireVoices(T, spd, gnd, on, now) {');

/* 3. questions the shared code asks */
fs.writeFileSync(D + 'connect.js', `/* RALLY: ITS ANSWERS TO THE SHARED CODE (R3, tools/rally-integration/r3.mjs). The shared code of the game does not know Rally: where a game may have its own way it asks one of these. */
window.TGKGame = {
  /* rules and screens */
  noLimits: function (t) { return t.rally === true; },                                  /* no track limits: the ditch is the penalty */
  ghostSeconds: function (t) { return t.rally ? 240 : 150; },                           /* how long a run can be a ghost */
  coverShown: function (title) { document.getElementById('lsRally').hidden = title !== 'Rally'; document.getElementById('lsTire').textContent = 'Tires: ' + ((window.__rlStage || {}).fit || 'Gravel'); },
  coverFrom: function () { return Math.max(0.04, Math.min(0.45, window.__rlP || 0)); }, /* the bar goes on where the page's own loading left it */
  courseShown: function (t) { document.getElementById('lsRally').hidden = !(t && t.rally); },
  /* the world */
  ownCountry: function (t) { return !!t.rw; },                                          /* road, land and scenery are built by TGKRallyWorld */
  ownWater: function (t, i) { return !!t.water[i].pool; },
  hasSea: function (t) { return !!t.rw.shore; }, seaName: 'rwSeaSheet',
  ownLines: function (t) { return !!t.rally; },                                         /* a rally road has its own bumps and ruts: a flat painted strip pokes through it in gray pieces. The arches mark both lines */
  dress: function (T, world, t, C, qName, scene, renderer, part) {
    if (part === 'look' && t.rally) try { window.__rallyLook = TGKRallyLook(T, world, t, C, qName); } catch (eRl) { window.__rallyErr = String(eRl && eRl.stack || eRl); }
    if (part === 'world' && t.rw && window.TGKRallyWorld) try { TGKRallyWorld.build(T, world, t, C, qName, scene, renderer); window.__rwW = world; } catch (eRw) { window.__rwErr = String(eRw && eRw.stack || eRw); console.error('rally world', eRw); } },
  relief: function (t, C, o, tmp) { return t.rally ? Math.max(0, C.internals.rallyRelief(t, o.s, o.lat, tmp).h) : 0; },       /* ruts and lumps on top of the smooth road */
  worldStep: function (world, camera, sim, dt) { if (world && world._rw) try { TGKRallyWorld.step(world, camera, sim, dt); } catch (eRs) { window.__rwErr = window.__rwErr || String(eRs && eRs.stack || eRs); } },
  /* smoke, dust, tracks and flames */
  dustTint: function () { return window.__rlOn && window.__rlStage ? window.__rlStage.dust.slice(1) : null; },
  dustFilm: function (t) { return t.rally && (window.__rlStage || {}).film; },
  wheelDirt: function (o) { return o.name === 'rallyTire' ? { flat: 0.30, k: 0.62 } : null; },
  /* on a rally stage the game's own smoke, dust and grit take the color of the ground under that very wheel. (Up to stage 5.4 they took the stage's one color, so rubber smoke on asphalt came out brown) */
  groundFx: function (SF, k, s, i) { var g = s && s.dGr && s.dGr[i], d = (window.__rlStage || {}).dust; if (!d || !g || !window.TGKRallyCol) return SF; if (k === 0) return [SF[0], SF[1] * (g.wet > 0.5 ? 0.2 : 0.7), SF[2], SF[3], null, 0]; return [TGKRallyCol(g), SF[1] * Math.min(1, d[0]) * 0.6 * (1 - 0.8 * g.mud), SF[2], SF[3], SF[4] ? TGKRallyCol(g, 1) : null, SF[5]]; },
  ownTracks: function (t) { return !!t.rally; },
  launchFlames: function () { return !!(window.__v11 && window.__v11.start && !window.__zOff); },
  /* (STAGE 3: the tracks and the dust exist before the start, empty) */
  beforeStart: function (T, world, t, C, sim, view, renderer, camera, qName, FX, glowGroundY) { if (t && t.rally) try { TGKRallyDust(T, world, t, sim, view, 0, renderer, camera, qName, FX); TGKRallyTracks(T, world, t, C, sim, view, qName, glowGroundY); } catch (e) { window.__s3Err = String(e && e.stack || e); } },
  wipe: function (t, world) { if (t && t.rally && window.TGKRallyWipe) TGKRallyWipe(world); },
  liveStep: function (T, world, t, C, sim, view, dt, renderer, camera, qName, FX, glowGroundY) { if (t.rally && window.TGKRallyDust) try { TGKRallyDust(T, world, t, sim, view, dt, renderer, camera, qName, FX); TGKRallyTracks(T, world, t, C, sim, view, qName, glowGroundY); TGKRallyPlacesStep(world, t, sim, view, dt); } catch (eRd) { window.__rallyErr = String(eRd && eRd.stack || eRd); } }
};
`);
const Q = 'window.TGKGame.';
rep("if (s.phase !== 'racing' || t.rally === true) { L.now = false; return L; }       /* (RALLY) no track limits: the ditch is the penalty */", `if (s.phase !== 'racing' || ${Q}noLimits(t)) { L.now = false; return L; }`);
rep('var RW = track.rw ? new THREE.Group() : null, terrain', `var RW = ${Q}ownCountry(track) ? new THREE.Group() : null, terrain`);
rep('if (!(RW && track.water[wi].pool)) root.add(m);', `if (!(RW && ${Q}ownWater(track, wi))) root.add(m);`);
rep("(RW && track.rw.shore)", `(RW && ${Q}hasSea(track))`); rep("if (RW) sea.name = 'rwSeaSheet';", `if (RW) sea.name = ${Q}seaName;`);
rep('if (!track.rally) root.add(groundQuad(THREE, track, track.finishIdx, stripe, 2.4));', `if (!${Q}ownLines(track)) root.add(groundQuad(THREE, track, track.finishIdx, stripe, 2.4));`);
rep('if (!track.rally) root.add(groundQuad(THREE, track, track.startIdx + 6, startTex, 0.5));       /* (a rally road has its own bumps and ruts: a flat painted strip pokes through it in gray pieces. The arches mark both lines) */', `if (!${Q}ownLines(track)) root.add(groundQuad(THREE, track, track.startIdx + 6, startTex, 0.5));`);
rep("put(m, o.name === 'rallyTire' ? { flat: 0.30, k: 0.62 } : { flat: 0.85, k: 0.9 })", `put(m, ${Q}wheelDirt(o) || { flat: 0.85, k: 0.9 })`);
rep('  function track_rl() { return window.__rlOn && window.__rlStage; }\n', ''); rep('tint || (K === KINDS.dust && track_rl() ? window.__rlStage.dust.slice(1) : K.c)', `tint || (K === KINDS.dust && ${Q}dustTint()) || K.c`);
rep('if ((tier < need && !(zst() && need === 3)) || !n) return;', `if ((tier < need && !(${Q}launchFlames() && need === 3)) || !n) return;`);
rep("(tier > 0 || (zst() && (s.phase === 'countdown'", `(tier > 0 || (${Q}launchFlames() && (s.phase === 'countdown'`);
rep('    function zst() { return !!(window.__v11 && window.__v11.start && !window.__zOff); }\n', ''); rep("(tier >= 3 || (zst() && st.phase === 'countdown'))", `(tier >= 3 || (${Q}launchFlames() && st.phase === 'countdown'))`); rep('if (tier < 1 && !zst()) dispose();', `if (tier < 1 && !${Q}launchFlames()) dispose();`);
rep('if (!lite && track.rally) try { window.__rallyLook = TGKRallyLook(THREE, world, track, C, qName); } catch (eRl) { window.__rallyErr = String(eRl && eRl.stack || eRl); }', `if (!lite) ${Q}dress(THREE, world, track, C, qName, scene, renderer, 'look');`);
rep("if (!lite && track.rw && window.TGKRallyWorld) try { TGKRallyWorld.build(THREE, world, track, C, qName, scene, renderer); window.__rwW = world; } catch (eRw) { window.__rwErr = String(eRw && eRw.stack || eRw); console.error('rally world', eRw); }", `if (!lite) ${Q}dress(THREE, world, track, C, qName, scene, renderer, 'world');`);
rep('(track.rally && (window.__rlStage || {}).film) || DUST_OF', `${Q}dustFilm(track) || DUST_OF`);
rep('gy = o.gy + (track.rally ? Math.max(0, C.internals.rallyRelief(track, o.s, o.lat, _gS).h) : 0)', `gy = o.gy + ${Q}relief(track, C, o, _gS)`);
rep('if (full && track && track.rally) try { TGKRallyDust(THREE, world, track, sim, view, 0, renderer, camera, qName, FX); TGKRallyTracks(THREE, world, track, C, sim, view, qName, glowGroundY); } catch (e) { window.__s3Err = String(e && e.stack || e); }       /* (STAGE 3: the tracks and the dust exist before the start, empty) */', `if (full) ${Q}beforeStart(THREE, world, track, C, sim, view, renderer, camera, qName, FX, glowGroundY);`);
rep("$('lsRally').hidden = title !== 'Rally'; $('lsTire').textContent = 'Tires: ' + ((window.__rlStage || {}).fit || 'Gravel'); ", `${Q}coverShown(title); `); rep('var b9 = Math.max(0.04, Math.min(0.45, window.__rlP || 0));', `var b9 = ${Q}coverFrom();`); rep("$('lsRally').hidden = !(track && track.rally); ", `${Q}courseShown(track); `);
take('  /* on a rally stage the game\'s own smoke, dust and grit take the color', '  function tireEmit('); rep('if (track.rally) SF = rallyFx(SF, o.kind, isGhost ? ghost && ghost.sim : sim, i);', `if (${Q}ownTracks(track)) SF = ${Q}groundFx(SF, o.kind, isGhost ? ghost && ghost.sim : sim, i);`);
rep('if (world && world._rw) try { TGKRallyWorld.step(world, camera, sim, dt); } catch (eRs) { window.__rwErr = window.__rwErr || String(eRs && eRs.stack || eRs); }', `${Q}worldStep(world, camera, sim, dt);`);
rep("if (sim.phase === 'countdown' && track && track.rally && window.TGKRallyWipe) TGKRallyWipe(world);", `if (sim.phase === 'countdown') ${Q}wipe(track, world);`);
rep('if (live && track.rally && window.TGKRallyDust) try { TGKRallyDust(THREE, world, track, sim, view, dt, renderer, camera, qName, FX); TGKRallyTracks(THREE, world, track, C, sim, view, qName, glowGroundY); TGKRallyPlacesStep(world, track, sim, view, dt); } catch (eRd) { window.__rallyErr = String(eRd && eRd.stack || eRd); }', `if (live) ${Q}liveStep(THREE, world, track, C, sim, view, dt, renderer, camera, qName, FX, glowGroundY);`);
rep('if (track.rally) fxTrail[0] = fxTrail[1] = fxTrail[2] = fxTrail[3] = 0;       /* (RALLY) the stage draws its own tracks */', `if (${Q}ownTracks(track)) fxTrail[0] = fxTrail[1] = fxTrail[2] = fxTrail[3] = 0;       /* (the game draws its own tracks) */`);
rep('120 * (track.rally ? 240 : 150)', `120 * ${Q}ghostSeconds(track)`);
rep('var RS = window.__rlOn && window.__rlSnd; set(grG.gain', 'var RS = STN.road(); set(grG.gain'); rep('stoneHit(0.10 + 0.32', 'STN.hit(0.10 + 0.32');
/* 4. the new files, after Rally's looks */
const W = /<script src="assets\/rally\/world\.js\?v=\w+" onerror="__rlMiss\(\)"><\/script>/, tag = (f) => `<script src="assets/rally/${f}?v=" onerror="__rlMiss()"></script>`; if (!W.test(s)) throw new Error('world tag'); s = s.replace(W, (m) => m + ['ride.js', 'sound.js', 'connect.js'].map(tag).join(''));
fs.writeFileSync('/tmp/r3moved.json', JSON.stringify({ A, B, G, S1, BX, ride: R.names, box: K.names })); fs.writeFileSync(P, s); console.log('ride needs', R.names.join(' '), '\nbox needs', K.names.join(' '));
