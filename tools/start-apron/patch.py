#!/usr/bin/env python3
"""The road goes on behind the start (drawing only), and the engine follows the gas pedal when the car is on its roof (sound only). Both pages, every game. python3 -B tools/start-apron/patch.py (safe to run twice)"""
import os
J = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'apron.js'), encoding='utf8').read(); A, Z = '  /* THE ROAD BEHIND THE START (tools/start-apron)', '  /* (end of start-apron) */\n'
Q = 'C.clamp((q.rpm - q.idle) / (q.lim - q.idle), 0, 1)'
for p in ('index.html', 'rally.html'):
    s = open(p, encoding='utf8', newline='').read()
    if A in s: i = s.index(A); s = s[:i] + J + s[s.index(Z, i):]
    else:
        def r(a, b):
            global s
            assert s.count(a) == 1, (p, s.count(a), a[:80]); s = s.replace(a, b)
        r("  function updateAudio() {\n", J + Z + "  function updateAudio() {\n")
        r("if (nFr > 2 && !s9ok) try { s9ok =", "if (nFr > 1) try { startApron(); } catch (eAp) { window.__aprErr = String(eAp && eAp.stack || eAp); } if (nFr > 2 && !s9ok) try { s9ok =")
        r("    tvInc(dt); updateCar(dt, alpha);", "    if (state === 'racing' && world && !world._apr && sim && sim.phase === 'countdown') try { startApron(); } catch (eAq) { window.__aprErr = String(eAq && eAq.stack || eAq); }       /* (every other way into a race) */\n    tvInc(dt); updateCar(dt, alpha);")
    for a, b in ((Q + " * (1 - roofRev())", "roofRevs(" + Q + ")"), ("return q ? " + Q + " : -1", "return q ? roofRevs(" + Q + ") : -1"),
                 ("throttle: (sim.phase === 'racing' && sim.grounded", "throttle: roofUp() ? (sim.phase !== 'finished' ? pedalGas() : 0) : (sim.phase === 'racing' && sim.grounded"), ("reverse: sim.u < -0.5, ", "reverse: sim.u < -0.5 && !roofUp(), "), ("reverse: sim.u < -0.5,\n", "reverse: sim.u < -0.5 && !roofUp(),\n")):
        if a in s: assert s.count(a) == 1, (p, a[:60]); s = s.replace(a, b)
    assert s.count('roofRevs(') == 2 and s.count('roofUp()') == 4, (p, s.count('roofRevs('), s.count('roofUp()'))
    open(p, 'w', encoding='utf8', newline='').write(s); print(p, 'ok')
