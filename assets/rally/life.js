/* RALLY: ITS OWN TIMERS, LOOPS AND LISTENERS, ALL IN ONE LIST (S2.2). Nothing of Rally starts a timer, a picture loop or a listener by itself: it asks here, so that leaving Rally stops every one of them and coming back starts each exactly once.
   add(name, start): a piece of Rally that runs while Rally is open. start(L) is called at once, and again each time Rally is entered.   every / after / frame / listen: setInterval, setTimeout, requestAnimationFrame, addEventListener, with a place in the list.
   undo(f): something to put back on leaving.   stop(id): one of them, early.   drop(id): it is over, nothing to stop.   No timing is changed: the browser's own functions are called with the same numbers at the same moment. */
window.TGKRallyLife = (function () {
  var list = new Map(), parts = [], n = 0, L = { on: true, gen: 1, err: [] };
  function put(kind, name, off) { var id = ++n; list.set(id, { kind: kind, name: name || '', off: off }); return id; }
  function at() { return L.part || 'loose'; }
  L.every = function (f, ms) { if (!L.on) return 0; var t = setInterval(f, ms); return put('interval', at() + ' ' + ms + ' ms', function () { clearInterval(t); }); };
  L.after = function (f, ms) { if (!L.on) return 0; var t, id; t = setTimeout(function () { list.delete(id); f(); }, ms); id = put('timer', at() + ' ' + ms + ' ms', function () { clearTimeout(t); }); return id; };
  L.frame = function (f) { if (!L.on) return 0; var t, id; t = requestAnimationFrame(function (x) { list.delete(id); f(x); }); id = put('picture loop', at(), function () { cancelAnimationFrame(t); }); return id; };
  L.listen = function (o, type, f, opt) { if (!L.on || !o) return 0; o.addEventListener(type, f, opt); return put('listener', at() + ' ' + type, function () { o.removeEventListener(type, f, opt); }); };
  L.undo = function (f) { return L.on ? put('undo', at(), f) : 0; };
  L.drop = function (id) { list.delete(id); };
  L.stop = function (id) { var q = list.get(id); if (!q) return; list.delete(id); q.off(); };
  function run(p) { var was = L.part; L.part = p.name; try { p.start(L); } finally { L.part = was; } }
  L.part = null; L.add = function (name, start) { var p = { name: name, start: start }; parts.push(p); if (L.on) run(p); };
  /** leaving: everything in the list stops, the last one first. What is left afterwards is a fault, and is told */
  L.leave = function () { if (!L.on) return list.size; L.on = false; Array.from(list.keys()).reverse().forEach(function (id) { var q = list.get(id); list.delete(id); try { q.off(); } catch (e) { L.err.push(q.kind + ' ' + q.name + ': ' + (e && e.message)); } }); return list.size; };
  /** free(name, f): gives back what a piece of Rally holds in memory and on the graphics chip. exit(home): the whole way out: everything stops, home() puts the game's own menu in the place of the stage (nothing may be freed while it is still drawn), then each piece frees what it holds. Coming back makes it again */
  var frees = []; L.free = function (name, f) { frees.push({ name: name, f: f }); };
  L.gone = function () { return true; };       /* is the stage off the screen? world.js answers */
  L.menu = null; function quit() { try { return !!(L.menu && L.menu()); } catch (e) { var t = 'to the menu: ' + (e && e.message); if (L.err.indexOf(t) < 0) L.err.push(t); return false; } }       /* out of a running race first: rally.html answers */
  L.exit = function (home) { var left = L.leave(), t0 = Date.now(), run = frees; quit(); if (home) home(); L.freed = [];
    return new Promise(function (ok) { (function look() { if (L.on) { ok(left); return; } if (!L.gone() && quit() && home) home();       /* (a race that was still loading, or a result that was still being checked, when the player left) */
      if (!L.gone() && Date.now() - t0 < 20000) { setTimeout(look, 50); return; } if (!L.gone()) L.err.push('the stage was still on the screen after 20 s: nothing was freed'); else run.forEach(function (q) { try { q.f(); L.freed.push(q.name); } catch (e) { L.err.push('free ' + q.name + ': ' + (e && e.message)); } }); ok(left); })(); }); };
  L.enter = function () { if (L.on) return false; L.on = true; L.gen++; if (L.own) L.own(); parts.forEach(run); return true; };
  L.list = function () { return Array.from(list.values()).map(function (q) { return q.kind + ' | ' + q.name; }); };
  L.own = function () { L.part = 'life'; L.listen(window, 'pagehide', function () { L.leave(); }); L.part = null; }; L.own();       /* (today leaving Rally is leaving its page) */
  return L;
})();
