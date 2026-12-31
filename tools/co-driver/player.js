/* THE CO-DRIVER (tools/co-driver): reads the stage's own pace notes, the same ones the screen shows (TGKRallyNotes). Sound only: reads the car, writes nothing.
   A call begins so that it is over about 2.4 s before the corner. */
(function () { 'use strict';
  var TAB = /*TAB*/{}, VOL = { off: 0, low: 0.55, med: 1.15, high: 2.1 }, DUCK = { low: 0.75, med: 0.5, high: 0.34 }, DIST = [30, 40, 50, 60, 70, 80, 100, 120, 150, 200, 250, 300], KEY = 'tgk.codriver';
  var v = function (x) { return typeof x === 'function' ? x() : x; }, buf = null, asked = 0, live = [], G = null, forT = null, gi = 0, until = 0, lastI = -1, lastT = -1, fin = false;
  var get = function () { var s = null; try { s = localStorage.getItem(KEY); } catch (e) { } return VOL[s] === undefined ? 'med' : s; };
  /* ONE short call for one corner (Jon, 30 Dec 2026: "the copilot gives too much information at one time its hard to keep up"). No joined corners, no distances, no "long" or "opens". Left out: nearly flat sixes, crests, bumps, changes of road. Said: every other corner, "tightens", jump, water, narrows, ice */
  function clip(n) { if (n.dir) return n.sev > 5 ? null : (n.dir > 0 ? 'R' : 'L') + n.sev + (n.mod === 'TIGHTENS' ? 'T' : ''); return /^(JUMP|WATER|NARROWS|ICE)$/.test(n.nm) ? n.nm : null; }
  function groups(t) { var o = []; TGKRallyNotes(t).forEach(function (n) { var k = clip(n); if (k && TAB[k]) o.push({ i: n.i, end: n.i1, k: [k], len: TAB[k][1], hard: n.dir ? n.sev : 4 }); }); return o; }
  function hush() { live.forEach(function (s) { try { s.stop(); } catch (e) { } }); live = []; until = 0; var A = window.__cdAud && window.__cdAud(); if (A && A.duck) A.duck(1, 0, 0); }
  /* the file is read once at 24 kHz, and only the calls this stage uses are kept (a few MB, not the whole recording) */
  function load(ctx) { if (buf || asked && Date.now() - asked < 8000) return; asked = Date.now(); var G0 = G, O = window.OfflineAudioContext || window.webkitOfflineAudioContext, dec = O ? new O(1, 24000, 24000) : ctx;
    fetch('assets/codriver/a.mp3?v=/*VER*/').then(function (r) { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(function (b) { dec.decodeAudioData(b, function (x) { var o = {}, c = x.getChannelData(0), R = x.sampleRate; if (G0 !== G) return; G.forEach(function (g) { g.k.forEach(function (k) { if (o[k]) return; var p = TAB[k], n = Math.ceil((p[1] + 0.08) * R), y = ctx.createBuffer(1, n, R); y.getChannelData(0).set(c.subarray(Math.floor(p[0] * R), Math.floor(p[0] * R) + n)); o[k] = y; }); }); buf = o; }, function () { }); }).catch(function () { }); }
  /* heard over the engine (Jon: "too quiet even on loud"): through a limiter of its own, so loud does not crackle, and the engine steps back while he speaks. The game's sound level moves him less than it moves the engine */
  function say(A, g) { var at = A.ctx.currentTime + 0.03, lv = get(), t0 = at, L = A.out._cd; if (!L) { L = A.out._cd = A.ctx.createDynamicsCompressor(); L.threshold.value = -12; L.knee.value = 6; L.ratio.value = 12; L.attack.value = 0.003; L.release.value = 0.12; L.post = A.ctx.createGain(); L.connect(L.post); L.post.connect(A.out); } L.post.gain.value = lv === 'high' ? 1.35 : lv === 'med' ? 1.15 : 1;
    var gain = A.ctx.createGain(); gain.gain.value = VOL[lv] * Math.sqrt(A.vol / 0.7); gain.connect(L); live = live.filter(function (s) { return !s.over; });
    g.k.forEach(function (k) { var s = A.ctx.createBufferSource(); s.buffer = buf[k]; s.connect(gain); s.onended = function () { s.over = true; }; s.start(at); live.push(s); at += TAB[k][1] + 0.03; }); until = at; if (A.duck) A.duck(DUCK[lv], t0, at); (window.__cdLog = window.__cdLog || []).push([lastT, g.i, g.k.join(' ')]); if (window.__cdLog.length > 80) window.__cdLog.shift(); }
  function tick() { var s = null, t = null, st = 'menu', A = window.__cdAud ? window.__cdAud() : null; try { st = v(__tgk.state); s = v(__tgk.simRef); t = v(__tgk.trackRef); } catch (e) { }
    if (!A || get() === 'off') { if (live.length) hush(); return; } 
    if (t && t.rally) { if (forT !== t) { hush(); forT = t; G = groups(t); buf = null; asked = 0; gi = 0; lastI = lastT = -1; } if (!buf) load(A.ctx); }       /* already on the menu: the first corner comes soon after the start */
    if (!t || !t.rally || !s || st !== 'racing' && st !== 'countdown' || s.phase === 'finished' || A.rv || !A.on) { if (live.length) hush(); return; }
    if (!buf) return; var i = s.idx || 0, k;
    if (s.tick < lastT || i < lastI - 12) { hush(); for (gi = 0; gi < G.length && G[gi].i <= i; gi++); }       /* a restart, or put back on the road further back */
    lastT = s.tick; lastI = i; if (s.phase !== 'racing') return; var now = A.ctx.currentTime; if (now < until) return;
    while (gi < G.length) { var g = G[gi], n = G[gi + 1], sp = Math.max(14, Math.abs(s.u || 0)), left = (g.i - i) * 3 / sp; if (left < g.len * 0.7) { gi++; continue; }       /* too late: left out, the next one matters more */
      if (left > g.len + 2.4) return; if (n && n.hard < g.hard && n.hard <= 3 && (n.i - i) * 3 / sp < g.len + 0.45 + n.len + 0.8) { gi++; continue; }       /* no time for both: the tighter corner is the one he says */
      say(A, g); until += 0.45; gi++; return; } }
  setInterval(tick, 60);
  /* the switch: on the pause menu and in Settings */
  function row(id, cls, before) { if (!before || document.getElementById(id)) return; var d = document.createElement('div'); d.className = cls; d.innerHTML = '<span>Co-driver voice</span><select id="' + id + '" aria-label="Co-driver voice"><option value="off">Off</option><option value="low">Quiet</option><option value="med">Normal</option><option value="high">Loud</option></select>'; before.parentNode.insertBefore(d, before.nextSibling);
    var e = d.querySelector('select'); e.value = get(); e.addEventListener('change', function () { try { localStorage.setItem(KEY, e.value); } catch (x) { } ['cdSel', 'cdMenu'].forEach(function (q) { var y = document.getElementById(q); if (y) y.value = e.value; }); }); }
  function rows() { var a = document.getElementById('sndSel'), b = document.getElementById('sndMenu'); row('cdSel', 'row', a && a.closest('.row')); row('cdMenu', 'srow', b && b.closest('.srow')); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', rows); else rows();
  window.__cdGroups = groups;
})();
