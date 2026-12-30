/* THE CO-DRIVER (tools/co-driver): reads the stage's own pace notes, the same ones the screen shows (TGKRallyNotes). Sound only: reads the car, writes nothing.
   Calls that belong together are joined ("left five into right five, eighty"). A call begins so that it is over about 3 s before the corner; one that would come too late is left out. */
(function () { 'use strict';
  var TAB = /*TAB*/{}, VOL = { off: 0, low: 0.55, med: 1, high: 1.6 }, DIST = [30, 40, 50, 60, 70, 80, 100, 120, 150, 200, 250, 300], KEY = 'tgk.codriver';
  var v = function (x) { return typeof x === 'function' ? x() : x; }, buf = null, asked = 0, live = [], G = null, forT = null, gi = 0, until = 0, lastI = -1, lastT = -1, fin = false;
  var get = function () { var s = null; try { s = localStorage.getItem(KEY); } catch (e) { } return VOL[s] === undefined ? 'med' : s; };
  function clip(n, linked) { var k = n.dir ? (n.dir > 0 ? 'R' : 'L') + n.sev + (/^(LONG|TIGHTENS|OPENS)$/.test(n.mod) ? n.mod.charAt(0) : '') : n.nm || 'CREST'; k = (linked ? '>' : '') + k; return TAB[k] ? k : null; }
  function groups(t) { var L = TGKRallyNotes(t), o = [], i, q, g, gap, d; for (i = 0; i < L.length; i++) { g = { i: L[i].i, end: L[i].i1, k: [clip(L[i])], n: 1 };
      while (i + 1 < L.length && g.n < 3 && (L[i + 1].i - g.end) * 3 < 28) { i++; q = L[i]; g.k.push(clip(q, true)); g.end = Math.max(g.end, q.i1); g.n++; }
      gap = i + 1 < L.length ? (L[i + 1].i - g.end) * 3 : 0; if (gap >= 28) { d = DIST.reduce(function (a, b) { return Math.abs(b - gap) < Math.abs(a - gap) ? b : a; }); g.k.push(String(d)); } if (i + 1 >= L.length) g.k.push('FIN');
      g.k = g.k.filter(function (k) { return k && TAB[k]; }); g.len = g.k.reduce(function (s, k) { return s + TAB[k][1] + 0.03; }, 0); if (g.k.length) o.push(g); } return o; }
  function hush() { live.forEach(function (s) { try { s.stop(); } catch (e) { } }); live = []; until = 0; }
  /* the file is read once at 24 kHz, and only the calls this stage uses are kept (a few MB, not the whole recording) */
  function load(ctx) { if (buf || asked && Date.now() - asked < 8000) return; asked = Date.now(); var G0 = G, O = window.OfflineAudioContext || window.webkitOfflineAudioContext, dec = O ? new O(1, 24000, 24000) : ctx;
    fetch('assets/codriver/a.mp3?v=/*VER*/').then(function (r) { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(function (b) { dec.decodeAudioData(b, function (x) { var o = {}, c = x.getChannelData(0), R = x.sampleRate; if (G0 !== G) return; G.forEach(function (g) { g.k.forEach(function (k) { if (o[k]) return; var p = TAB[k], n = Math.ceil((p[1] + 0.08) * R), y = ctx.createBuffer(1, n, R); y.getChannelData(0).set(c.subarray(Math.floor(p[0] * R), Math.floor(p[0] * R) + n)); o[k] = y; }); }); buf = o; }, function () { }); }).catch(function () { }); }
  function say(A, g) { var at = A.ctx.currentTime + 0.03, gain = A.ctx.createGain(); gain.gain.value = 0.9 * VOL[get()] * A.vol; gain.connect(A.out); live = live.filter(function (s) { return !s.over; });
    g.k.forEach(function (k) { var s = A.ctx.createBufferSource(); s.buffer = buf[k]; s.connect(gain); s.onended = function () { s.over = true; }; s.start(at); live.push(s); at += TAB[k][1] + 0.03; }); until = at; (window.__cdLog = window.__cdLog || []).push([lastT, g.i, g.k.join(' ')]); if (window.__cdLog.length > 80) window.__cdLog.shift(); }
  function tick() { var s = null, t = null, st = 'menu', A = window.__cdAud ? window.__cdAud() : null; try { st = v(__tgk.state); s = v(__tgk.simRef); t = v(__tgk.trackRef); } catch (e) { }
    if (!A || get() === 'off') { if (live.length) hush(); return; } 
    if (t && t.rally) { if (forT !== t) { hush(); forT = t; G = groups(t); buf = null; asked = 0; gi = 0; lastI = lastT = -1; } if (!buf) load(A.ctx); }       /* already on the menu: the first corner comes soon after the start */
    if (!t || !t.rally || !s || st !== 'racing' && st !== 'countdown' || s.phase === 'finished' || A.rv || !A.on) { if (live.length) hush(); return; }
    if (!buf) return; var i = s.idx || 0, k;
    if (s.tick < lastT || i < lastI - 12) { hush(); for (gi = 0; gi < G.length && G[gi].i <= i; gi++); }       /* a restart, or put back on the road further back */
    lastT = s.tick; lastI = i; if (s.phase !== 'racing') return; var now = A.ctx.currentTime; if (now < until) return;
    while (gi < G.length) { var g = G[gi], left = (g.i - i) * 3 / Math.max(14, Math.abs(s.u || 0)); if (left < 0.5) { gi++; continue; } if (left <= g.len + 3) { if (left < g.len + 0.4 && g.k.length > 1 && /^\d+$/.test(g.k[g.k.length - 1])) g = { i: g.i, k: g.k.slice(0, -1) };       /* short of time: the distance is left out */ say(A, g); gi++; } return; } }
  setInterval(tick, 60);
  /* the switch: on the pause menu and in Settings */
  function row(id, cls, before) { if (!before || document.getElementById(id)) return; var d = document.createElement('div'); d.className = cls; d.innerHTML = '<span>Co-driver voice</span><select id="' + id + '" aria-label="Co-driver voice"><option value="off">Off</option><option value="low">Quiet</option><option value="med">Normal</option><option value="high">Loud</option></select>'; before.parentNode.insertBefore(d, before.nextSibling);
    var e = d.querySelector('select'); e.value = get(); e.addEventListener('change', function () { try { localStorage.setItem(KEY, e.value); } catch (x) { } ['cdSel', 'cdMenu'].forEach(function (q) { var y = document.getElementById(q); if (y) y.value = e.value; }); }); }
  function rows() { var a = document.getElementById('sndSel'), b = document.getElementById('sndMenu'); row('cdSel', 'row', a && a.closest('.row')); row('cdMenu', 'srow', b && b.closest('.srow')); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', rows); else rows();
  window.__cdGroups = groups;
})();
