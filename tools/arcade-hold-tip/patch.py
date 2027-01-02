#!/usr/bin/env python3
"""patch.py: index.html, Arcade only, drawing only: a tipped car stays tipped until its corner ends (tip.js). Your car, and ghosts and replays through the same body fit. Safe to run again."""
import os
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../..'); p = R + '/index.html'; s = open(p, encoding='utf8').read()
if 'function tipHold(' in s: print('already in'); raise SystemExit
js = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'tip.js'), encoding='utf8').read().replace('tn * TIPSIGN *', 'tn *'); assert 'TIPSIGN' not in js
def one(a, b):
    global s
    assert s.count(a) == 1, (s.count(a), a[:80]); s = s.replace(a, b)
one('  function fitBody(c, s, b4, vs, vx, vz, vyaw, dt, atRest) {', js + '  function fitBody(c, s, b4, vs, vx, vz, vyaw, dt, atRest) {')
one('if (onWheels) tr = s.lean - lb.a + Math.atan(cross); } else lb.a = lb.v = 0; }', 'if (onWheels) tr = (c._tip = tipHold(c, s, s.lean - lb.a, dt)) + Math.atan(cross); else c._tip = undefined; } else { lb.a = lb.v = 0; if (c._th) c._th.v = 0; c._tip = undefined; } }')
# THE SNAP Jon filmed (08:21): with all wheels off the road for an instant (a crest at speed) the car was drawn at the ROAD's angle, level, and tipped again on landing. It keeps its lean in the air, as the driving model's lean does
one('if (track && track.air2 && s.aOn) { tp = -s.aP; tr = s.aR; }', 'if (track && track.air2 && s.aOn) { tp = -s.aP; tr = s.aR + (track.ax === true && !s.rb && !s.rolled && c._th ? (c._tip = c._th.v) : 0); }')
# the wheels on the raised side and the wheel lift follow the lean that is drawn
one('var ln9 = C.smoothstep(0.05, 0.15, Math.abs(sim.lean || 0));', 'var ln9 = C.smoothstep(0.05, 0.15, Math.abs(car._tip !== undefined ? car._tip : sim.lean || 0));')
one('(Math.abs(sim.lean || 0) - U.liftA)', '(Math.abs(car._tip !== undefined ? car._tip : sim.lean || 0) - U.liftA)')
open(p, 'w', encoding='utf8').write(s); print('index.html')
