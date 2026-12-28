#!/usr/bin/env python3
"""STAFF TEST PAGE: Stage 5.5 and one correction, nothing else. Every wheel looked up its road (height, grip, material) at the nearest course point, and those are 3 m apart: how far the car had come since that point was left out.
So the road under each wheel stood still for 3 m and then jumped. Here the wheel's real place is used. Handling is Stage 5.5's. Run from the repo's root."""
import subprocess, datetime, sys
SRC = 'staff-rally-v1-stage55.html'; BASE = '0f84e8f2a70c410d6da070312942984c6f4ae86d'
if subprocess.run(['git', 'diff', '--quiet', BASE, '--', SRC]).returncode: sys.exit('STOP: the stage 5.5 page is not as deployed')
s = open(SRC, encoding='utf-8').read()
def one(a, b):
    global s
    assert s.count(a) == 1, (s.count(a), a[:80]); s = s.replace(a, b)
one("surfAt(t, kI, this.lat + wdx * t.TZ[kI] - wdz * t.TX[kI], t.S[kI] + wdx * t.TX[kI] + wdz * t.TZ[kI], sf2);",
    "if (t.rally === true) { var ax9 = this.x + wdx - t.X[kI], az9 = this.z + wdz - t.Z[kI]; surfAt(t, kI, ax9 * t.TZ[kI] - az9 * t.TX[kI], t.S[kI] + ax9 * t.TX[kI] + az9 * t.TZ[kI], sf2); } else surfAt(t, kI, this.lat + wdx * t.TZ[kI] - wdz * t.TX[kI], t.S[kI] + wdx * t.TX[kI] + wdz * t.TZ[kI], sf2);")
i = s.index('STAFF: Rally V1, stage 5.5. Build '); j = s.index('<', i)
s = s[:i] + 'STAFF: Rally V1, stage 5.5 + road test. Build ' + datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%d %H:%M UTC') + s[j:]
open('staff-rally-v1-stage55-road.html', 'w', encoding='utf-8').write(s); print('ok', len(s))
