#!/usr/bin/env python3
"""RALLY R6 (Jon, 30 Dec 2026, 12:11: "i only want the 2 step launch to engage when a user holds the gas"). Full boost, 6,500 revs and full power at GO only for a driver who holds the gas as the lights go green; anyone else starts with a normal launch.
It starts on 30 Dec, on the road made again that day (Jon, 12:41: "do the launch boost starting now"): the two runs posted there by then held the gas at GO, and with the gas held R6 is R5 to the bit, so no time and no replay changed (t.r6).
  python3 -B tools/rally-v11/live6.py BACKEND_DIR      writes rally.html and core_rally.js, the same text in both"""
import pathlib, sys
R = pathlib.Path(__file__).resolve().parents[2]
def one(s, a, b):
    assert s.count(a) == 1, (s.count(a), a[:70]); return s.replace(a, b)
def core(s):
    s = one(s, "if (!(s.raceTick > 2)) s.zGo = 1; else if (s.zGo > 0", "if (!(s.raceTick > 2)) s.zGo = s.track.r6 === true && thr < 0.3 ? 0 : 1; else if (s.zGo > 0")
    s = one(s, "var TGKRally = { PHYS: 'rally-r5', r5:", "var TGKRally = { PHYS: 'rally-r6', r6: function (date, salt) { return typeof date === 'string' && (date >= '2026-12-31' || (date === '2026-12-30' && salt !== 'd2ecbc')); },       /* (R6) the anti-lag launch only for who holds the gas at GO */ r5:")
    s = one(s, "return TGKRally.r5(date, salt) ? 'rally-r5'", "return TGKRally.r6(date, salt) ? 'rally-r6' : TGKRally.r5(date, salt) ? 'rally-r5'")
    return one(s, "t.r5 = TGKRally.r5(date, salt);", "t.r5 = TGKRally.r5(date, salt); t.r6 = TGKRally.r6(date, salt);")
if __name__ == '__main__':
    F = pathlib.Path(sys.argv[1]) / 'supabase/functions/submit-mode'
    f = R / 'rally.html'; f.write_text(one(core(f.read_text(encoding='utf-8')), "if (zst() && s.phase === 'countdown') thr = 1; ", ""), encoding='utf-8')
    b = F / 'core_rally.js'; b.write_text(core(b.read_text(encoding='utf-8')).replace('live.py: the Rally driving code (rally-r5)', 'live.py and live6.py: the Rally driving code (rally-r6)'), encoding='utf-8')
    h = F / 'handler.ts'; h.write_text(one(h.read_text(encoding='utf-8'), "if (PHYS === 'rally-r5') rd.par_ms", "if (PHYS === 'rally-r5' || PHYS === 'rally-r6') rd.par_ms"), encoding='utf-8')
