/* ONE GAME (S3): RALLY AS A GUEST IN THE MAIN GAME. No second page: this brings Rally in when somebody picks it, and takes it all the way out again.
   load():    fetches Rally's files the first time it is picked (never before), once. Their names are put aside at once: nothing of the other three games changes until Rally is entered.
   enter(s):  Rally's engine, rules, light and answers take their names, its stage is set, its timers start. leave(): every Rally timer and listener stops, its memory is given back, and the game's own names are back.
   The engine, the stages, the ride, the sound and the answers (assets/rally/engine.js, stages.js, ride.js, sound.js, connect.js) are the same files the live Rally page uses. */
window.TGKOne = (function () { 'use strict';
  /* names both have: Rally's value is used only while Rally is in */
  var BOTH = ['TGKCore', 'TGKModes', 'TGKLook', 'TGKGame', '__mood', '__wx'];
  /* names only Rally has and the shared code looks for: gone while Rally is not in */
  var OWN = ['TGKRallyGround', 'TGKRallyNotes', '__rlOn', '__rlSnd', '__rlStage', '__rlKey', '__rallyAxles', '__v11'];
  var KEYS = ['pine', 'rain', 'alps', 'desert', 'coast', 'farm', 'climb'], SKY = ['clear', 'cloudy', 'mist', 'fog'], V = window.__oneV || {};
  var A = { on: false, ready: false, key: null, sky: null, keys: KEYS, log: [], n: 0 }, G = {}, O = {}, coming = null, F = window.__oneLoad;
  var FILES = ['assets/rally-world/data.js', 'assets/rally-world/data2.js', 'assets/world/world-light.js', 'assets/rally/engine.js', 'assets/rally/stages.js', 'assets/one/light.js', 'assets/one/world.js', 'assets/rally/ride.js', 'assets/rally/connect.js',
    'assets/world-shared/ground.js', 'assets/world-shared/marks.js', 'assets/world-shared/nearroad.js', 'assets/one/rally-ground.js', 'assets/one/screens.js', 'assets/one/codriver.js'];

  /* ---- the files ---- */
  /* a script runs in one piece, and this runs right behind it, before anything else of the page: what the file gave a name of the game's is put aside and the game's own is back */
  function aside(main) { BOTH.slice(0, 4).forEach(function (n) { if (window[n] !== main[n]) { G[n] = window[n]; window[n] = main[n]; } }); OWN.forEach(function (n) { if (window[n] !== undefined) { G[n] = window[n]; window[n] = undefined; } }); }
  /** a file that builds on Rally's own answers (rally-ground.js) asks for them while it runs */
  A.mine = function (n) { return G[n]; };
  /** the game's own, also while Rally is in: another game is checked with its own rules before Rally has left */
  A.main = function (n) { return A.on ? O[n] : window[n]; };
  A.load = function () { if (A.ready) return Promise.resolve(A); if (coming) return coming; var t0 = performance.now(), last = Promise.resolve();
    FILES.forEach(function (f) { last = last.then(function () { var main = {}; BOTH.slice(0, 4).forEach(function (n) { main[n] = window[n]; }); if (/world-light/.test(f)) main = null; return F(V[f] ? f + '?v=' + V[f] : f).then(function () { if (main) aside(main); if (f === 'assets/rally/stages.js') rules(); }); }); });
    coming = last.then(function () { A.ready = true; A.loadMs = Math.round(performance.now() - t0); return A; }); coming.catch(function (e) { coming = null; A.err = String(e && e.message || e); }); return coming; };
  /** Rally in the place of Realistic, in rules of its own (assets/rally/setup.js does the same on Rally's page). The game's rules are not touched: this is a copy */
  function rules() { var TM = G.TGKModes = Object.assign({}, window.TGKModes), c0 = TM.course, p0 = TM.physicsFor;
    TGKRally.SAMPLE = {"pine":["128ccc",1],"rain":["d2ecbc",1],"alps":["14a32c",1],"climb":["7b757d",1],"desert":["d5aaaf",1],"coast":["409cc9",1],"farm":["34a7ba",1]};
    TM.physicsFor = function (m, d9, s9) { return m === 'real' ? TGKRally.phys(d9, s9) : p0.apply(this, arguments); };
    TM.course = function (C, mode, date, salt, attempt) { if (mode !== 'real') return c0.apply(this, arguments); if (!C.internals || !C.internals.makeRally) C = window.TGKCore; window.__rlOn = true; return TGKRally.course(C, window.__rlKey, date, salt, attempt); };
    window.TGKRally = TGKRally; window.__rlOrder = 10; window.__rlFoot = 'full'; window.__rlSetup = 'slide'; window.__rlX = 'thcabdnw'; window.__rlY = 'bdnw'; }

  /* ---- the stage ---- */
  /* what the picture and the sound may show on this road: the new gearbox and the anti-lag start only where that car drives */
  var S1 = { voice: false, box: true, start: true, lean: true, ride: true }, S2 = { voice: false, lean: true, ride: true };
  function v11() { var t = null; try { t = window.__tgk.trackRef(); } catch (e) { } return t && t.r5 === true ? S1 : S2; }
  function stage(k, sky) { var S = window.TGKRallyStages[k], p = null; if (sky && S.wx !== 'rain' && S.wx !== 'snow') { S = Object.assign({}, S, { wx: sky }); p = [{ t: -120, over: 1, kind: sky }]; }
    else if (S.wx) p = S.wx === 'snow' ? [{ t: -120, over: 1, kind: 'snow', amt: 0.55 }, { t: -20, over: 8, lag: 0, kind: 'clear' }] : [{ t: -120, over: 1, kind: S.wx, amt: S.wx === 'rain' ? 0.32 : undefined }];
    A.key = window.__rlKey = k; A.sky = sky; A.stage = window.__rlStage = S; window.__wx = p ? { plan: p } : undefined; window.__mood = 'day'; }
  var WORD = { gravel: 'gravel', wet: 'wet gravel', dry: 'gravel', dirt: 'dirt', sandy: 'sand', asphalt: 'asphalt', wetAsphalt: 'wet asphalt', cleared: 'asphalt', snow: 'snow', ice: 'ice', thaw: 'mud' };
  /** the line under the stage's name: how long, what road, which tires */
  A.meta = function (tr) { var S = A.stage || {}, roads = []; (S.roads || []).forEach(function (r) { var w = WORD[r[1]]; if (w && roads.indexOf(w) < 0) roads.push(w); });
    return (tr && tr.S ? ((tr.S[tr.finishIdx] - tr.S[tr.startIdx]) / 1609.34).toFixed(1) + ' miles \u00b7 ' : '') + (roads.join(', ') + (S.fit ? ' \u00b7 ' + S.fit : '')).replace(/^./, function (c) { return c.toUpperCase(); }); };
  A.phys = function (d, s) { return TGKRally.phys(d, s); };
  function norm(s) { return SKY.indexOf(s) >= 0 ? s : null; }
  A.is = function (k, sky) { return A.on && A.key === k && A.sky === norm(sky); };

  /* ---- in and out ---- */
  function look(on) { var l = document.getElementById('rlCss'), r = document.getElementById('lsRally'); if (l) { if (on && l.media !== 'all') l.media = 'all'; if (!on) l.media = 'not all'; } document.body.classList.toggle('rallygame', on); if (!on && r) r.hidden = true; }
  A.enter = function (k, sky) { if (!A.ready) throw new Error('Rally is not loaded'); if (KEYS.indexOf(k) < 0) throw new Error('unknown stage ' + k); if (A.on) throw new Error('Rally is open already');
    var g = window.__bioG; if (g && g.L) { g.L.t.dispose(); g.L.t.image = { data: null, width: 1, height: 1, depth: 1 }; window.__bioG = null; } if (window.__bioS) window.__bioS = null; var l = window.TGKLook; if (l && l.w) { try { l.dispose(l.w); } catch (e) { } l.w = null; }       /* (that name alone kept the whole last road in memory) */       /* the ground pictures of the other games' country: about 50 MB, made again for their next course. Its road is taken down in this same moment, before anything is drawn */
    BOTH.forEach(function (n) { O[n] = window[n]; if (G[n] !== undefined) window[n] = G[n]; }); OWN.forEach(function (n) { if (G[n] !== undefined) window[n] = G[n]; }); Object.defineProperty(window, '__v11', { get: v11, configurable: true });
    stage(k, norm(sky)); look(true); A.on = true; A.n++; A.log.push('in ' + k); TGKRallyLife.enter(); TGKRallyWorld.start(); };
  /** home(): takes the stage off the screen (nothing may be freed while it is still drawn). Then Rally's memory goes, then its names */
  A.leave = function (home) { if (!A.on) return; A.log.push('out ' + A.key); TGKRallyLife.exit(home);
    delete window.__v11; window.__v11 = undefined; BOTH.forEach(function (n) { window[n] = O[n]; }); OWN.forEach(function (n) { if (n.charAt(0) !== '_') G[n] = window[n]; window[n] = undefined; }); window.__rwW = null; look(false); A.on = false; A.key = A.sky = A.stage = null; };
  return A;
})();
