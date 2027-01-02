#!/usr/bin/env python3
"""The G920 comes back to center much faster (Jon, 2027-01-01 19:50: "wheel centering needs to be much faster"). Run after raceonly.py; safe to run twice.
Up to 10 springs instead of 6: the full pull holds until the wheel is about 25 degrees from center (was 45). Less in its way: friction a quarter of it, Damping half as strong once the car rolls. The pull is no longer halved when the wheel is turned far (the front tires still go a little light when they slide), and it is full from 20 mph (was 40)."""
import hashlib, re
def rp(s, a, b):
    if b in s: return s
    assert s.count(a) == 1, (s.count(a), a[:90]); return s.replace(a, b)
p = 'assets/rig/logi.js'; s = open(p).read(); s = rp(s, "NS = 6;", "NS = 10;"); open(p, 'w').write(s); V = hashlib.sha256(s.encode()).hexdigest()[:8]
for p in ('index.html', 'rally.html'):
    s = open(p, encoding='utf8', newline='').read()
    s = rp(s, "fric: str * 0.12,", "fric: str * 0.03,")
    s = rp(s, "racing ? 0.5 + 0.5 * C.clamp(Math.abs(sim.u) / 18, 0, 1) : 0.4; {", "racing ? 0.6 + 0.4 * C.clamp(Math.abs(sim.u) / 9, 0, 1) : 0.4; {")
    s = rp(s, "C.clamp(Math.abs(sim.u) / 12, 0, 1) : 0; f.coef", "C.clamp(Math.abs(sim.u) / 6, 0, 1) : 0; f.damp *= 1 - 0.5 * go9; f.coef")
    s = rp(s, "f.sat *= 1 - 0.5 * C.clamp((slip - 0.14) / 0.25, 0, 1) * sp;", "f.sat *= 1 - 0.18 * C.clamp((slip - 0.14) / 0.25, 0, 1) * sp;")
    s = re.sub(r'assets/rig/logi\.js\?v=\w+', 'assets/rig/logi.js?v=' + V, s); open(p, 'w', encoding='utf8', newline='').write(s); print(p, V)
