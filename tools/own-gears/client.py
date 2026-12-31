#!/usr/bin/env python3
"""client.py <index.html or rally.html>: the page's side of own gears in every game, the clutch and shifter setup on one page, and the minimap when the buttons are hidden (Jon, 2026-12-31 12:01). Input, settings and drawing only; the driving is in the backend's tools/own-gears/gears.py."""
import sys
f = sys.argv[1]; s = open(f, encoding='utf8', newline='').read()
if 'OWN GEARS PAGE' in s: sys.exit('already there')
def rep(a, b, n=1):
    global s
    if s.count(a) != n: raise SystemExit('anchor %d: %s' % (s.count(a), a[:120]))
    s = s.replace(a, b)
# --- which games have own gears and a clutch, and the player's choice
rep("  function rigOK() { return !!(driftMode && track && track.rig13 === true); }\n", """  /* (OWN GEARS PAGE) own gears in every game; the clutch where the car has one to kick: Drift and Rally. The choice: automatic, own gears in Drift and Rally ('manual', the older setting), own gears in every game ('all') */
  function clOK() { return !!(track && track.rig13 === true && (driftMode || track.rally)); }
  function rigOK() { return clOK() || !!(track && track.man21 === true); }
  function ownGears() { return rigOK() && (RIG.box === 'all' || (RIG.box === 'manual' && clOK())); }
""")
rep("RIG.box = store.get('tgk.rigbox') === 'manual' ? 'manual' : 'auto';", "RIG.box = ['manual', 'all'].indexOf(store.get('tgk.rigbox')) >= 0 ? store.get('tgk.rigbox') : 'auto';")
rep("function rigMaxGear() { return (sim && sim.dCfg && sim.dCfg.gears) ? sim.dCfg.gears.length : 5; }", "function rigMaxGear() { return (sim && sim.dCfg && sim.dCfg.gears && !(track && track.ax)) ? sim.dCfg.gears.length : track && track.ax ? 6 : 5; }")
rep("function rigShift(d) { if (RIG.box !== 'manual' || !rigOK() ||", "function rigShift(d) { if (!ownGears() ||")
rep("  function rigGearNow() { if (RIG.box !== 'manual') return 0; if (sim && sim.phase === 'countdown') RIG.gear = 1;", "  function rigGearNow() { if (!ownGears()) return 0; if (sim && (sim.phase === 'countdown' || (sim.events && sim.events.recovered))) RIG.gear = 1;       /* back on the road at a standstill: first */")
rep("RIG.box = bx.value === 'manual' ? 'manual' : 'auto'; store.set('tgk.rigbox', RIG.box);", "RIG.box = bx.value === 'manual' || bx.value === 'all' ? bx.value : 'auto'; store.set('tgk.rigbox', RIG.box);")
rep("document.body.classList.toggle('dclutch', on); document.body.classList.toggle('dmanual', on && RIG.box === 'manual');", "document.body.classList.toggle('dclutch', clOK()); document.body.classList.toggle('dmanual', ownGears());")
rep("var cq = (cb >>> 20) & 15; if ((PAD.clq || 0) > cq) cq = PAD.clq;", "var cq = (cb >>> 20) & 15; if ((PAD.clq || 0) > cq) cq = PAD.clq; if (!clOK()) { cq = 0; if (!driftMode) cb &= 1048575; }")
rep("(e.code === 'KeyE' || e.code === 'KeyQ') && RIG.box === 'manual' && rigOK()", "(e.code === 'KeyE' || e.code === 'KeyQ') && ownGears()")
rep("PAD.map && RIG.direct && rigOK()", "PAD.map && RIG.direct && rigOK() && driftMode"); rep("RIG.direct && PAD.map && rigOK()", "RIG.direct && PAD.map && rigOK() && driftMode")
# --- a button given to a gear or the clutch does only that
rep("pr = function (k) { return !!(B2[k] && (B2[k].pressed || B2[k].value > 0.5)); };", "own = function (k) { var M = [clOK() ? RIG.cl : null].concat(ownGears() ? (RIG.pad || []).concat(RIG.h || []) : []), q; for (q = 0; q < M.length; q++) if (M[q] && M[q].type === 'btn' && M[q].id === p.id && M[q].i === k) return true; return false; }, pr = function (k) { return !!(B2[k] && (B2[k].pressed || B2[k].value > 0.5)) && !own(k); };")
# --- the gear on the dash, in the sound and in the flames, Arcade
rep("  step: function (mph, thr) { var V = this.V,", "  own: null, step: function (mph, thr) { var o9 = this.own ? this.own() : 0; if (o9 > 0) { this.at = 0; return this.g = o9; }       /* own gears in Arcade: the gear the car is really in */ var V = this.V,")
rep("  function clOK() {", "  TGKBox.own = function () { return sim && track && track.man21 === true && track.ax && sim.mGear > 0 ? sim.mGear : 0; };\n  function clOK() {")
# --- gear buttons on a touch screen without the clutch button
rep("body.dclutch.dmanual .tp.tg{display:flex}", "body.dmanual .tp.tg{display:flex}")
# --- settings
rep('<span>Gearbox (Drift)</span><select id="rigBoxSel" aria-label="Gearbox"><option value="auto">Automatic</option><option value="manual">Manual (Q / E, paddles, H-shifter)</option></select>', '<span>Gearbox</span><select id="rigBoxSel" aria-label="Gearbox"><option value="auto">Automatic</option><option value="all">Manual in every game</option><option value="manual">Manual in Drift and Rally only</option></select>')
rep('<span>Sim rig: clutch pedal and shifter</span>', '<span>Clutch and shifter: wheel or controller<small style="display:block;opacity:.7">Clutch kick: Drift and Rally. Controller: X or Square is the clutch, D-pad up and down change gear. Keyboard: Shift, E and Q. Press a button here to pick your own.</small></span>')
rep("var RIGSTEPS = { cl: ['Press your CLUTCH pedal all the way, then let it up'], pad: ['Pull the SHIFT UP paddle', 'Pull the SHIFT DOWN paddle'],", "var RIGSTEPS = { cl: ['Press your CLUTCH pedal or button all the way, then let go'], pad: ['Press SHIFT UP (paddle or button)', 'Press SHIFT DOWN (paddle or button)'],")
rep("'Paddles set. Choose Manual gearbox in Settings to use them.'", "'Shift buttons set.' + (RIG.box === 'auto' ? ' Choose a Manual gearbox in Settings to use them.' : '')")
rep("gears). Choose Manual gearbox in Settings to use it.'", "gears).' + (RIG.box === 'auto' ? ' Choose a Manual gearbox in Settings to use it.' : '')")
# --- the wheel and pedal setup page: clutch, shift up and down, H-shifter
rep("    var ft = document.createElement('div'); ft.style.cssText = 'padding-top:14px;border-top:1px solid #26292c;display:flex;flex-wrap:wrap;gap:8px';", """    [['cl', 'Clutch (for the clutch kick: Drift and Rally)', 'cl', 'tgk.rigcl'], ['pad', 'Shift up and down (paddles or buttons)', 'pad', 'tgk.rigpad'], ['h', 'H-shifter', 'h', 'tgk.righ']].forEach(function (r) { var row = document.createElement('div'); row.style.cssText = 'display:flex;align-items:center;gap:10px;padding:12px 0;border-top:1px solid #26292c;flex-wrap:wrap'; var l = document.createElement('div'); l.style.cssText = 'flex:1 1 240px;min-width:0'; var nm = document.createElement('div'); nm.style.fontWeight = '700'; nm.textContent = r[1]; var bd = document.createElement('div'); bd.style.cssText = 'font-size:13px;opacity:.75;overflow:hidden;text-overflow:ellipsis'; l.appendChild(nm); l.appendChild(bd); row.appendChild(l);
      btn('Set up', away(function () { rigLearnStart(r[0]); }), row).id = 'rigSet_' + r[0]; btn('Clear', function () { RIG[r[2]] = null; try { store.set(r[3], 'null'); } catch (e) { } }, row); el.appendChild(row); rows[r[0]] = { bd: bd }; });
    (function () { var row = document.createElement('div'); row.style.cssText = 'display:flex;align-items:center;gap:10px;padding:12px 0;border-top:1px solid #26292c;flex-wrap:wrap'; var nm = document.createElement('div'); nm.style.cssText = 'flex:1 1 240px;font-weight:700'; nm.textContent = 'Gearbox'; row.appendChild(nm); var src = document.getElementById('rigBoxSel'), c = src.cloneNode(true); c.id = 'rigBoxSel2'; c.value = RIG.box; c.style.cssText = 'min-height:40px;padding:0 10px;background:#17191c;color:#e8eaec;border:1px solid #3a3d42;font:inherit'; c.addEventListener('change', function () { src.value = c.value; src.dispatchEvent(new Event('change')); }); row.appendChild(c); el.appendChild(row); })();
    var ft = document.createElement('div'); ft.style.cssText = 'padding-top:14px;border-top:1px solid #26292c;display:flex;flex-wrap:wrap;gap:8px';""")
