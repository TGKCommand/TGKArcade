"""Glowing rotors, shimmering air, tire shade on the ground that is drawn, cage bars behind the driver (looks only).
usage, on pages that have the wheels-and-ground change and not this one: python3 -B tools/tires/patch_heat.py index.html rally.html ; then tools/rally-integration/r2.py stamp"""
import sys, re, hashlib, pathlib
H = lambda f: hashlib.sha256(pathlib.Path(f).read_bytes()).hexdigest()[:8]
def patch(f):
    p = pathlib.Path(f); s = p.read_bytes().decode()
    def rep(a, b):
        nonlocal s
        assert s.count(a) == 1, (f, s.count(a), a[:90]); s = s.replace(a, b)
    m = re.search(r'<script[^>]*assets/tires/wheelfx\.js\?v=[0-9a-f]+[^>]*></script>', s); tag = m[0]
    new = re.sub(r'wheelfx\.js\?v=[0-9a-f]+', 'wheelfx.js?v=' + H('assets/tires/wheelfx.js'), tag); rep(tag, new + '\n' + re.sub(r'wheelfx\.js\?v=[0-9a-f]+', 'heat.js?v=' + H('assets/tires/heat.js'), tag))
    rep("TGKWheelFX.tick({ T: THREE,", "TGKWheelFX.tick({ brk: !!(lastBits & B.BRK), thr: !!(lastBits & B.THR), hi: qName === 'high', cam: camera, mx: mx9, tips: carObj.garage && carObj.garage.tips, T: THREE,")
    rep("gy: function (x, z) { return glowGroundY(x * mx9, z, sim.idx, true); }", "gy: function (x, z) { var y9 = glowGroundY(x * mx9, z, sim.idx, true), d9 = track.rally && GND.ready ? gndH(x * mx9, z, y9 + 0.42) : null; return d9 === null || d9 === undefined || !(d9 > y9 - 0.45) ? y9 : d9; }       /* a stage is drawn with ruts and lumps: the shade lies on what is seen */")
    for car in ('sentinel', 'ember', 'drover', 'kestrel'):
        rx = re.compile(r'^(    ' + car + r': +\{ gt3: 1, )(?=rec)', re.M); assert len(rx.findall(s)) == 1, (f, car); s = rx.sub(r'\1roofRear: 1, ', s)
    rep('tube(RT(1), HM(-1)); tube(AT(-1), RT(1)); tube(AT(1), RT(-1)); }',
        'tube(RT(1), HM(-1)); if (ST.roofRear) { var my1 = lerp3(AT(-1), RT(-1), 0.5), my2 = lerp3(AT(1), RT(1), 0.5); tube(my1, my2); tube(my1, RT(1)); tube(my2, RT(-1)); } else { tube(AT(-1), RT(1)); tube(AT(1), RT(-1)); } }')       # the crossed cage of these cars had no such setting
    p.write_bytes(s.encode()); print(f, 'patched')
for f in sys.argv[1:]: patch(f)
