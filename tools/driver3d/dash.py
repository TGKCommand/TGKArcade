#!/usr/bin/env python3
"""dash.py <file> [...]: puts Jon's dashes into assets/cockpit/gt.js and its copies in index.html and rally.html. Run once, after apply.py. Every place must be found exactly once."""
import sys
def rp(s, a, b):
    if s.count(a) != 1: sys.exit('STOP %d: %s' % (s.count(a), a[:120]))
    return s.replace(a, b)
def apply(s):
    s = rp(s, "    /* ---- steering column: quick release, boot, shroud and the loom to the wheel */\n", """    /* ---- Jon's own dash (2027-01-01) takes the place of all of the above; the live screens move onto its glass */
    if (window.TGKSet && TGKSet.dashOn && TGKSet.dashOn(A.mode)) try { var dr3 = 9; [-0.10, -0.02, 0.06].forEach(function (y) { [-0.06, 0, 0.06].forEach(function (z) { var w = c.m.sx ? c.m.sx(yC + y, zC + z) : 9; if (w < hw * 0.86) w = 9; dr3 = Math.min(dr3, w >= 9 ? hw + 0.02 : w - 0.016, c.xW - 0.010); }); }); var D3 = TGKSet.dash(T, R, { id: c.id, door: Math.max(0.625, Math.min(0.665, dr3 - 0.030)), mode: A.mode, xd: xd, xe: xe, zC: zC, top: yC + 0.104, zG: zG, sl: sl, q1: [DW, DH], q2: A.q2, hw: hw, ends: ends, wB: c.m.wB, lo: lo }); ['p', 'n', 'c', 'm', 'f', 't', 'i'].forEach(function (k) { B[k].length = 0; }); gq = D3.gq; A.d3 = D3; if (D3.logo) { S.at(D3.logo[0], D3.logo[1], D3.logo[2], D3.logo[3], D3.logo[4]); S.print('LOGO', 0, 0, D3.logo[5], 0.0012); } } catch (e) { window.__setErr = String(e && e.stack || e); A.d3 = null; } else A.d3 = null;
    /* ---- steering column: quick release, boot, shroud and the loom to the wheel */
""")
    s = rp(s, "  A.boots = function (AB, AT, rc) { var S", "  A.boots = function (AB, AT, rc) { if (A.d3) return; var S")
    return rp(s, "    UG.gl.value = d.glow; UG.br.value", "    if (A.d3 && A.d3.needles) A.d3.needles(V[0] / mx, d.mph / 180, d.gas, V[19] || 0);\n    UG.gl.value = d.glow; UG.br.value")
if __name__ == '__main__':
    for f in sys.argv[1:]:
        p = open(f, encoding='utf8', newline='').read(); open(f, 'w', encoding='utf8', newline='').write(apply(p)); print(f)
