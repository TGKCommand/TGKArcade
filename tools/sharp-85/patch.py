#!/usr/bin/env python3
"""Jon 2026-12-30 14:43: "85% is the LOWEST it should ever go". The picture is at full sharpness; only a device that could not keep up in the race before goes to 85% at the next red lights, and back up when there is room. Never lower: every quality setting, the menu and replays. Drawing only. Run once on clean pages."""
import sys
for p in sys.argv[1:] or ['index.html', 'rally.html']:
    s = open(p, encoding='utf-8').read()
    def one(a, b):
        global s
        assert s.count(a) == 1, (p, s.count(a), a[:80]); s = s.replace(a, b)
    one("flo = qName === 'high' ? 1 : qName === 'medium' ? 0.85 : 0.7;       /* (2026-12-30, Jon: crystal clear) High is always full sharpness, whatever the frame rate; Medium and Low may give up a little */", "flo = SHARP_MIN;       /* (2026-12-30, Jon) 85% is the lowest it ever goes, on every setting */")
    one("  function perfAdapt(ms, racing) {", "  var SHARP_MIN = 0.85;\n  function perfAdapt(ms, racing) {")
    one("else if (av > 22 && prPerf > flo) { perf.prev = { av: av, pr: prPerf, ceil: prCeil }; prCeil = Math.max(flo, prPerf - 0.05); prPerf = Math.max(flo, prPerf - 0.1); }", "else if (av > 22 && prPerf > flo && !(qName === 'high' && prUp > 1)) { perf.prev = { av: av, pr: prPerf, ceil: prCeil }; prPerf = prCeil = flo; }       /* (one step, so its gain can be told from noise) */")
    one("if (perf.mBad > 66 && prMenu > 0.8) { prMenu = Math.max(0.8, prMenu - 0.1);", "if (perf.mBad > 66 && prMenu > SHARP_MIN) { prMenu = Math.max(SHARP_MIN, prMenu - 0.15);")
    one("never below 80%, and it comes back", "never below 85%, and it comes back")
    one("if (o.pr >= 0.6 && o.pr <= 1) prPerf = o.pr; if (o.ce >= 0.6 && o.ce <= 1) prCeil = Math.max(o.ce, prPerf);", "if (o.pr <= 1) prPerf = Math.max(SHARP_MIN, o.pr); if (o.ce <= 1) prCeil = Math.max(SHARP_MIN, o.ce, prPerf);")
    one("if (qName === 'high') prPerf = prCeil = 1; if (o.no)", "if (o.no)")
    open(p, 'w', encoding='utf-8').write(s); print(p, 'sharp-85 ok')
