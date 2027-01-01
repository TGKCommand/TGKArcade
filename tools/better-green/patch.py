#!/usr/bin/env python3
"""Greener land, looks only: grass and bushes grow out of the ground (a ragged, fading foot instead of a straight cut edge, lighter low down), no gem-shaped flowers, trees built branch by branch from further away and fewer picture trees behind them in return. python3 -B tools/better-green/patch.py, then tools/clear-cabin/patch.py (it stamps the files). Safe to run twice"""
rd = lambda p: open(p, encoding='utf8', newline='').read()
def once(s, a, b, p):
    if b in s: return s
    assert s.count(a) == 1, (p, s.count(a), a[:90]); return s.replace(a, b)
for p in ('assets/world/world-light.js', 'assets/rally/world.js'):
    s = rd(p); i = s.index('plM.onBeforeCompile'); j = s.index('plM.customProgramCacheKey'); t = s[i:j]
    t = once(t, "varying float vC; varying float vFp;').replace('#include <uv_vertex>'", "varying float vC; varying float vFp; varying vec2 vPb;').replace('#include <uv_vertex>'", p)
    t = once(t, "vFp = fd; ", "vFp = fd; vPb = vec2(position.y * sz.y, iP.x * 7.3 + iP.z * 5.1 + position.x * sz.x); ", p)
    t = once(t, "vC = iQ.z * mix(0.55, 1.12, position.y);", "vC = iQ.z * mix(0.76, 1.12, smoothstep(0.0, 0.7, position.y));", p)
    t = once(t, "varying float vC; varying float vFp;\\n' + IGN)", "varying float vC; varying float vFp; varying vec2 vPb;\\n' + IGN)", p)
    t = once(t, "if (vFp < 0.999 && ign() > vFp) discard;", "if (vFp < 0.999 && ign() > vFp) discard; { float bh = 0.03 + 0.15 * fract(sin(floor(vPb.y * 38.0) * 12.9898) * 43758.5453); if (vPb.x < bh && ign() * bh > vPb.x - 0.02) discard; }", p)
    s = s[:i] + t + s[j:]
    if 'world-light' in p:
        s = once(s, "NEAR: lo ? 17 : hi ? 32 : 25,", "NEAR: lo ? 17 : hi ? 42 : 32,", p)
        s = once(s, "[[46, 100, lo ? 9.5 : hi ? 5.6 : 7], [100, 210, lo ? 15 : hi ? 8.5 : 11]", "[[46, 100, lo ? 9.5 : hi ? 6.6 : 8], [100, 210, lo ? 15 : hi ? 9.8 : 12.5]", p)
    open(p, 'w', encoding='utf8', newline='').write(s)
p = 'index.html'; s = rd(p); s = once(s, "the same banded stone as the cliffs) */ add(flowG, 0xffffff, fl);", "the same banded stone as the cliffs) */ if (!window.__worldOn) add(flowG, 0xffffff, fl);", p); open(p, 'w', encoding='utf8', newline='').write(s); print('green ok')
