"""(SETTINGS, Jon 2027-01-01 13:45) one set of settings for all four games, saved with the account, and a keyboard of your own. index.html and rally.html; the work is in assets/settings/prefs.js.
  python3 -B tools/settings-save.py          once: wires both pages
  python3 -B tools/settings-save.py stamp    after any change to prefs.js"""
import hashlib, pathlib, re, sys
R = pathlib.Path(__file__).resolve().parents[1]; V = hashlib.sha256((R / 'assets/settings/prefs.js').read_bytes()).hexdigest()[:8]; TAG = '<script src="assets/settings/prefs.js?v=%s"></script>' % V
def rp(s, a, b):
    assert s.count(a) == 1, (s.count(a), a[:120]); return s.replace(a, b)
for f in ('index.html', 'rally.html'):
    p = R / f; s = p.read_bytes().decode(); rally = f == 'rally.html'
    if 'assets/settings/prefs.js' in s: s = re.sub(r'assets/settings/prefs\.js\?v=\w+', 'assets/settings/prefs.js?v=' + V, s); p.write_bytes(s.encode()); continue
    # the store: every change of a setting is noted with its time
    i = s.index("  var mem = {}, persisted = false;"); j = s.rindex('<script>', 0, i); s = s[:j] + TAG + s[j:]
    s = rp(s, "  var coarse = false; try { coarse = window.matchMedia('(pointer: coarse)').matches; } catch (e) { }\n", "  var PRF = window.TGKPrefs || null; try { if (PRF) PRF.attach(store, { " + ("skip: ['ghost', 'cam2'], " if rally else "") + "changed: function () { prefPush(); } }); } catch (e) { PRF = null; }       /* (SETTINGS) assets/settings/prefs.js */\n  var coarse = false; try { coarse = window.matchMedia('(pointer: coarse)').matches; } catch (e) { }\n")
    # the account
    s = rp(s, "  function profileLocal() { return { v: 1,", """  var prefTimer = 0;
  function prefPush() { clearTimeout(prefTimer); prefTimer = setTimeout(function again() { if (state !== 'menu' && state !== 'results') { prefTimer = setTimeout(again, 4000); return; } schedulePush(); }, 300); }       /* never while racing */
  function prefLoad() {       /* the settings as they stand in the store, put to use */
    var g = store.get, J = function (k) { try { return JSON.parse(g(k) || 'null'); } catch (e) { return null; } };
    unitsKmh = g('tgk.units') === 'kmh'; hudMode = ['full', 'timer', 'off'].indexOf(g('tgk.hud')) >= 0 ? g('tgk.hud') : 'full'; miniOn = g('tgk.mini') !== '0'; miniAll = g('tgk.miniView') === 'all'; shakeOn = g('tgk.shake') !== '0'; hapticsOn = g('tgk.haptics') !== '0';
    steerSens = parseFloat(g('tgk.sens')) || 1; fbGain = parseFloat(g('tgk.fb')) || 0; wLock = parseInt(g('tgk.wlock'), 10) || 0; wRange = parseInt(g('tgk.wrange'), 10) || 900;
    RIG.box = ['manual', 'all'].indexOf(g('tgk.rigbox')) >= 0 ? g('tgk.rigbox') : 'auto'; RIG.direct = g('tgk.rigdir') === '1'; RIG.cl = J('tgk.rigcl'); RIG.pad = J('tgk.rigpad'); RIG.h = J('tgk.righ'); HBM = J('tgk.padhb'); if (HBM && HBM.type === 'axis' && HBM.v !== 2) HBM = null;
    var q = J('tgk.rig2'); if (PAD.map && JSON.stringify(q) !== JSON.stringify(PAD.map)) { PAD.sig = ''; PAD.map = null; }
    var ff = J('tgk.ffb'); if (ff) { FFB.str = C.clamp(+ff.str || 0, 0, 100); FFB.k = C.clamp(Math.round(+ff.k || 1), 1, 15); FFB.d = C.clamp(Math.round(+ff.d || 0), 0, 15); FFB.spd = ff.spd !== false; FFB.want = !!ff.on; }
    var sl = g('tgk.sound') || 'med'; if (sl !== soundLevel && SND[sl] !== undefined) { soundLevel = sl; if (aud) { aud.setVolume(soundVol()); aud.setMuted(sl === 'off'); } }
    for (var i = 0, cv = g('tgk.cam2'); i < CAMS.length; i++) if (CAMS[i].id === cv && !CAMS[i].rv && !rv) camMode = i;
    keysBuild(); var put = function (id, v) { var e = document.getElementById(id); if (e) e.value = v; }; put('rigBoxSel', RIG.box); put('rigDirSel', RIG.direct ? '1' : '0'); put('mirSel', g('tgk.mirrors') === 'off' ? 'off' : 'on'); put('mirMenu', g('tgk.mirrors') === 'off' ? 'off' : 'on'); var cm = ({ '0': '0', '0.5': '0.5', '1.5': '1.5' })[g('tgk.cockmove')] || '1'; put('cockSel', cm); HEAD.amt = parseFloat(cm); noticeLevel = ['full', 'min', 'off'].indexOf(g('tgk.notices')) >= 0 ? g('tgk.notices') : (coarse ? 'min' : 'full'); put('noticeSel', noticeLevel);
    try { applyHudPrefs(); syncSettingsUi(); } catch (e) { }
  }
  function prefTake(P) { if (!PRF || !P || (state !== 'menu' && state !== 'results')) return; if (PRF.take(P).length) prefLoad(); }
  window.addEventListener('pageshow', function (e) { if (e.persisted && PRF && state === 'menu') { try { PRF.reload(); prefLoad(); } catch (x) { } } });       /* back from Rally with this page still in memory */
  function profileLocal() { return { v: 1, prefs: PRF ? PRF.out() : undefined,""")
    s = rp(s, "  function applyProfile(P, force) {\n    var changed = false;\n", "  function applyProfile(P, force) {\n    var changed = false; try { prefTake(P.prefs); } catch (e) { }\n")
    s = rp(s, "syncBusy) return Promise.resolve(null); syncBusy = true; setSyncState('syncing');", "syncBusy) return Promise.resolve(null); syncBusy = true; setSyncState('syncing'); try { if (PRF && PRF.owner(subOf(auth.token))) prefLoad(); } catch (e) { }")
    s = rp(s, "'Log in to keep your garage, paint and achievements on every device you use.'", "'Log in to keep your garage, paint, achievements and settings on every device you use.'")
    s = rp(s, "Your garage, paint and achievements follow you to any device you log in on.", "Your garage, paint, achievements and settings follow you to any device you log in on.")
    # a wheel or controller that was set up before
    s = rp(s, "var wasRig = String(PAD.sig || '').indexOf('rig:') === 0; PAD.sig = sig;", "var wasRig = String(PAD.sig || '').indexOf('rig:') === 0; PAD.sig = sig; try { if (PRF && PRF.find([].slice.call(list).filter(function (x) { return x && x.connected; }).map(function (x) { return x.id; })).length) { PAD.map = null; prefLoad(); PAD.sig = sig; } } catch (e) { }")
    # the keyboard
    i = s.index("  var KEYMAP = {"); j = s.index('\n', i) + 1
    s = s[:j] + """  var KEYACT = { KeyE: 'up', KeyQ: 'down', KeyC: 'cam', KeyF: 'restart', Backspace: 'restart', KeyM: 'mute' };       /* (SETTINGS) what the other keys do; both lists follow the player's own keys */
  function keysBuild() { if (!PRF) return; var m = PRF.keys.map(), bit = { gas: B.THR, brake: B.BRK, left: B.LEFT, right: B.RIGHT, hb: B.HB, recover: B.RECOVER, clutch: 15728640 }, k; for (k in KEYMAP) delete KEYMAP[k]; KEYACT = {}; for (k in m) if (bit[m[k]]) KEYMAP[k] = bit[m[k]]; else KEYACT[k] = m[k]; keyBits = 0; }
  try { keysBuild(); } catch (e) { }
""" + s[j:]
    s = rp(s, "if (e.code === 'KeyF' || e.code === 'Backspace' || (e.code === 'Enter'", "if (KEYACT[e.code] === 'restart' || (e.code === 'Enter'")
    s = rp(s, "else if ((e.code === 'KeyE' || e.code === 'KeyQ') && ownGears()) rigShift(e.code === 'KeyE' ? 1 : -1);", "else if ((KEYACT[e.code] === 'up' || KEYACT[e.code] === 'down') && ownGears()) rigShift(KEYACT[e.code] === 'up' ? 1 : -1);")
    s = rp(s, "    else if (e.code === 'KeyC') cycleCamera();\n", "    else if (KEYACT[e.code] === 'cam') cycleCamera();\n    else if (KEYACT[e.code] === 'mute') { setSound(soundLevel === 'off' ? 'med' : 'off'); toast(soundLevel === 'off' ? 'Sound off' : 'Sound on'); }\n    else if (KEYACT[e.code]) return;\n")
    s = rp(s, "    else if (e.code === 'KeyM') { setSound(soundLevel === 'off' ? 'med' : 'off'); toast(soundLevel === 'off' ? 'Sound off' : 'Sound on'); }\n", "")
    s = rp(s, '    <div class="srow" id="rigBoxRow">', '    <div class="srow" id="keysRow"><span>Keyboard keys</span><button type="button" class="btn2" id="keysOpen">Set your keys</button></div>\n    <div class="srow" id="rigBoxRow">')
    s = rp(s, "Keyboard: Shift, E and Q. Reverse:", "Keyboard: see Keyboard keys. Reverse:")
    s = rp(s, '<section id="linesSheet" class="sheet hidden"', '''<style>.srow .kkey{flex:0 0 auto;width:auto;min-width:92px;min-height:40px;padding:6px 10px;white-space:nowrap}.srow .kkey.kno{opacity:.45}.srow .kkey.kask{border-color:var(--org);color:var(--org-hi);opacity:1}#keysMsg{min-height:22px;font-size:14px;font-weight:600;margin:6px 0}@media (max-width:420px){.srow .kkey{min-width:74px;padding:6px}}</style>
<section id="keysSheet" class="sheet hidden" role="dialog" aria-label="Keyboard keys">
  <div class="card"><div class="check" aria-hidden="true"></div><div class="body">
    <h2>Keyboard keys</h2><div class="meta">Press a button, then the key you want. They work in all four games. Esc pauses and Enter starts a race, always.</div>
    <div id="keysMsg" role="status" aria-live="polite"></div>
    <div id="keysList"></div>
    <div class="meta" id="keysSaved" style="margin-top:10px"></div>
    <div class="btnrow"><button type="button" class="btn2" id="keysReset">Normal keys</button><button type="button" class="btn2" id="keysClose">Done</button></div>
  </div></div>
</section>
<section id="linesSheet" class="sheet hidden"''')
    s = rp(s, "    $('pSettings').addEventListener('click', openSettings);\n", """    $('pSettings').addEventListener('click', openSettings);
    (function () { if (!PRF) { $('keysRow').style.display = 'none'; return; } var fine = !coarse; try { fine = fine || window.matchMedia('(any-pointer: fine)').matches; } catch (e) { } if (!fine) $('keysRow').style.display = 'none';       /* a phone has no keyboard */
      var show = function () { PRF.keys.ui($('keysList'), $('keysMsg'), keysBuild); };
      $('keysOpen').addEventListener('click', function () { $('keysMsg').textContent = ''; $('keysSaved').textContent = loggedIn() ? 'Saved to your account.' : 'Saved on this device. Log in to have them everywhere.'; show(); $('settingsSheet').classList.add('hidden'); $('keysSheet').classList.remove('hidden'); });
      $('keysReset').addEventListener('click', function () { PRF.keys.reset(); keysBuild(); show(); $('keysMsg').textContent = 'The normal keys are back.'; });
      $('keysClose').addEventListener('click', function (e) { if (PRF.keys.stop() && !e.isTrusted) { $('keysMsg').textContent = ''; show(); return; }       /* Esc while a key is asked for: only that is left */ $('keysSheet').classList.add('hidden'); openSettings(); }); })();
""")
    s = rp(s, "var DISMISS = { acctSheet: 'acctClose',", "var DISMISS = { keysSheet: 'keysClose', acctSheet: 'acctClose',")
    if rally:
        s = rp(s, "Not in use yet: only when __rallyShare is set before this.", "In use since 2027-01-01.")
        s = rp(s, "    var SHARED = /^tgk\\.(quality|", "    window.__rallyShare = true; var SHARED = /^tgk\\.(keys|notices|prefT|prefOwner|hw|quality|")
    p.write_bytes(s.encode())