rep("if (rigPageBack && !PAD.cal && !hbCal)", "if (rigPageBack && !PAD.cal && !hbCal && !RIG.cal)")
rep("      var hv = HBM ? hbRead(l) : null; rows.hb.bd", "      rows.cl.bd.textContent = RIG.cl ? nmOf(RIG.cl) + '   ' + Math.round(rigAxis(l, RIG.cl) * 100) + '%' : 'Not set'; rows.pad.bd.textContent = RIG.pad ? 'Up: ' + nmOf(RIG.pad[0]) + (rigBtn(l, RIG.pad[0]) ? ' ON' : '') + '. Down: ' + nmOf(RIG.pad[1]) + (rigBtn(l, RIG.pad[1]) ? ' ON' : '') : 'Not set'; rows.h.bd.textContent = RIG.h && RIG.h.length ? RIG.h.length + ' gears set' : 'Not set';\n      var hv = HBM ? hbRead(l) : null; rows.hb.bd")
# --- always in Settings: a browser does not report a controller before one of its buttons is pressed, so the row used to be missing
rep("$('rigMapRow').style.display = PAD.idx >= 0 ? '' : 'none';", "$('rigMapRow').style.display = '';")
rep("  function rigLearnStart(kind) { ", "  function rigLearnStart(kind) { if (PAD.idx < 0) { padUI('No controller or wheel seen yet. Connect it, press any button on it, then try again.'); setTimeout(function () { padUI(''); }, 3500); return; } ")
rep('id="rigMapPad">Paddles</button>', 'id="rigMapPad">Shift up / down</button>')
# --- the minimap: also on a short screen once the driving buttons are hidden, and placed again when they come or go
rep("document.body.classList.toggle('notouchui', hide); }", "document.body.classList.toggle('notouchui', hide); try { miniAgain(); } catch (e) { } }")
rep("  function miniPlace() {\n", "  function miniAgain() { if (MINI && MINI.base && state !== 'menu') MINI.need = 3; }\n  function miniPlace() {\n")
rep("MINI.base && innerHeight >= 560) {", "MINI.base && innerHeight >= (document.body.classList.contains('notouchui') || !document.body.classList.contains('touch') ? 300 : 560)) {")
open(f, 'w', encoding='utf8', newline='').write(s)
