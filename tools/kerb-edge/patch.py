#!/usr/bin/env python3
"""Looks only, Jon 2026-12-30 14:50 and 14:52.
1. The loose ground laid along the road edge (edgeLip) began 40 cm inside a kerb's outer edge and covered up to half of it. Beside a kerb it now begins at the outer edge, and where a kerb starts or ends it reaches 20 cm onto it, not 1 m.
2. Drift: the body rolls less and settles at once when the slide changes side.  Run once on a clean index.html."""
import sys
p = sys.argv[1] if len(sys.argv) > 1 else 'index.html'; s = open(p, encoding='utf-8').read()
def one(a, b):
    global s
    assert s.count(a) == 1, (s.count(a), a[:90]); s = s.replace(a, b)
one("for (k = 0; k < nU; k++) { var lat = side * (L0 + U[k]); x = track.X[i] + nx * lat;", "for (k = 0; k < nU; k++) { var uK = kw && U[k] < 0 ? U[k] * 0.1 : U[k], lat = side * (L0 + uK); x = track.X[i] + nx * lat;")
one("y = U[k] < 0 ? (kw ? gy + 0.115 :", "y = U[k] < 0 ? (kw ? gy + 0.03 :")
one("gy + (kw && U[k] < 0.35 ? 0.105 : 0.095)", "gy + (kw && U[k] < 0.35 ? 0.06 : 0.095)")
one("V = low ? [-1.5, 0, 1.0] : [-1.5, -0.6, 0, 0.5, 1.0], r0 = pos.length / 3", "V = low ? [-1.5, 0, 0.2] : [-1.5, -0.6, 0, 0.1, 0.2], r0 = pos.length / 3")
one("aE.push(onK ? -0.4 * V[f] :", "aE.push(onK ? -2 * V[f] :")
one("k: [34000, 30500], arb: [7000, 3500], c: [2650, 2450], reb: 1.5,", "k: [50000, 45000], arb: [14000, 8500], c: [4300, 4000], reb: 1.6,")
open(p, 'w', encoding='utf-8').write(s); print('kerb-edge ok')
