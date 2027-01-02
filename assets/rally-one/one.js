/* FOUR GAMES ON ONE PAGE. Rally as a guest of the main page: its files are loaded when somebody opens Rally, its own driving core stands beside the other one and is used for Rally's stages only,
   and everything Rally switches on is switched off again on leaving. The life of its timers, loops and memory is assets/rally/life.js.
   TGKOne.on: Rally is the open game. The shared code asks window.TGKGame where a game may have its own way: for the other three the answers are the ones below, and they change nothing. */
window.TGKOne = (function () {
  'use strict';
  var O = { on: false, been: 0, skip: [], err: [], stage: null, test: null }, V = window.__oneV || {}, D = 'assets/rally-one/', got = {}, hooks = [], rg = null, no = function () { return false; }, nil = function () { return null; }, nop = function () { };
  var BASE = { noLimits: no, ghostSeconds: function () { return 150; }, coverShown: nop, coverFrom: function () { return 0.04; }, courseShown: nop, ownCountry: no, ownWater: no, hasSea: no, seaName: '', ownLines: no, dress: nop, relief: function () { return 0; }, worldStep: nop, dustTint: nil, dustFilm: nil, wheelDirt: nil, groundFx: function (SF) { return SF; }, ownTracks: no, launchFlames: no, beforeStart: nop, wipe: nop, liveStep: nop };
  window.TGKGame = BASE; O.uSoft = { value: 0 };       /* (the soft edge of Rally's dust) */
  var look = { main: null, rally: null };
  O.hook = function (h) { hooks.push(h); };
  function call(n) { hooks.forEach(function (h) { if (h[n]) try { h[n](); } catch (e) { O.err.push(n + ': ' + (e && e.stack || e)); } }); }
  /** a file, once. after: runs in the same moment as the file, before anything else can */
  O.script = function (src, after) { if (got[src]) return got[src]; return (got[src] = new Promise(function (ok, bad) { var s = document.createElement('script'); s.src = src + (V[src] ? '?v=' + V[src] : ''); s.async = false; s.onload = function () { if (after) after(); ok(); }; s.onerror = function () { delete got[src]; s.remove(); bad(new Error(src)); }; document.head.appendChild(s); })); };
  O.worldLook = function () { look.main = window.TGKLook; if (O.on && look.rally) window.TGKLook = look.rally; };

  /* ---------------- what Rally keeps to itself on this device, and its requests to the race server. Asleep while another game is open ---------------- */
  /* KEEP: Rally's own (its runs, best times, ghost choice, camera, course outlines), under the same names as on Rally's own page. SLEEP: remembered only while Rally is open, as today (the daily streak, the last game on the menu).
     Everything else is the player's, one for all four games: settings, car, dirt and dents, and the line of runs still waiting to be sent (each carries its own course, so Rally's always go to Rally) */
  var KEEP = /(runs|best|pb|ghost|cam2|guestrun|posted|salt|satt|outline|par2|\.pin\.|attempt)/i, SLEEP = /^tgk\.(days|lastGame)$/, M = {};
  function storage() { if (O.stored) return; O.stored = 1; var ls; try { ls = window.localStorage; } catch (e) { return; } if (!ls) return; var P = ls instanceof Storage ? Storage.prototype : ls, G = P.getItem, W = P.setItem, R = P.removeItem, mine = function (t, k) { return O.on && t === ls && /^tgk\./.test(k); };
    P.getItem = function (k) { k = String(k); if (mine(this, k)) { if (KEEP.test(k)) return G.call(this, 'rally.' + k); if (SLEEP.test(k) && Object.prototype.hasOwnProperty.call(M, k)) return M[k]; } var v = G.call(this, k); return v === null && k === 'tgk.codriver' && this === ls ? G.call(this, 'rally.' + k) : v; };
    P.setItem = function (k, v) { k = String(k); if (mine(this, k)) { if (KEEP.test(k)) return W.call(this, 'rally.' + k, v); if (SLEEP.test(k)) { M[k] = String(v); return; } } return W.call(this, k, v); };
    P.removeItem = function (k) { k = String(k); if (mine(this, k)) { if (KEEP.test(k)) return R.call(this, 'rally.' + k); if (SLEEP.test(k)) { M[k] = null; return; } } return R.call(this, k); }; }
  /* runs still waiting from Rally's own page: into the one line, once */
  function waiting() { try { var ls = window.localStorage, a = JSON.parse(ls.getItem('rally.tgk.pending.v1') || 'null'); if (!Array.isArray(a)) return; var b = JSON.parse(ls.getItem('tgk.pending.v1') || '[]'); if (!Array.isArray(b)) b = []; a.forEach(function (x) { if (x && x.sid && !b.some(function (y) { return y.sid === x.sid; })) b.push(x); }); ls.setItem('tgk.pending.v1', JSON.stringify(b.slice(-6))); ls.removeItem('rally.tgk.pending.v1'); } catch (e) { } }
  function J(o, s) { return new Response(JSON.stringify(o), { status: s || 200, headers: { 'content-type': 'application/json' } }); }
  function network() { if (O.net) return; O.net = 1; var F = window.fetch;
    window.fetch = function (u, o) { var url = String(u && u.url || u); if (!/\/functions\/v1\/submit-(mode|run)/.test(url) || !o || typeof o.body !== 'string') return F.apply(this, arguments);
      var b = null; try { b = JSON.parse(o.body); } catch (e) { } if (!b || b.mode !== 'real') return F.apply(this, arguments);
      var id = String(b.courseId || ''), mine = /^rally:/.test(id) || (O.on && !/^real:/.test(id)); if (!mine || /^(standings|board)$/.test(b.action || '')) return F.apply(this, arguments);       /* (the lists on the main menu ask for each game by its own name) */
      var w = this, course = b.action === 'course' || b.action === 'pastCourse';
      if (O.test && course) { O.setStage(O.test, null); var q = TGKRally.SAMPLE[O.test]; return Promise.resolve(J({ status: 'ok', mode: 'real', raceDate: b.raceDate, attempt: q[1], salt: q[0], physics: TGKRally.phys(b.raceDate, q[0]), courseId: TGKRally.courseId(O.test, b.raceDate, q[0], q[1]), practice: b.action === 'pastCourse' })); }
      if (O.test && !b.action) return Promise.resolve(J({ status: 'closed', reason: 'Staff test: this run is not recorded' }, 403));
      /* a finished run: the server drives it again in parts, one request each. What it hands back between two parts goes along with the next one; a part that gets no answer is asked for again, twice */
      if (!b.action) { var step = function (resume, miss, left) { var q = Object.assign({}, b, { mode: 'rally', parts: 1 }); if (resume) q.resume = resume; var again = function () { return new Promise(function (ok) { setTimeout(ok, 700 * (miss + 1)); }).then(function () { return step(resume, miss + 1, left); }); };
        return F.call(w, u, Object.assign({}, o, { body: JSON.stringify(q) })).then(function (r) { if (r.status >= 500 && miss < 2) return again(); if (r.status !== 200) return r; return r.text().then(function (x) { var a = null; try { a = JSON.parse(x); } catch (e) { } if (a && a.status === 'more' && a.resume && left > 0) return step(a.resume, 0, left - 1); return new Response(x, { status: 200, headers: { 'content-type': 'application/json' } }); }); }); }; return step(null, 0, 14); }
      return F.call(w, u, Object.assign({}, o, { body: JSON.stringify(Object.assign({}, b, { mode: 'rally' })) })).then(function (r) { if (!course) return r;
        return r.text().then(function (x) { var a = null; try { a = JSON.parse(x); } catch (e) { } if (!a || a.status !== 'ok' || !a.salt) return new Response(x, { status: r.status, headers: { 'content-type': 'application/json' } });
          if (O.on && a.stage) O.setStage(a.stage, a.sky);       /* which stage it is, that day, comes with the course itself: it is set before the course is built */
          a.mode = 'real'; return J(a, r.status); }); }); }; }
  O.setStage = function (k, sky) { if (!window.TGKRallySet) return; TGKRallySet(k, /^(clear|cloudy|mist|fog)$/.test(sky || '') ? sky : null); O.stage = k; if (window.TGKRallyWorld) TGKRallyWorld.start(); };

  /* ---------------- Rally's files, the first time only ---------------- */
  var wait = null; O.ready = false;
  O.load = function () { if (O.ready) return Promise.resolve(); if (wait) return wait; var main = window.TGKCore, L = [];
    L.push(O.script('assets/rally-world/data.js')); L.push(O.script('assets/rally-world/data2.js')); L.push(O.script(D + 'life.js'));
    L.push(O.script(D + 'engine.js', function () { window.TGKCoreRally = window.TGKCore; window.TGKCore = main; }));       /* the same name as the other core: put back in the same moment, so no game ever sees the wrong one */
    L.push(O.script(D + 'stages.js')); L.push(O.script(D + 'setup.js'));
    L.push(O.script(D + 'light.js', function () { look.rally = window.TGKLook; window.TGKLook = look.main; }));
    ['world', 'ride'].forEach(function (n) { L.push(O.script(D + n + '.js')); }); L.push(O.script(D + 'connect.js', function () { rg = window.TGKGame; window.TGKGame = BASE; }));
    ['ground', 'marks', 'nearroad'].forEach(function (n) { L.push(O.script(D + n + '.js')); });
    L.push(new Promise(function (ok) { var l = document.createElement('link'); l.rel = 'stylesheet'; l.href = D + 'screens.css?v=' + (V[D + 'screens.css'] || ''); l.onload = ok; l.onerror = ok; document.head.appendChild(l); }));
    wait = Promise.all(L).then(function () { window.TGKGame = rg; return O.script(D + 'rally-ground.js', function () { window.TGKGame = BASE; }); }).then(function () { storage(); if (!document.getElementById('rlH')) { var h = document.createElement('div'); h.innerHTML = '<div id="rlH"><div id="rlN"></div></div>'; document.body.appendChild(h.firstChild); } return Promise.all([O.script(D + 'screens.js'), O.script(D + 'codriver.js'), O.script(D + 'menu.js')]); }).then(function () { O.ready = true; }, function (e) { wait = null; window.TGKGame = BASE; if (window.TGKCore !== main && main) window.TGKCore = main; throw e; }); return wait; };

  /* ---------------- in and out ---------------- */
  O.enter = function (stage, sky) { if (O.on) return Promise.resolve(); return O.load().then(function () { if (O.on) return; O.setStage(O.test || (window.TGKRallyStages[stage] ? stage : 'pine'), sky); O.on = true; O.uSoft.value = 1; window.__rlOn = true; window.__mood = 'day'; window.TGKGame = rg; window.TGKLook = look.rally || look.main; O.skip.push('ghost', 'cam2'); document.body.classList.add('rlOn'); call('on'); try { if (window.TGKSet && TGKSet.asked) TGKSet.fetchDash('rally').catch(function () { }); } catch (e) { } if (O.been++) TGKRallyLife.enter(); }); };
  function off() { if (!O.on) return; call('off'); O.on = false; O.uSoft.value = 0; window.__rlOn = false; window.__mood = undefined; window.__wx = undefined; window.TGKGame = BASE; if (look.main) window.TGKLook = look.main; O.skip.length = 0; M = {}; document.body.classList.remove('rlOn'); var e = document.getElementById('lsRally'); if (e) e.hidden = true; call('gone'); }
  /** next: what comes in the place of Rally (the main menu, another game). Called once Rally's race is over and its own ways are off */
  O.leave = function (next) { if (!O.on || O.leaving) return Promise.resolve(); O.leaving = true; var t0 = Date.now(), once = false;
    return new Promise(function (ok) { (function out() { var busy = false; try { busy = window.__tgk.stateNow().state !== 'menu'; if (busy) TGKRallyLife.menu(); busy = window.__tgk.stateNow().state !== 'menu'; } catch (e) { } if (busy && Date.now() - t0 < 30000) { setTimeout(out, 60); return; } ok(); })(); }).then(function () {
      return TGKRallyLife.exit(function () { if (once) return; once = true; off(); O.leaving = false; if (next) next(); }); }).then(function (left) { O.left = left; O.last = { ms: Date.now() - t0, freed: TGKRallyLife.freed.slice(), err: TGKRallyLife.err.slice() }; return left; }); };
  waiting(); network();       /* (from the start: a Rally run left over from an earlier visit is sent before anybody opens Rally) */
  return O;
})();
