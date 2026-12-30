#!/usr/bin/env python3
"""Regular Sentinel's front fender, looks only (Jon 2026-12-30 14:57 "odd whale tail look and does not flow right", 16:26 "its still not fixed").
Above the front wheel the skin stood up as a thin lip under the hood line, went hollow below it and swelled out again over the arch: two humps. It is now one rounded surface from the hood line to the arch, the same section the door has.
Runs after tools/car-fixes, on index.html and rally.html."""
import re, sys
for p in sys.argv[1:] or ['index.html', 'rally.html']:
    s = open(p, encoding='utf-8').read()
    a = s.index("var FTP = K.ftop, SF = memo9(function (a, y) {"); b = s.index("return [p[0] + n[0] * d + e, y, p[1] + n[1] * d]; });", a) + len("return [p[0] + n[0] * d + e, y, p[1] + n[1] * d]; });")
    s = s[:a] + """var FTP = K.ftop, ftC = new Map(), SF = memo9(function (a, y) { var p = at(a), n = nrmP(a), d = disp(a, y), x = p[0] + n[0] * d, z = p[1];
      if (FTP && z > 0.5 && z < 2.0) { var T9 = Yt(a), fd = T9 - y, u = (z - FTP[0]) / (z > FTP[0] ? FTP[3] : FTP[2]), w = sm(0.62, 0.98, z) * (1 - sm(1.66, 1.94, z)), e = FTP[1] * Math.exp(-u * u), dW = FTP[4];
        if (w > 0 && fd < dW) { var c = ftC.get(a); if (!c) { if (ftC.size > 5000) ftC.clear(); c = [p[0] + n[0] * disp(a, T9), p[0] + n[0] * disp(a, T9 - dW)]; ftC.set(a, c); } var f0 = Math.max(0, fd), q = 1 - f0 / dW, xf = c[0] + (c[1] - c[0]) * (0.17 * (1 - Math.exp(-f0 / 0.006)) + 0.83 * (1 - q * q)); x += (xf - x) * w; }       /* one rounded section from the hood line down to the widest point, as on the door */
        x += e * (1 - sm(0.0, 0.22, fd)); }       /* the upper edge runs in evenly toward the door */
      return [x, y, z + n[1] * d]; });""" + s[b:]
    s, k = re.subn(r"ftop: \[\[0\.62, 0\].*?\[1\.44, 0\]\]", "ftop: [1.02, 0.0265, 0.125, 0.20, 0.26]", s); assert k == 1, k
    open(p, 'w', encoding='utf-8').write(s); print(p, 'sentinel-fender ok')
