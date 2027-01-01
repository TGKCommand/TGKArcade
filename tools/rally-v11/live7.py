#!/usr/bin/env python3
"""RALLY R7 (Jon, 31 Dec 2026, 20:44, after driving staff-rally-jumps.html: "I like the new suspension put it going live tomorrow"). 30% more damping and 25 cm of upward travel, for big jumps. From race day 2027-01-01 (t.r7). Every earlier road keeps its own car.
  python3 -B tools/rally-v11/live7.py BACKEND_DIR      writes assets/rally/engine.js, stages.js, their stamps in rally.html, and the server's core_rally.js and handler.ts, the same text in both"""
import hashlib, pathlib, re, sys
R = pathlib.Path(__file__).resolve().parents[2]
def one(s, a, b):
    assert s.count(a) == 1, (s.count(a), a[:70]); return s.replace(a, b)
def engine(s):
    s = one(s, "if (V11C) D = chassis(D); else s.wHt = null;", "if (V11C) D = chassis(D, !!(s.track && s.track.r7 === true)); else s.wHt = null;")
    return one(s, "CHM = null, CHD = null; function chassis(D) { if (CHM !== D) { CHM = D; CHD = Object.assign({}, D, CH3); } return CHD; }",
      "CHM = null, CHD = null, CHJ = false; /* (R7, 1 Jan 2027) big jumps: 30% more damping, 25 cm of upward travel (was 19), and an end stop that starts sooner and throws nothing back */ var CH7 = { tireKz: 200000, tireCz: 500, bump: 0.25, cF: 5070, cR: 4680, stop: { c: 3500, loss: 0.97, from: 0.04, zone: 0.16 } }; function chassis(D, j) { if (CHM !== D || CHJ !== j) { CHM = D; CHJ = j; CHD = Object.assign({}, D, j ? CH7 : CH3); } return CHD; }")
def stages(s):
    s = one(s, "var TGKRally = { PHYS: 'rally-r6', r6:", "var TGKRally = { PHYS: 'rally-r7', r7: function (date) { return typeof date === 'string' && date >= '2027-01-01'; },       /* (R7) the suspension for big jumps */ r6:")
    s = one(s, "return TGKRally.r6(date, salt) ? 'rally-r6'", "return TGKRally.r7(date) ? 'rally-r7' : TGKRally.r6(date, salt) ? 'rally-r6'")
    return one(s, "t.r6 = TGKRally.r6(date, salt);", "t.r6 = TGKRally.r6(date, salt); t.r7 = TGKRally.r7(date);")
def rw(p, f): t = p.read_bytes().decode(); t = f(t); p.write_bytes(t.encode())
if __name__ == '__main__':
    A = R / 'assets/rally'; rw(A / 'engine.js', engine); rw(A / 'stages.js', stages)
    def stamp(t):
        for n in ('engine', 'stages'): t, k = re.subn(r'assets/rally/%s\.js\?v=[0-9a-f]{8}' % n, 'assets/rally/%s.js?v=%s' % (n, hashlib.sha256((A / (n + '.js')).read_bytes()).hexdigest()[:8]), t); assert k == 1, (n, k)
        return t
    rw(R / 'rally.html', stamp); F = pathlib.Path(sys.argv[1]) / 'supabase/functions/submit-mode'
    rw(F / 'core_rally.js', lambda s: one(stages(engine(s)), 'live.py and live6.py: the Rally driving code (rally-r6)', 'live.py, live6.py and live7.py: the Rally driving code (rally-r7)'))
    rw(F / 'handler.ts', lambda s: one(one(s, "import { PAR5 } from './rally_par5.js';", "import { PAR5 } from './rally_par5.js'; import { PAR7 } from './rally_par7.js';"), "  if (PHYS === 'rally-r5' || PHYS === 'rally-r6') rd.par_ms", "  if (PHYS === 'rally-r7') rd.par_ms = PAR7[rd.salt] || PAR5[rd.salt] || Math.round(rd.par_ms * 1.011); else if (PHYS === 'rally-r5' || PHYS === 'rally-r6') rd.par_ms"))
