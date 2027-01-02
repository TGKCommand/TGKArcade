#!/usr/bin/env python3
"""The G920 is quiet until a race is on (Jon, 2027-01-01 19:48: "does the wheel have to shake as soon as the game turns on, or can it start once we load a race"). Both pages. Safe to run twice: python3 -B tools/logi-ffb/raceonly.py
Menu, garage, loading, pause, replay: no force at all. Only while the Force feedback panel is open it can be felt, to set it up. In the race it comes in over about a second, and a car that stands still has a soft center (stiff springs at rest make the wheel shake by itself)."""
def rp(s, a, b, p):
    if b in s: return s
    assert s.count(a) == 1, (p, s.count(a), a[:90]); return s.replace(a, b)
for p in ('index.html', 'rally.html'):
    s = open(p, encoding='utf8', newline='').read()
    s = rp(s, "    var racing = sim && (state === 'racing' || state === 'finishing'), air", "    var racing = !!sim && (state === 'racing' || state === 'finishing') && !loadHold && !rv, pan = !racing && !!$('ffbPanel'); LGF.in = racing ? Math.min(1, (LGF.in || 0) + dt) : 0; if (!racing && !pan) { LGF.c = 0; f.sat = f.damp = f.fric = 0; return f; }       /* (raceonly) */\n    var air", p)
    s = rp(s, ": racing ? 0.5 + 0.5 * C.clamp(Math.abs(sim.u) / 18, 0, 1) : 0.4;", ": racing ? 0.5 + 0.5 * C.clamp(Math.abs(sim.u) / 18, 0, 1) : 0.4; { var go9 = racing ? C.clamp(Math.abs(sim.u) / 12, 0, 1) : 0; f.coef *= 0.18 + 0.82 * go9; f.coef = Math.round(f.coef * 20) / 20; f.damp = Math.max(f.damp, str * 0.25 * (1 - go9)); f.damp = Math.round(f.damp * 20) / 20; if (racing) { f.sat *= LGF.in; f.damp *= LGF.in; f.fric *= LGF.in; } }", p)
    open(p, 'w', encoding='utf8', newline='').write(s); print(p, 'ok')
