#!/usr/bin/env python3
"""RALLY R9 (Jon, 1 Jan 2027: "in rally there are too many tracks that have too much asphalt. max asphalt in a track should be 40%"). From race day 2027-01-02 no stage has more than 40% of its length on asphalt (dry, wet or cleared of snow).
New mixes for coast, farm and climb; every road is then measured and its asphalt shortened if it is still over. The driving engine is not touched: only which surface lies where. Every earlier road keeps its own.
  python3 -B tools/rally-live/asphalt40.py BACKEND_DIR      writes assets/rally/stages.js, its stamp in rally.html, and the server's core_rally.js and handler.ts"""
import hashlib, pathlib, re, sys
R = pathlib.Path(__file__).resolve().parents[2]
def one(s, a, b):
    assert s.count(a) == 1, (s.count(a), a[:80]); return s.replace(a, b)
def stages(s):
    s = one(s, "mix: [['asphalt'], ['asphalt', 'asphalt', 'sandy', 'asphalt', 'asphalt']] },", "mix: [['asphalt'], ['asphalt', 'asphalt', 'sandy', 'asphalt', 'asphalt']], mix40: [['sandy', 'asphalt', 'sandy'], ['asphalt', 'sandy', 'asphalt', 'sandy', 'sandy'], ['sandy', 'asphalt', 'sandy', 'asphalt', 'sandy'], ['sandy', 'asphalt', 'sandy', 'asphalt']] },")
    s = one(s, "mix: [['asphalt'], ['asphalt', 'gravel', 'asphalt'], ['asphalt', 'asphalt', 'dirt', 'asphalt']] },", "mix: [['asphalt'], ['asphalt', 'gravel', 'asphalt'], ['asphalt', 'asphalt', 'dirt', 'asphalt']], mix40: [['gravel', 'asphalt', 'dirt'], ['dirt', 'asphalt', 'gravel', 'asphalt', 'dirt'], ['asphalt', 'gravel', 'dirt', 'gravel'], ['gravel', 'dirt', 'asphalt']] },")
    s = one(s, "mix: [['asphalt'], ['asphalt', 'gravel', 'asphalt', 'gravel'], ['gravel', 'asphalt'], ['asphalt', 'gravel', 'asphalt']] } }, k, q;", "mix: [['asphalt'], ['asphalt', 'gravel', 'asphalt', 'gravel'], ['gravel', 'asphalt'], ['asphalt', 'gravel', 'asphalt']], mix40: [['gravel', 'asphalt', 'gravel'], ['asphalt', 'gravel', 'asphalt', 'gravel', 'gravel'], ['gravel', 'asphalt', 'gravel', 'asphalt', 'gravel'], ['gravel', 'gravel', 'asphalt']] } }, k, q;")
    s = one(s, "var TGKRally = { PHYS: 'rally-r8',", """var TGKRally = { PHYS: 'rally-r9',
  /* (ASPHALT 40, Jon, 1 Jan 2027) no stage has more than 40% of its length on asphalt, dry, wet or cleared of snow. tarmac: the share it has. lay40: the same pieces in the same order, the asphalt ones shortened until they fit, what is left goes to the road beside them */
  a40: function (date) { return typeof date === 'string' && date >= '2027-01-02'; }, TAR: { asphalt: 1, wetAsphalt: 1, cleared: 1 },
  tarmac: function (R) { var a = 0, i; for (i = 0; i < R.length; i++) if (TGKRally.TAR[R[i][1]]) a += (i + 1 < R.length ? R[i + 1][0] : 1) - R[i][0]; return a; },
  lay40: function (R) { var a = TGKRally.tarmac(R), n = R.length, f = 0.385 / a, L = [], i, j, c, p = 0; if (a <= 0.40) return R; for (i = 0; i < n; i++) L.push((i + 1 < n ? R[i + 1][0] : 1) - R[i][0]); for (i = 0; i < n; i++) if (TGKRally.TAR[R[i][1]]) { c = L[i] * (1 - f); L[i] -= c; for (j = i + 1; j < n && TGKRally.TAR[R[j][1]]; j++); if (j >= n) for (j = i - 1; j >= 0 && TGKRally.TAR[R[j][1]]; j--); if (j >= 0) L[j] += c; } return R.map(function (q, k) { var o = [p, q[1]]; p += L[k]; return o; }); },""")
    s = one(s, "return date >= '2027-01-02' ? 'rally-r8'", "return date >= '2027-01-02' ? 'rally-r9'")
    return one(s, "t.rlLaid = C.internals.rlSurfaces(t, G).map(function (r) { return [r[0], r[1]]; });", "t.rlLaid = C.internals.rlSurfaces(t, TGKRally.a40(date) && G.mix40 ? Object.assign({}, G, { mix: G.mix40 }) : G).map(function (r) { return [r[0], r[1]]; }); if (TGKRally.a40(date)) t.rlLaid = TGKRally.lay40(t.rlLaid);")
def rw(p, f): t = p.read_bytes().decode(); t = f(t); p.write_bytes(t.encode())
if __name__ == '__main__':
    A = R / 'assets/rally'; rw(A / 'stages.js', stages)
    def stamp(t):
        t, k = re.subn(r'assets/rally/stages\.js\?v=[0-9a-f]{8}', 'assets/rally/stages.js?v=' + hashlib.sha256((A / 'stages.js').read_bytes()).hexdigest()[:8], t); assert k == 1, k; return t
    rw(R / 'rally.html', stamp); F = pathlib.Path(sys.argv[1]) / 'supabase/functions/submit-mode'
    rw(F / 'core_rally.js', stages)
    rw(F / 'handler.ts', lambda s: one(one(s, "import { PAR7 } from './rally_par7.js';", "import { PAR7 } from './rally_par7.js'; import { PAR9 } from './rally_par9.js';"), "  if (PHYS === 'rally-r7' || PHYS === 'rally-r8') rd.par_ms = PAR7", "  if (PHYS === 'rally-r7' || PHYS === 'rally-r8' || PHYS === 'rally-r9') rd.par_ms = (PHYS === 'rally-r9' && PAR9[rd.salt]) || PAR7"))
