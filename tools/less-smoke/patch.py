#!/usr/bin/env python3
"""Less tire smoke, looks only (Jon 2026-12-30 14:07: "is the ghost(s) smoke causing lag in drift? can we make the smoke less? its pretty aggressive right now").
Drift: your own smoke is thinner, smaller and gone sooner. Every game: the other cars smoke much less, and only the two nearest of them. ?smoke=old puts the old amount back. Run once on a clean index.html."""
import sys
p = sys.argv[1] if len(sys.argv) > 1 else 'index.html'; s = open(p, encoding='utf-8').read()
def one(a, b):
    global s
    assert s.count(a) == 1, (s.count(a), a[:90]); s = s.replace(a, b)
one("  /** puffs from the four tires of one car this frame.", "  /* (tools/less-smoke) on a hard surface: [puffs, end size, life, thickness] of what it was. own: your car in Drift. other: every other car, in every game */\n  var SMK = /[?&]smoke=old\\b/.test(location.search) ? null : { own: [0.80, 0.75, 0.60, 0.50], other: [0.42, 0.72, 0.60, 0.50], cars: 2 }, SMK1 = [1, 1, 1, 1];\n  /** puffs from the four tires of one car this frame.")
one("var amt = loose ? Math.min(1.3, o.I * 1.6 + SF[5]", "var SK = !SMK || loose ? SMK1 : isGhost ? SMK.other : driftMode ? SMK.own : SMK1, amt = loose ? Math.min(1.3, o.I * 1.6 + SF[5]")
one("st.acc[i] += amt * SF[1] * rate0 * dt;", "st.acc[i] += amt * SF[1] * rate0 * SK[0] * dt;")
one("_fxO.s1 = _fxO.s0 * (hz ? 4.9 : 4.8) * (0.8 + 0.5 * dense);", "_fxO.s1 = _fxO.s0 * (hz ? 4.9 : 4.8) * (0.8 + 0.5 * dense) * SK[1];")
one("(isGhost ? 0.85 : 1); _fxO.life = (hz ? 3.3 : 2.2) * SF[3]", "(isGhost ? 0.85 : 1) * SK[3]; _fxO.life = (hz ? 3.3 : 2.2) * SK[2] * SF[3]")
one("if (!FX || !m.near || window.__noSmoke || state === 'paused' || gs.phase !== 'racing') { m.tk = -1; return; }", "if (!FX || !m.near || SMK && m.rk >= SMK.cars || window.__noSmoke || state === 'paused' || gs.phase !== 'racing') { m.tk = -1; return; }")
open(p, 'w', encoding='utf-8').write(s); print('less-smoke ok')
