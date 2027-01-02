#!/usr/bin/env python3
"""Pedals that read a made-up 0 until they first move, and rest at one end (Logitech and others). Input reading only, both pages. Safe to run twice: python3 -B tools/pedal-rest/patch.py
1. Learning the clutch: where the pedal comes to rest is its rest, not the first number seen. 2. Until an axis has moved, gas, brake and clutch count as not pressed (0 is the middle of the axis: half gas, half brake, clutch in). 3. A clutch saved the old, wrong way (rest in the middle) puts itself right the first time the pedal lies still."""
def once(s, a, b, p):
    if b in s: return s
    assert s.count(a) == 1, (p, s.count(a), a[:90]); return s.replace(a, b)
for p in ('index.html', 'rally.html'):
    s = open(p, encoding='utf8', newline='').read()
    s = once(s, "  function rigAxis(list, m) {", """  /* (tools/pedal-rest) an axis reads exactly 0 until its first movement: not a real position */
  var AXSEEN = {}; function axisLive(id, k, v) { var q = id + '#' + k; if (v !== 0) AXSEEN[q] = 1; return !!AXSEEN[q]; }
  function clutchHeal(m, v) { if (!m || m.type !== 'axis' || m.ok || Math.abs(m.rest) > 0.2 || Math.abs(m.press) < 0.6) return true; var n = performance.now(), H = clutchHeal; if (H.m !== m) { H.m = m; H.f = v; H.v = v; H.t = n; H.lo = H.hi = v; } H.lo = Math.min(H.lo, v); H.hi = Math.max(H.hi, v); if (Math.abs(v - H.v) > 0.02) { H.v = v; H.t = n; } if (Math.abs(H.f) < 0.85 && !(H.lo < -0.5 && H.hi > 0.5)) return true; if (Math.abs(v) < 0.85 || n - H.t < 1200) return false; m.rest = v > 0 ? 1 : -1; m.press = -m.rest; m.ok = 1; try { store.set('tgk.rigcl', JSON.stringify(m)); } catch (e) { } return true; }
  function rigAxis(list, m) {""", p)
    i = s.index("  function rigAxis(list, m) {"); j = s.index("\n", i); L = s[i:j]
    L2 = once(L, "if (v === undefined) return 0; return C.clamp(", "if (v === undefined || !axisLive(p.id, m.i, v) || !clutchHeal(m, v)) return 0; return C.clamp(", p); s = s[:i] + L2 + s[j:]
    s = once(s, "d.buttons[m.b].value : undefined) : d.axes[m.a]) : undefined; if (v === undefined) return 0;", "d.buttons[m.b].value : undefined) : d.axes[m.a]) : undefined; if (v === undefined || (m.b === undefined && !axisLive(m.id, m.a, v))) return 0;", p)
    s = once(s, "var v = p.axes[k], r0 = bs.a[k]; if (typeof v !== 'number' || r0 === undefined) continue; var ak = p.index + '#' + k, A = c.ax[ak] || (c.ax[ak] = { mx: 0, far: null }); var dv = Math.abs(v - r0); if (dv > A.mx) { A.mx = dv; A.far = v; } if (A.mx > 0.6 && Math.abs(v - r0) < 0.12) hit = { id: p.id, type: 'axis', i: k, rest: r0, press: A.far }; }",
        "var v = p.axes[k]; if (typeof v !== 'number' || !axisLive(p.id, k, v)) continue; var ak = p.index + '#' + k, A = c.ax[ak] || (c.ax[ak] = { mn: v, mx: v, h: [v], v: v, t: now }); A.mn = Math.min(A.mn, v); A.mx = Math.max(A.mx, v); if (Math.abs(v - A.v) > 0.015) { A.v = v; A.t = now; if (A.h.length < 900) A.h.push(v); } var rg = A.mx - A.mn; if (rg < 0.6 || now - A.t < 350 || Math.min(v - A.mn, A.mx - v) > 0.12 * rg) continue; var far = v - A.mn < A.mx - v ? A.mx : A.mn, st0 = 0, h9; for (h9 = 0; h9 < A.h.length && st0 < 3; h9++) { if (st0 === 0 && Math.abs(A.h[h9] - v) < 0.15 * rg) st0 = 1; else if (st0 === 1 && Math.abs(A.h[h9] - far) < 0.15 * rg) st0 = 2; else if (st0 === 2 && Math.abs(A.h[h9] - v) < 0.15 * rg) st0 = 3; } if (st0 === 3) hit = { id: p.id, type: 'axis', i: k, rest: v, press: far, ok: 1 }; }       /* (tools/pedal-rest) pressed, let go and lying still again */", p)
    open(p, 'w', encoding='utf8', newline='').write(s); print(p, 'ok')
