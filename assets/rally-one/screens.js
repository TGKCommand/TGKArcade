(function () {
  var v = function (x) { return typeof x === 'function' ? x() : x; }, H = document.getElementById('rlH'), B = document.getElementById('rlN'), key = '', TM = document.querySelector('#hud .timer'); if (TM) TM.appendChild(H);
  function arrow(n) { if (!n.dir) return '<svg viewBox="0 0 92 92" fill="none" stroke="#fff" stroke-width="13"><path d="M6 72Q46 2 86 72"/></svg>';
    var a = [0, 150, 115, 88, 62, 40, 22][n.sev] * Math.PI / 180, x = 46, y = 46, ex = x - Math.sin(a) * 27, ey = y - Math.cos(a) * 27, px = -Math.sin(a), py = -Math.cos(a), nx = -py, ny = px, t = [ex + px * 17, ey + py * 17, ex + nx * 16, ey + ny * 16, ex - nx * 16, ey - ny * 16];
    return '<svg viewBox="0 0 92 92" style="transform:scaleX(' + (n.dir > 0 ? -1 : 1) + ')"><path d="M52 90V60Q52 50 ' + ex.toFixed(1) + ' ' + ey.toFixed(1) + '" fill="none" stroke="#fff" stroke-width="13" stroke-linejoin="round"/><path d="M' + t[0].toFixed(1) + ' ' + t[1].toFixed(1) + 'L' + t[2].toFixed(1) + ' ' + t[3].toFixed(1) + 'L' + t[4].toFixed(1) + ' ' + t[5].toFixed(1) + 'Z" fill="#fff"/></svg>'; }
  function name(n) { return n.dir ? (n.dir > 0 ? 'RIGHT ' : 'LEFT ') + n.sev : n.nm || 'CREST'; }
  function tick() { var s = null, t = null, st = 'menu'; try { st = v(__tgk.state); s = v(__tgk.simRef); t = v(__tgk.trackRef); } catch (e) { }
    var on = !!(t && t.rally && s && (st === 'racing' || st === 'countdown' || s.phase === 'racing' || s.phase === 'countdown') && st !== 'menu' && s.phase !== 'finished'); H.style.display = on ? 'block' : 'none'; if (!on) { key = ''; return; }
    var L = TGKRallyNotes(t), i = 0, m = 0; while (i < L.length && L[i].i1 < s.idx) i++; var a = L[i], b = L[i + 1]; if (!a) { if (key !== 'f') { key = 'f'; B.innerHTML = '<div class="n1"><div><b>TO THE FINISH</b></div></div>'; } return; }
    var d = Math.max(0, Math.round((a.i - s.idx) * 3 / 10) * 10), d2 = b ? Math.max(0, Math.round((b.i - a.i1) * 3 / 10) * 10) : 0, k = i + '|' + d; if (k === key) return; key = k;
    var col = !a.dir ? '#5fb4ff' : a.sev <= 2 ? '#ff4d3d' : a.sev <= 4 ? '#f0b400' : '#5fe08a';
    B.innerHTML = '<div class="n1" style="--k:' + col + '">' + arrow(a) + '<div><b>' + name(a) + '</b><i>' + (a.mod ? a.mod + ' \u00b7 ' : '') + (d > 0 ? d + ' m' : 'NOW') + '</i></div></div>' + (b ? '<div class="n2">' + arrow(b) + '<div><b>' + name(b) + '</b><i>' + (d2 > 25 ? 'then ' + d2 + ' m' : 'into') + '</i></div></div>' : ''); }
  TGKRallyLife.add('screens', function (L9) { if (TM && H.parentNode !== TM) TM.appendChild(H); L9.undo(function () { key = ''; B.innerHTML = ''; H.style.display = 'none'; });
  L9.every(tick, 100); });
})();
