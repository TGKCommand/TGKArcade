"""Sim rig direct input, Stage A controls (the page). See rig13_core.py for the input bits. Rig bits only ever go out on a track with rig13 (Drift for now)."""
CLQ = 15 << 20   # clutch pedal fully in
def apply_client(s):
    def rp(x, y):
        nonlocal s
        if s.count(x) != 1: raise SystemExit('client anchor %d: %s' % (s.count(x), x[:100]))
        s = s.replace(x, y)
    # keyboard: Shift = clutch (full pedal)
    rp("Space: B.HB, KeyR: B.RECOVER };", "Space: B.HB, KeyR: B.RECOVER, ShiftLeft: %d, ShiftRight: %d };       // (RIG13) Shift: clutch (Drift)" % (CLQ, CLQ))
    # rig state, learners and reading, placed after the handbrake mapping
    rp("  function padUI(text) {", r"""  /* ---- (RIG13) sim rig direct input: clutch pedal, manual gears (keys Q / E, paddles or an H-shifter), direct 1:1 steering. Drift only for now. ---- */
  var RIG = { box: 'auto', direct: false, gear: 1, cl: null, pad: null, h: null, cal: null, last: {}, hudK: '' };
  try { RIG.box = store.get('tgk.rigbox') === 'manual' ? 'manual' : 'auto'; RIG.direct = store.get('tgk.rigdir') === '1'; RIG.cl = JSON.parse(store.get('tgk.rigcl') || 'null'); RIG.pad = JSON.parse(store.get('tgk.rigpad') || 'null'); RIG.h = JSON.parse(store.get('tgk.righ') || 'null'); } catch (e) { }
  function rigOK() { return !!(driftMode && track && track.rig13 === true); }
  function rigMaxGear() { return (sim && sim.dCfg && sim.dCfg.gears) ? sim.dCfg.gears.length : 5; }
  function rigShift(d) { if (RIG.box !== 'manual' || !rigOK() || (RIG.h && RIG.h.length)) return; RIG.gear = Math.max(1, Math.min(rigMaxGear(), RIG.gear + d)); }
  function rigBtn(list, m) { if (!m) return false; for (var i = 0; i < list.length; i++) { var p = list[i]; if (!p || !p.connected || p.id !== m.id) continue; if (m.type === 'btn') { var b = p.buttons && p.buttons[m.i]; return !!(b && (b.pressed || b.value > 0.5)); } var v = p.axes ? p.axes[m.i] : undefined; return v !== undefined && (v - m.rest) / ((m.press - m.rest) || 1) > 0.5; } return false; }
  function rigAxis(list, m) { if (!m) return 0; for (var i = 0; i < list.length; i++) { var p = list[i]; if (!p || !p.connected || p.id !== m.id) continue; if (m.type === 'btn') { var b = p.buttons && p.buttons[m.i]; return b && (b.pressed || b.value > 0.5) ? 1 : 0; } var v = p.axes ? p.axes[m.i] : undefined; if (v === undefined) return 0; return C.clamp((v - m.rest) / ((m.press - m.rest) || 1), 0, 1); } return 0; }
  function rigRead(list) {       /* every poll: the clutch pedal amount, paddle presses (each press one gear) and the H-shifter's gate */
    PAD.clq = Math.round(rigAxis(list, RIG.cl) * 15); var e = function (k, on) { var was = RIG.last[k]; RIG.last[k] = on; return on && !was; };
    if (RIG.pad) { if (e('up', rigBtn(list, RIG.pad[0]))) rigShift(1); if (e('dn', rigBtn(list, RIG.pad[1]))) rigShift(-1); }
    if (RIG.h && RIG.h.length) { var g = 7; for (var k = 0; k < RIG.h.length; k++) if (rigBtn(list, RIG.h[k])) { g = k + 1; break; } RIG.hGear = g; } else RIG.hGear = 0;
  }
  function rigGearNow() { if (RIG.box !== 'manual') return 0; if (sim && sim.phase === 'countdown') RIG.gear = 1; if (RIG.hGear) return Math.min(RIG.hGear, 7); return RIG.gear; }
  var RIGSTEPS = { cl: ['Press your CLUTCH pedal all the way, then let it up'], pad: ['Pull the SHIFT UP paddle', 'Pull the SHIFT DOWN paddle'], h: ['Put the shifter in 1st', '2nd', '3rd', '4th', '5th', '6th (or wait to finish)'] };
  function rigLearnStart(kind) { RIG.cal = { kind: kind, step: 0, got: [], t0: performance.now(), base: null, ax: {} }; padUI(RIGSTEPS[kind][0]); }
  function rigLearnTick(list) {
    var c = RIG.cal, i, k, now = performance.now(); if (!c.base) { c.base = {}; for (i = 0; i < list.length; i++) { var g = list[i]; if (g && g.connected) c.base[g.index] = { a: Array.prototype.slice.call(g.axes || []), b: (g.buttons || []).map(function (x) { return !!(x && (x.pressed || x.value > 0.5)); }) }; } return; }
    if (now - c.t0 < 400) return;
    var hit = null; for (i = 0; i < list.length && !hit; i++) { var p = list[i]; if (!p || !p.connected) continue; var bs = c.base[p.index]; if (!bs) continue;
      for (k = 0; k < (p.buttons || []).length && !hit; k++) { var on = !!(p.buttons[k] && (p.buttons[k].pressed || p.buttons[k].value > 0.5)); if (on && !bs.b[k]) hit = { id: p.id, type: 'btn', i: k }; }
      if (!hit && c.kind === 'cl') for (k = 0; k < (p.axes || []).length && !hit; k++) { if (PAD.map && ((p.id === PAD.map.steer.id && k === PAD.map.steer.a) || (p.id === PAD.map.thr.id && k === PAD.map.thr.a) || (p.id === PAD.map.brk.id && k === PAD.map.brk.a))) continue; var v = p.axes[k], r0 = bs.a[k]; if (typeof v !== 'number' || r0 === undefined) continue; var ak = p.index + '#' + k, A = c.ax[ak] || (c.ax[ak] = { mx: 0, far: null }); var dv = Math.abs(v - r0); if (dv > A.mx) { A.mx = dv; A.far = v; } if (A.mx > 0.6 && Math.abs(v - r0) < 0.12) hit = { id: p.id, type: 'axis', i: k, rest: r0, press: A.far }; } }
    if (hit) { c.got.push(hit); c.step++; c.base = null; c.ax = {}; c.t0 = now; if (c.step >= RIGSTEPS[c.kind].length) return rigLearnDone(); padUI(RIGSTEPS[c.kind][c.step] + '  (' + (c.step + 1) + ' of ' + RIGSTEPS[c.kind].length + ')'); return; }
    if (now - c.t0 > 15000) { if (c.kind === 'h' && c.got.length >= 4) return rigLearnDone(); RIG.cal = null; padUI('Nothing found. Nothing was changed.'); setTimeout(function () { padUI(''); }, 2600); }
  }
  function rigLearnDone() { var c = RIG.cal; RIG.cal = null; if (c.kind === 'cl') { RIG.cl = c.got[0]; store.set('tgk.rigcl', JSON.stringify(RIG.cl)); padUI('Clutch pedal set.'); } else if (c.kind === 'pad') { RIG.pad = c.got; store.set('tgk.rigpad', JSON.stringify(RIG.pad)); padUI('Paddles set. Choose Manual gearbox in Settings to use them.'); } else { RIG.h = c.got; store.set('tgk.righ', JSON.stringify(RIG.h)); padUI('H-shifter set (' + c.got.length + ' gears). Choose Manual gearbox in Settings to use it.'); } setTimeout(function () { padUI(''); }, 2600); }
  function rigWire() {
    var bx = document.getElementById('rigBoxSel'), dr = document.getElementById('rigDirSel'); if (!bx) return; bx.value = RIG.box; dr.value = RIG.direct ? '1' : '0';
    bx.addEventListener('change', function () { RIG.box = bx.value === 'manual' ? 'manual' : 'auto'; store.set('tgk.rigbox', RIG.box); });
    dr.addEventListener('change', function () { RIG.direct = dr.value === '1'; store.set('tgk.rigdir', RIG.direct ? '1' : '0'); });
    [['rigMapCl', 'cl'], ['rigMapPad', 'pad'], ['rigMapH', 'h']].forEach(function (x) { var b = document.getElementById(x[0]); if (b) b.addEventListener('click', function () { rigLearnStart(x[1]); }); });
    var gu = document.getElementById('tGu'), gd = document.getElementById('tGd'); [[gu, 1], [gd, -1]].forEach(function (x) { if (x[0]) x[0].addEventListener('pointerdown', function (ev) { ev.preventDefault(); rigShift(x[1]); }); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', rigWire); else rigWire();
  function rigHud(on, g) { var el = document.getElementById('rigGearHud'); if (!el) return; var k = on ? String(g) : ''; if (k === RIG.hudK) return; RIG.hudK = k; el.style.display = on ? '' : 'none'; el.textContent = g === 7 ? 'N' : String(g); }
  function padUI(text) {""")
    # rig learners run inside the controller poll; rig controls read every poll; X / Square is the clutch, D-pad up / down shift on a standard controller
    rp("    if (hbCal) { hbLearnTick(list); PAD.hb = false; if (hbCal) return; }",
       "    if (hbCal) { hbLearnTick(list); PAD.hb = false; if (hbCal) return; }\n    if (RIG.cal) { rigLearnTick(list); PAD.s = 0; PAD.t = 0; PAD.b = 0; return; }\n    rigRead(list);")
    rp("hb = pr(0) || pr(5); rec = pr(3);", "hb = pr(0) || pr(5); PAD.cl = pr(2); if (pr(12) && !RIG.last.du) rigShift(1); if (pr(13) && !RIG.last.dd) rigShift(-1); RIG.last.du = pr(12); RIG.last.dd = pr(13); rec = pr(3);")
    rp("    var hbm = hbRead(list); if (hbm !== null) hb = hbm;",
       "    if (!std && PAD.map && RIG.direct && rigOK()) { var svD = p.axes[PAD.map.steer.a]; if (typeof svD === 'number') s = C.clamp(svD - PAD.map.steer.c, -1, 1); }       /* (RIG13) direct steering: the raw wheel position, no sensitivity curve or dead zone */\n    var hbm = hbRead(list); if (hbm !== null) hb = hbm;")
    rp("      PAD.bits = 64 | (sq << 7) | (tq << 12) | (bq << 16) | (tq > 0 ? B.THR : 0) | (bq > 0 ? B.BRK : 0) | (sq > 17 ? B.RIGHT : (sq < 13 ? B.LEFT : 0)); PAD.bitsTick = tk; }",
       "      PAD.bits = 64 | (sq << 7) | (tq << 12) | (bq << 16) | (tq > 0 ? B.THR : 0) | (bq > 0 ? B.BRK : 0) | (sq > 17 ? B.RIGHT : (sq < 13 ? B.LEFT : 0));\n"
       "      if (RIG.direct && PAD.map && rigOK()) { var code = Math.max(0, Math.min(240, Math.round((PAD.s + 1) * 120))); PAD.bits = (PAD.bits & ~(31 << 7)) | ((code >> 3) << 7) | ((code & 7) << 28) | 134217728; }       /* (RIG13) direct steering: 241 steps */\n"
       "      PAD.bitsTick = tk; }")
    rp("return PAD.bits | (PAD.hb ? B.HB : 0);", "return PAD.bits | (PAD.hb ? B.HB : 0) | (PAD.cl ? %d : 0);" % CLQ)
    # curBits: rig bits only in Drift with rig13; clutch pedal amount and the chosen gear added here
    rp("  function curBits() {\n    if (rv) return rvBits();",
       "  function curBits() { var on = rigOK(); document.body.classList.toggle('dclutch', on); document.body.classList.toggle('dmanual', on && RIG.box === 'manual'); var cb = curBits0(); if (!on) { rigHud(false); return cb & 1048575; }\n"
       "    var cq = (cb >>> 20) & 15; if ((PAD.clq || 0) > cq) cq = PAD.clq; var g = rigGearNow(); rigHud(g > 0, g); return ((cb & ~(127 << 20)) | (cq << 20) | (g << 24)) >>> 0; }       /* (RIG13) */\n"
       "  function curBits0() {\n    if (rv) return rvBits();")
    rp("var pb = padBits(); if (pb !== null) return (b & (B.HB | B.RECOVER)) | pb; }", "var pb = padBits(); if (pb !== null) return (b & (B.HB | B.RECOVER | %d)) | pb; }" % CLQ)
    # keyboard shifting in manual
    rp("    else if (e.code === 'KeyC') cycleCamera();", "    else if ((e.code === 'KeyE' || e.code === 'KeyQ') && RIG.box === 'manual' && rigOK()) rigShift(e.code === 'KeyE' ? 1 : -1);       // (RIG13) manual gears\n    else if (e.code === 'KeyC') cycleCamera();")
    # touch: CLUTCH above HANDBRAKE, gear buttons when manual; gear readout
    rp('<div class="tp" id="tHb" data-bit="16" role="button" aria-label="Handbrake">HANDBRAKE</div>',
       '<div class="tp" id="tHb" data-bit="16" role="button" aria-label="Handbrake">HANDBRAKE</div>\n    <div class="tp" id="tCl" data-bit="%d" role="button" aria-label="Clutch">CLUTCH</div><div class="tp tg" id="tGu" role="button" aria-label="Shift up">&#9650;</div><div class="tp tg" id="tGd" role="button" aria-label="Shift down">&#9660;</div>' % CLQ)
    css = ("#tCl,.tp.tg{display:none}body.dclutch #tCl{display:flex}body.dclutch.dmanual .tp.tg{display:flex}"
           "#tCl{right:max(14px,env(safe-area-inset-right,0px));bottom:calc(env(safe-area-inset-bottom,0px) + 34vh + 34px + min(15vh,64px) + 10px);width:min(22vw,124px);height:min(12vh,52px);font-size:14px;letter-spacing:0;border-color:rgba(255,190,90,.6)}"
           ".tp.tg{right:calc(max(14px,env(safe-area-inset-right,0px)) + min(22vw,124px) + 12px);width:min(12vw,58px);height:min(11vh,48px);font-size:18px}#tGu{bottom:calc(env(safe-area-inset-bottom,0px) + 34vh + 34px + min(15vh,64px) + 10px)}#tGd{bottom:calc(env(safe-area-inset-bottom,0px) + 34vh + 34px + min(15vh,64px) - min(11vh,48px))}"
           "body.touch.portrait #tCl{right:max(10px,env(safe-area-inset-right,0px));bottom:calc(env(safe-area-inset-bottom,0px) + 16px + var(--ph) + 10px + 48px + 8px);width:clamp(70px,22vw,98px);height:42px;font-size:11px}"
           "body.touch.portrait .tp.tg{right:calc(max(10px,env(safe-area-inset-right,0px)) + clamp(70px,22vw,98px) + 8px);width:46px;height:42px;font-size:16px}body.touch.portrait #tGu{bottom:calc(env(safe-area-inset-bottom,0px) + 16px + var(--ph) + 10px + 48px + 8px)}body.touch.portrait #tGd{bottom:calc(env(safe-area-inset-bottom,0px) + 16px + var(--ph) + 10px)}"
           "body.touch.landscape #tCl{right:calc(max(14px,env(safe-area-inset-right,0px)) + var(--pw) * 1.1 + 10px);bottom:calc(env(safe-area-inset-bottom,0px) + 24vh + 34px + min(14vh,58px) + 8px);width:var(--pw);height:min(12vh,46px)}"
           "body.touch.landscape .tp.tg{right:auto;left:max(14px,env(safe-area-inset-left,0px));width:calc(var(--pw) * 0.62);height:min(11vh,44px)}body.touch.landscape #tGu{bottom:calc(env(safe-area-inset-bottom,0px) + 24vh + 34px + min(11vh,44px) + 8px)}body.touch.landscape #tGd{bottom:calc(env(safe-area-inset-bottom,0px) + 24vh + 34px)}"
           "\n")
    rp("#tHb,#tRec{letter-spacing:0}", css + "#tHb,#tRec{letter-spacing:0}")
    # settings rows
    rp('    <div class="srow" id="wRangeRow">', '    <div class="srow" id="rigBoxRow"><span>Gearbox (Drift)</span><select id="rigBoxSel" aria-label="Gearbox"><option value="auto">Automatic</option><option value="manual">Manual (Q / E, paddles, H-shifter)</option></select></div>\n'
       '    <div class="srow" id="rigDirRow"><span>Direct steering: the wheel turns the tires 1:1 (Drift)</span><select id="rigDirSel" aria-label="Direct steering"><option value="0">Off</option><option value="1">On</option></select></div>\n'
       '    <div class="srow" id="rigMapRow"><span>Sim rig: clutch pedal and shifter</span><span style="display:flex;gap:6px;flex-wrap:wrap"><button type="button" class="btn2" id="rigMapCl">Clutch</button><button type="button" class="btn2" id="rigMapPad">Paddles</button><button type="button" class="btn2" id="rigMapH">H-shifter</button></span></div>\n'
       '    <div class="srow" id="wRangeRow">')
    rp("$('wLockRow').style.display = $('wRangeRow').style.display = PAD.map ? '' : 'none';", "$('wLockRow').style.display = $('wRangeRow').style.display = PAD.map ? '' : 'none'; if ($('rigDirRow')) { $('rigDirRow').style.display = PAD.map ? '' : 'none'; $('rigMapRow').style.display = PAD.idx >= 0 ? '' : 'none'; }")
    # replays and ghosts of rig runs: the input checks take the wider bits (the low 20 keep the old rule)
    old = "e[1] < 0 || e[1] > 1048575 || (e[1] > 63 && !(e[1] & 64))"
    assert s.count(old) == 2, s.count(old)
    s = s.replace(old, "e[1] < 0 || e[1] > 2147483647 || ((e[1] & 1048575) > 63 && !(e[1] & 64))")
    return s
