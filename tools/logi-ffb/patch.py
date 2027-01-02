#!/usr/bin/env python3
"""Force feedback for the Logitech G920 (Jon, 2027-01-01 17:42: "i want to get force feedback on the g920 also"). Both pages, feel only. Safe to run twice: python3 -B tools/logi-ffb/patch.py
The motor commands live in assets/rig/logi.js. Here: what the driver should feel, and the panel. The wheel pulls toward where the front tires want to roll (so it turns into a slide by itself), goes light when the front tires slide, gets heavier with speed, and hums on kerbs and loose ground."""
import re, hashlib
V = hashlib.sha256(open('assets/rig/logi.js', 'rb').read()).hexdigest()[:8]
def rp(s, a, b, p):
    assert s.count(a) == 1, (p, s.count(a), a[:100]); return s.replace(a, b)
NEW = """  /* (tools/logi-ffb) Logitech G920 and G923 for Xbox: what the driver feels. The motor commands are in assets/rig/logi.js */
  var LGF = { w: null, c: 0, road: 0, roadAt: 0, bump: 0, bumpAt: 0, t: 0 }; if (ffb0 && ffb0.lg) { FFB.slide = ffb0.slide !== false; FFB.flip = ffb0.flip === true; FFB.road = ffb0.road === undefined ? 50 : C.clamp(+ffb0.road || 0, 0, 100); } else { FFB.slide = true; FFB.flip = false; FFB.road = 50; if (!ffb0) FFB.lgNew = true; }
  function lgSeen() { try { return !!(window.TGKLogi && navigator.hid && (LGF.w || TGKLogi.known(PAD.id) || (PAD.map && TGKLogi.known(PAD.map.steer.id)))); } catch (e) { return false; } }
  function lgFirst() { if (FFB.lgNew && lgSeen()) { FFB.str = 40; FFB.k = 15; FFB.d = 4; FFB.lgNew = false; } }       /* first time on a Logitech: its motor is weaker than a Fanatec base's */
  /** forces now, 0 to 1 */
  function lgFeel(dt) {
    var str = FFB.on ? C.clamp(FFB.str / 100, 0, 1) : 0, f = { sat: str, coef: C.clamp(FFB.k / 15, 0.05, 1), center: 0, damp: str > 0 ? FFB.d / 15 * 0.6 : 0, hum: 0, hz: 25 }, tgt = 0, n = performance.now();
    if (document.hidden) { f.sat = f.damp = 0; return f; }
    f.sat *= ffbScale();
    if (str > 0 && sim && (state === 'racing' || state === 'finishing') && sim.grounded && !sim.rolled) { var au = Math.abs(sim.u), rl = sim.u > 3 ? Math.atan2(sim.v + (sim.r || 0) * 1.3, sim.u) : 0, lock = track.rally ? 0.66 : track.ax ? 0.5 : 1.05, dir = dirOK(), del = typeof sim.dDel === 'number' && !track.ax ? sim.dDel : (sim.steer || 0) * lock * (dir ? 1 : 0.35), slip = Math.abs(del - rl), sp = C.clamp((au - 4) / 8, 0, 1);
      if (FFB.slide) { tgt = C.clamp(rl / lock, -1, 1) * sp * (dir ? 1 : 0.5 * (wLock ? wLock / wRange : 0.45)); if (Math.abs(rl) < 0.03) tgt = 0; if (FFB.flip) tgt = -tgt; }
      f.sat *= 1 - 0.5 * C.clamp((slip - 0.14) / 0.25, 0, 1) * sp;
      var hm = n - LGF.roadAt < 200 ? LGF.road : 0; if (n < LGF.bumpAt) { hm = Math.max(hm, LGF.bump); f.hz = 14; } else f.hz = 16 + 14 * C.clamp(au / 40, 0, 1); f.hum = C.clamp(hm, 0, 1) * str * FFB.road / 100; }
    LGF.c += (tgt - LGF.c) * Math.min(1, dt / 0.07); if (Math.abs(LGF.c) < 0.004) LGF.c = 0;
    f.center = Math.round(LGF.c * 200) / 200; f.sat = Math.round(f.sat * 50) / 50; f.hum = Math.round(f.hum * 20) / 20; f.hz = Math.round(f.hz / 2) * 2; return f;
  }
  function lgTick() { var n = performance.now(), dt = Math.min(0.2, (n - LGF.t) / 1000); LGF.t = n; if (!LGF.w) return; if (!LGF.w.ok) { FFB.log = 'the wheel stopped answering (' + LGF.w.last + '). Press Connect again.'; LGF.w = null; FFB.on = false; return; } var f = lgFeel(dt); LGF.w.set(f); FFB.log = (FFB.on ? 'ON' : 'off') + '  ' + LGF.w.name + ', rotation ' + (LGF.w.range || '?') + ', strength now ' + Math.round(f.sat * 100) + '%, pulls to ' + Math.round(f.center * 100) + '%, hum ' + Math.round(f.hum * 100) + '%' + (LGF.w.last ? '  last problem: ' + LGF.w.last : ''); }
  function lgUse(list, turnOn) { var d = null; list.forEach(function (x) { if (!d && TGKLogi.usable(x)) d = x; }); if (!d) { FFB.log = list.length ? 'The browser sees ' + list[0].productName + ' but not its motor. Close other racing games, unplug the wheel and plug it in again, then press Connect.' : 'no wheel chosen'; return Promise.resolve(false); }
    lgFirst(); if (LGF.w) LGF.w.close(); LGF.w = null; FFB.log = 'talking to the wheel...';
    return TGKLogi.open(d).then(function (w) { LGF.w = w; LGF.t = performance.now(); FFB.on = !!turnOn; lgTick(); return true; }, function (e) { FFB.log = 'could not start it: ' + (e && e.message || e); return false; }); }
"""
for p in ('index.html', 'rally.html'):
    s = open(p, encoding='utf8', newline='').read()
    if 'function lgFeel(' in s: s = re.sub(r'assets/rig/logi\.js\?v=\w+', 'assets/rig/logi.js?v=' + V, s); open(p, 'w', encoding='utf8', newline='').write(s); print(p, 'already in, stamp', V); continue
    s = rp(s, '<script src="assets/settings/prefs.js', '<script src="assets/rig/logi.js?v=' + V + '"></script><script src="assets/settings/prefs.js', p)
    s = rp(s, "  function ffbAllowed() {", NEW + "  function ffbAllowed() { if (lgSeen()) return true;", p)
    s = rp(s, "k: FFB.k, d: FFB.d, spd: FFB.spd }));", "k: FFB.k, d: FFB.d, spd: FFB.spd, lg: 1, slide: FFB.slide, flip: FFB.flip, road: FFB.road }));", p)
    s = rp(s, "  function ffbApply() { if", "  function ffbApply() { if (LGF.w) { lgTick(); return; } if", p)
    s = rp(s, "FFB.on = false; if (!keep) ffbSave();", "FFB.on = false; if (!keep) ffbSave(); if (LGF.w) { LGF.c = 0; LGF.w.off(); FFB.log = 'OFF: wheel released'; return; }", p)
    s = rp(s, "requestDevice({ filters: [{ vendorId: 0x0eb7 }] }).then(function (l) { if (!l || !l.length) { FFB.log = 'no wheel chosen'; return; } return ffbUse", "requestDevice({ filters: [{ vendorId: 0x0eb7 }].concat(window.TGKLogi ? TGKLogi.filters : []) }).then(function (l) { if (!l || !l.length) { FFB.log = 'no wheel chosen'; return; } if (window.TGKLogi && l[0].vendorId === TGKLogi.VID) return lgUse(l, false); return ffbUse", p)
    s = rp(s, "FFB.log = 'wheel disconnected'; } });", "FFB.log = 'wheel disconnected'; } if (LGF.w && e.device === LGF.w.dev) { LGF.w.close(); LGF.w = null; FFB.log = 'wheel disconnected'; } });", p)
    s = rp(s, "    if (FFB.want && ffbAllowed()) navigator.hid.getDevices()", "    if (FFB.want && window.TGKLogi) navigator.hid.getDevices().then(function (l) { l = l.filter(TGKLogi.usable); if (l.length) return lgUse(l, true); }).catch(function () { });\n    if (FFB.want && ffbAllowed()) navigator.hid.getDevices()", p)
    s = rp(s, "setInterval(function () { if (FFB.dev && FFB.on) ffbApply(); }, 120);", "setInterval(function () { if (FFB.dev && FFB.on) ffbApply(); }, 120); setInterval(function () { if (LGF.w && FFB.on) lgTick(); }, 33);", p)
    s = rp(s, "if (FFB.dev) ffbApply(); });\n    window.addEventListener('pagehide', function () {", "if (FFB.dev || (LGF.w && FFB.on)) ffbApply(); });\n    window.addEventListener('pagehide', function () { if (LGF.w) LGF.w.off();", p)
    s = rp(s, "<b style=\"font-size:17px\">Force feedback test</b><br><span style=\"color:#f0b060\">Test feature for Fanatec wheel bases.", "<b style=\"font-size:17px\">Force feedback</b><br><span style=\"color:#f0b060\">For the Logitech G920 and G923 (Xbox version) and Fanatec wheel bases, in Chrome or Edge on a computer.", p)
    s = rp(s, "clearInterval(ffbPanelT); return; } el = document", "clearInterval(ffbPanelT); return; } lgFirst(); el = document", p)
    s = rp(s, "if (!FFB.dev) { FFB.log = 'connect the wheel first'; return; }", "if (!FFB.dev && !LGF.w) { FFB.log = 'connect the wheel first'; return; }", p)
    s = rp(s, "sp.appendChild(document.createTextNode(' Heavier with speed (light when stopped or in the air)')); el.appendChild(sp);", """sp.appendChild(document.createTextNode(' Heavier with speed (light when stopped or in the air)')); el.appendChild(sp);
    if (lgSeen()) { row('Road feel', 'road', 0, 100, '(hum on kerbs and loose ground, and a knock when you hit something)'); [['slide', ' The wheel turns into a slide by itself'], ['flip', ' Turn the slide pull around (only if the wheel pulls the wrong way in a slide)']].forEach(function (o) { var l = document.createElement('label'), b = document.createElement('input'); l.style.cssText = 'display:block;margin:10px 0'; b.type = 'checkbox'; b.checked = FFB[o[0]]; b.id = 'ffb_' + o[0]; b.addEventListener('change', function () { FFB[o[0]] = b.checked; ffbSave(); }); l.appendChild(b); l.appendChild(document.createTextNode(o[1])); el.appendChild(l); }); }""", p)
    s = rp(s, "if (ffbAllowed()) mk('Force feedback TEST',", "if (ffbAllowed()) mk('Force feedback',", p)
    s = rp(s, '    <div class="srow" id="rigDirRow">', '    <div class="srow" id="ffbRow" style="display:none"><span>Force feedback</span><button type="button" class="btn2" id="ffbOpen">Set up</button></div>\n    <div class="srow" id="rigDirRow">', p)
    s = rp(s, "if ($('rigDirRow')) { $('rigDirRow')", "if ($('ffbRow')) { $('ffbRow').style.display = PAD.map && ffbAllowed() ? '' : 'none'; $('ffbOpen').onclick = function () { ffbPanel(); }; } if ($('rigDirRow')) { $('rigDirRow')", p)
    s = rp(s, "  function buzz(ms) { var k = fbK();", "  function buzz(ms) { var k = fbK(); LGF.bump = C.clamp(ms / 110, 0.3, 1); LGF.bumpAt = performance.now() + Math.max(90, ms * 2);", p)
    s = rp(s, "    var now = performance.now(); if (now - fbLast < 90 ||", "    var now = performance.now(); if (LGF.w) { LGF.road = (Math.min(1, kerb) * 0.7 + loose * 0.4) * (0.35 + 0.65 * C.clamp(speed / 30, 0, 1)); LGF.roadAt = now; } if (now - fbLast < 90 ||", p)
    open(p, 'w', encoding='utf8', newline='').write(s); print(p, 'ok', V)
