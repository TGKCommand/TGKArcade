#!/usr/bin/env python3
"""mirror.py <page> [...]: Jon's inside mirror round the live glass, in index.html and rally.html. Run once, after dash.py. The glass and its live picture stay as they are."""
import sys
def rp(s, a, b):
    if s.count(a) != 1: sys.exit('STOP %d: %s' % (s.count(a), a[:120]))
    return s.replace(a, b)
def line(s, a):          # the whole line that starts with a goes into "only without the model"
    if s.count(a) != 1: sys.exit('STOP %d: %s' % (s.count(a), a[:120]))
    i = s.index(a); j = s.index('\n', i); return s[:i] + 'if (!M39) { ' + s[i:j].rstrip('\r') + ' }' + s[j:]
def apply(s):
    for a in ["skin('lit', sweep([[-0.0006, -0.0112, 1]", "skin('cf', sweep([[0.0026, 0.0006, 1]", "rod('lit', wp9(-0.011, -rh - 0.0040, -0.007)", "q8 = al(0.0010); cyl('lit', 0.0150", "var M8 = [mX + (J9[0] - mX) * 0.5"]: s = line(s, a)
    s = rp(s, "var rw = 0.226 * mK / 2, rh = 0.056 * mK / 2,", "var M39 = !!(window.TGKSet && TGKSet.ready), rw = 0.226 * mK / 2, rh = 0.056 * mK / 2,")
    return rp(s, "        root.userData.mirBox = [mX, mY, zc - 0.040, 0.105, F9[1] + 0.008, zc + 0.060];", "        if (M39) TGKSet.mirror(THREE, root, { p: [mX, mY, zc], th: mTh, rw: rw, rh: rh, top: F9[1] });\n        root.userData.mirBox = [mX, mY, zc - 0.040, M39 ? 0.125 : 0.105, F9[1] + 0.008, zc + (M39 ? 0.085 : 0.060)];")
if __name__ == '__main__':
    for f in sys.argv[1:]:
        p = open(f, encoding='utf8', newline='').read(); open(f, 'w', encoding='utf8', newline='').write(apply(p)); print(f)
