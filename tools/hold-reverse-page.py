"""(HOLD22, 2027-01-01) the page's side of own reverse: shift down once more from 1st (slower than 4 mph) for R. index.html and rally.html. The driving itself: backend tools/hold-reverse/hold.py"""
import pathlib
def rp(s, a, b):
    assert s.count(a) == 1, (s.count(a), a[:100]); return s.replace(a, b)
for f in ('index.html', 'rally.html'):
    p = pathlib.Path(__file__).resolve().parents[1] / f; s = p.read_bytes().decode()
    s = rp(s, "  function rigShift(d) { if (!ownGears() || (RIG.h && RIG.h.length)) return; RIG.gear =", """  /* (HOLD22) reverse is a gear of its own, below 1st; it goes in only when the car has all but stopped. With an H-shifter: its own gate, or shift down for R and up to leave it */
  function revOK() { return !!(track && track.hold22 === true); }
  function rigShift(d) { if (!ownGears()) return; var slow = !!(sim && sim.phase === 'racing' && sim.u < 2); if (RIG.h && RIG.h.length) { RIG.hR = revOK() && d < 0 && slow; return; }
    if (RIG.gear < 0) { if (d > 0) RIG.gear = 1; return; } if (d < 0 && RIG.gear <= 1) { if (revOK() && slow) RIG.gear = -1; return; }
    RIG.gear =""")
    s = rp(s, "{ g = k + 1; break; } RIG.hGear = g; }", "{ g = k === 6 ? 8 : k + 1; break; } if (g !== RIG.hGear && g < 7) RIG.hR = false; RIG.hGear = g; }")
    s = rp(s, "(sim.events && sim.events.recovered))) RIG.gear = 1;", "(sim.events && sim.events.recovered))) { RIG.gear = 1; RIG.hR = false; }")
    s = rp(s, "if (RIG.hGear) return Math.min(RIG.hGear, 7); return RIG.gear; }", "if (RIG.hGear) return RIG.hR || RIG.hGear === 8 ? (revOK() ? 8 : 7) : RIG.hGear; return RIG.gear < 0 ? (revOK() ? 8 : 1) : RIG.gear; }       /* 8 = reverse */")
    s = rp(s, "el.textContent = g === 7 ? 'N' : String(g); }", "el.textContent = g === 8 ? 'R' : g === 7 ? 'N' : String(g); }")
    s = rp(s, "var g = rigGearNow(); rigHud(g > 0, g); return", "var g = rigGearNow(); rigHud(g > 0, g); if (g > 6 && revOK()) cq = g === 8 ? 10 : cq > 7 ? 15 : 0; if (g === 8) g = 7;       /* (HOLD22) reverse: neutral with the clutch amount 10 */\n    if (g > 0 && sim && sim.held === true && sim.inR !== true && (cb & B.BRK) && RIG.tip !== 3) { RIG.tipN = (RIG.tipN || 0) + 1; if (RIG.tipN > 90) { RIG.tipN = 0; RIG.tip = (RIG.tip || 0) + 1; padUI('Shift down for reverse'); setTimeout(function () { padUI(''); }, 2200); } } else RIG.tipN = 0;\n    return")
    s = rp(s, "'6th (or wait to finish)'] }", "'6th (or wait to finish)', 'REVERSE (or wait to finish)'] }")
    s = rp(s, "gear: sim.dRev ? 'R' : String(sim.dGear)", "gear: sim.dRev || sim.inR === true ? 'R' : String(sim.dGear)")
    assert s.count("(sim.u < -0.5 ? 'R' : String(gi))") == 2 or s.count("sim.u < -0.5 ? 'R' : String(gi)") == 2; s = s.replace("sim.u < -0.5 ? 'R' : String(gi)", "sim.inR === true || sim.u < -0.5 ? 'R' : String(gi)")
    s = rp(s, "Keyboard: Shift, E and Q.", "Keyboard: Shift, E and Q. Reverse: stop, then shift down once more from 1st.")
    p.write_bytes(s.encode())
