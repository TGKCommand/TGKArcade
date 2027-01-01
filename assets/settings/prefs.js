/* TGK DAILY RACE: a player's settings. Saved on the device as always, and with the account too, each with the time it was last changed: the newest wins, setting by setting. Used by index.html and rally.html.
   Not with the account, because they belong to the device: graphics quality, touch steering, on-screen buttons. Wheel and controller buttons are kept per wheel or controller. Nothing here reaches the driving. */
window.TGKPrefs = (function () {
  'use strict';
  var SYNC = ['sound', 'quick', 'units', 'haptics', 'shake', 'hud', 'mini', 'miniView', 'mirrors', 'notices', 'cockmove', 'sens', 'fb', 'ffb', 'padgain', 'wlock', 'wrange', 'rigbox', 'rigdir', 'keys', 'ghost', 'cam2'], HW = ['rig2', 'rigparts', 'padhb', 'rigcl', 'rigpad', 'righ'];
  var S = null, raw = null, opt = {}, T = {}, H = {}, has = function (o, k) { return Object.prototype.hasOwnProperty.call(o, k); }, MAX = 1500;
  function obj(k) { try { var v = JSON.parse(S.get(k) || 'null'); return v && typeof v === 'object' && !Array.isArray(v) ? v : {}; } catch (e) { return {}; } }
  function keep() { raw('tgk.prefT', JSON.stringify(T)); raw('tgk.hw', JSON.stringify(H)); }
  function use(n) { return SYNC.indexOf(n) >= 0 && (opt.skip || []).indexOf(n) < 0; }
  /** the wheels and controllers a saved button or pedal belongs to */
  function ids(v) { var out = []; (function walk(x) { if (!x || typeof x !== 'object') return; for (var k in x) { if (k === 'id' && typeof x[k] === 'string') { if (out.indexOf(x[k]) < 0) out.push(x[k]); } else walk(x[k]); } })((function () { try { return JSON.parse(v); } catch (e) { return null; } })()); return out.sort(); }
  function hwKey(n, v) { var l = ids(v).join('|'), h = 5381, i; if (!l) return null; for (i = 0; i < l.length; i++) h = (h * 33 ^ l.charCodeAt(i)) >>> 0; return n + '@' + h.toString(36); }
  function hwNote(n, v, old, t) { var k = hwKey(n, v) || hwKey(n, old); if (!k || String(v).length > MAX) return; H[k] = [String(v), t]; var L = Object.keys(H); if (L.length > 36) { L.sort(function (a, b) { return H[a][1] - H[b][1]; }); delete H[L[0]]; } }
  function load() { T = obj('tgk.prefT'); H = obj('tgk.hw'); var n0 = Object.keys(H).length; HW.forEach(function (n) { var v = S.get('tgk.' + n), k = v && hwKey(n, v); if (k && !has(H, k)) hwNote(n, v, null, 1); }); if (Object.keys(H).length !== n0) keep(); }
  /** store: the page's own. o.skip: settings this page keeps for itself; o.changed: called when the player changes one */
  function attach(store, o) { S = store; opt = o || {}; raw = store.set; load();
    store.set = function (k, v) { var n = String(k).slice(4), a = use(n), b = HW.indexOf(n) >= 0; if (String(k).slice(0, 4) !== 'tgk.' || (!a && !b)) return raw(k, v);
      var old = S.get(k); raw(k, v); if (old === String(v)) return; if (a) T[n] = Date.now(); else hwNote(n, v, old, Date.now()); keep(); if (opt.changed) opt.changed(); }; }
  /** what goes to the account: name -> [value, when]. A setting from before this existed counts as the oldest */
  function out() { var o = {}; SYNC.forEach(function (n) { if (!use(n)) return; var v = S.get('tgk.' + n); if (v !== null && v.length <= MAX) o[n] = [v, T[n] || 1]; }); for (var k in H) o[k] = H[k]; return o; }
  /** what came from the account: takes over what is newer there. Gives the names that changed here */
  function take(P) { var ch = [], n, e; if (!S || !P || typeof P !== 'object') return ch;
    for (n in P) { if (!has(P, n)) continue; e = P[n]; if (!Array.isArray(e) || typeof e[0] !== 'string' || e[0].length > MAX || !(e[1] > 0)) continue;
      if (n.indexOf('@') > 0) { if (HW.indexOf(n.split('@')[0]) >= 0 && (!has(H, n) || e[1] > H[n][1] || (e[1] === H[n][1] && e[0] !== H[n][0]))) { var b = n.split('@')[0], cur = S.get('tgk.' + b); H[n] = [e[0], e[1]]; if (cur && hwKey(b, cur) === n && cur !== e[0]) { raw('tgk.' + b, e[0]); ch.push(b); } } continue; }
      if (!use(n)) continue; var v = S.get('tgk.' + n), t = T[n] || (v === null ? 0 : 1); if (e[1] < t) continue; T[n] = e[1]; if (v !== e[0]) { raw('tgk.' + n, e[0]); ch.push(n); } }
    keep(); return ch; }
  /** a wheel or controller was connected: its own setup, when the one in use is for another */
  function find(list) { var ch = []; if (!S) return ch; HW.forEach(function (n) { var on = function (v) { var l = ids(v); return l.length > 0 && l.every(function (i) { return list.indexOf(i) >= 0; }); }, cur = S.get('tgk.' + n), best = null, k; if (cur && on(cur)) return;
      for (k in H) if (k.split('@')[0] === n && on(H[k][0]) && (!best || H[k][1] > best[1])) best = H[k]; if (best && best[0] !== cur) { raw('tgk.' + n, best[0]); ch.push(n); } }); return ch; }
  /** who the settings on this device belong to. Somebody else logging in starts from the normal settings, never from the last person's */
  function owner(uid) { if (!S || !uid) return false; var was = S.get('tgk.prefOwner'); if (was === uid) return false; raw('tgk.prefOwner', uid); if (!was) return false; SYNC.forEach(function (n) { S.del('tgk.' + n); }); T = {}; keep(); return true; }

  /* ---- the keyboard: two keys for each thing. Only what differs from the normal keys is saved ---- */
  var ACT = [['gas', 'Gas', ['KeyW', 'ArrowUp']], ['brake', 'Brake', ['KeyS', 'ArrowDown']], ['left', 'Steer left', ['KeyA', 'ArrowLeft']], ['right', 'Steer right', ['KeyD', 'ArrowRight']], ['hb', 'Handbrake', ['Space', '']], ['up', 'Shift up', ['KeyE', '']], ['down', 'Shift down, reverse', ['KeyQ', '']], ['clutch', 'Clutch', ['ShiftLeft', 'ShiftRight']], ['recover', 'Recover the car', ['KeyR', '']], ['restart', 'Restart the race', ['KeyF', 'Backspace']], ['cam', 'Camera', ['KeyC', '']], ['mute', 'Sound on or off', ['KeyM', '']]];
  var BAD = /^(Escape|Enter|NumpadEnter|Tab|Alt\w*|Meta\w*|OS\w*|ContextMenu|CapsLock|F\d+|Unidentified|)$/, OK = /^[A-Za-z0-9]{0,24}$/;
  function keysGet() { var c = obj('tgk.keys'), o = {}, seen = {}; ACT.forEach(function (a) { var v = has(c, a[0]) && Array.isArray(c[a[0]]) ? c[a[0]] : a[2]; o[a[0]] = [0, 1].map(function (i) { var k = typeof v[i] === 'string' && OK.test(v[i]) ? v[i] : ''; if (!k || seen[k] || BAD.test(k)) return ''; seen[k] = 1; return k; }); }); return o; }
  function keysMap() { var o = {}, g = keysGet(), a; for (a in g) g[a].forEach(function (k) { if (k) o[k] = a; }); return o; }
  function keysPut(g) { var c = {}; ACT.forEach(function (a) { if (g[a[0]].join() !== a[2].join()) c[a[0]] = g[a[0]]; }); S.set('tgk.keys', JSON.stringify(c)); }
  function label(k) { var N = { '': '+', Space: 'Space', ArrowUp: '\u2191', ArrowDown: '\u2193', ArrowLeft: '\u2190', ArrowRight: '\u2192', ShiftLeft: 'Left Shift', ShiftRight: 'Right Shift', ControlLeft: 'Left Ctrl', ControlRight: 'Right Ctrl', Semicolon: ';', Quote: "'", Comma: ',', Period: '.', Slash: '/', Backslash: '\\', BracketLeft: '[', BracketRight: ']', Minus: '-', Equal: '=', Backquote: '`' }; if (has(N, k)) return N[k]; return (/^Key[A-Z]$/.test(k) ? k.slice(3) : /^Digit\d$/.test(k) ? k.slice(5) : k.replace(/([a-z])([A-Z0-9])/g, '$1 $2')); }
  var ask = null;
  function stop() { if (!ask) return false; window.removeEventListener('keydown', ask, true); ask = null; return true; }
  /** the list of keys in box; msg: where to say what happened; done: the keys changed */
  function keysUi(box, msg, done) { stop(); var g = keysGet(); box.textContent = '';
    ACT.forEach(function (a) { var r = document.createElement('div'), s = document.createElement('span'); r.className = 'srow'; s.textContent = a[1]; r.appendChild(s);
      [0, 1].forEach(function (i) { var b = document.createElement('button'), k = g[a[0]][i]; b.type = 'button'; b.className = 'btn2 kkey' + (k ? '' : ' kno'); b.textContent = label(k); b.setAttribute('aria-label', a[1] + ', key ' + (i + 1) + ': ' + (k ? label(k) : 'none')); b.setAttribute('data-key', a[0] + i); r.appendChild(b);
        b.addEventListener('click', function () { keysUi(box, msg, done); b = box.querySelector('[data-key="' + a[0] + i + '"]'); b.textContent = 'Press a key'; b.classList.add('kask'); msg.textContent = a[1] + ': press the key you want. Esc to leave it.' + (k ? ' Delete to clear it.' : '');
          ask = function (e) { e.preventDefault(); e.stopImmediatePropagation(); if (e.repeat) return; var c = e.code || '', say = ''; if (c === 'Escape') { keysUi(box, msg, done); msg.textContent = ''; return; }
            if (c === 'Delete') { g[a[0]][i] = ''; say = a[1] + ' has one key less.'; }
            else if (BAD.test(c) || !OK.test(c)) { msg.textContent = 'That key cannot be used. Try another one.'; return; }
            else { ACT.forEach(function (x) { [0, 1].forEach(function (j) { if (g[x[0]][j] === c && !(x[0] === a[0] && j === i)) { g[x[0]][j] = k; if (x[0] !== a[0]) say = ' ' + x[1] + (k ? ' is now ' + label(k) + '.' : ' no longer has that key.'); } }); }); g[a[0]][i] = c; say = a[1] + ' is now ' + label(c) + '.' + say; }
            keysPut(g); done(); keysUi(box, msg, done); msg.textContent = say; var f = box.querySelector('[data-key="' + a[0] + i + '"]'); if (f) f.focus(); };
          window.addEventListener('keydown', ask, true); b.focus(); }); });
      box.appendChild(r); }); }
  function keysReset() { var c = {}; ACT.forEach(function (a) { c[a[0]] = a[2].slice(); }); keysPut(c); }
  return { attach: attach, reload: load, out: out, take: take, find: find, owner: owner, keys: { get: keysGet, map: keysMap, ui: keysUi, stop: stop, reset: keysReset, label: label } };
})();
