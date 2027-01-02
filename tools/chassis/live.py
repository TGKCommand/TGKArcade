#!/usr/bin/env python3
"""live.py: the chassis floors in the live pages (index.html: GT3 for Arcade and Realistic, drift for Drift; rally.html: rally). Drawing only. Safe to run again. staff.py was for the staff pages before this."""
import os, re, hashlib
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../..')
v = hashlib.sha1(open(R + '/assets/chassis/chassis.js', 'rb').read()).hexdigest()[:8]; tag = '<script src="assets/chassis/chassis.js?v=' + v + '"></script>'
for f, kind in (('index.html', "driftMode ? 'drift' : 'gt3'"), ('rally.html', "'rally'")):
    p = R + '/' + f; s = open(p, encoding='utf8').read()
    if 'assets/chassis/chassis.js' in s: s = re.sub(r'<script src="assets/chassis/chassis\.js[^>]*></script>', tag, s)
    else:
        for a, b in (('<script src="assets/tires/heat.js', tag + '\n<script src="assets/tires/heat.js'),
                     ("warm4(); if (carObj && carObj._uk) underBend(carObj);", "warm4(); if (carObj && qName !== 'low' && window.TGKChassis) TGKChassis.tick(THREE, carObj, " + kind + ", state === 'menu' ? '' : camId(), state !== 'racing' || !sim || sim.tick < 1, function () { underKit(carObj, true); }); if (carObj && carObj._uk) underBend(carObj);")):
            assert s.count(a) == 1, (f, s.count(a), a[:60]); s = s.replace(a, b)
    open(p, 'w', encoding='utf8').write(s); print(f, v)
