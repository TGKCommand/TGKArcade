#!/usr/bin/env python3
"""RALLY R5, LIVE (Jon, 30 Dec 2026, 11:18: "deploy this current rally version to live game today since we are good with the physics for now").
His setup of 08:41 as the car for everybody: new gearbox, tires and suspension, soft taps, 80% power with full power and anti-lag at the start; R4 handbrake, drivetrain and steering. And the approved ride (stage 2) and the stronger blips.
  python3 -B tools/rally-v11/live.py BACKEND_DIR
Writes rally.html and BACKEND_DIR/supabase/functions/submit-mode/core_rally.js: the same driving code, word for word.
Nothing depends on the page any more: a road says itself which car drives on it (t.r5), so an old day, its ghosts and its replays keep the car they were driven with."""
import pathlib, re, sys
H = pathlib.Path(__file__).resolve().parent; R = H.parents[1]; sys.path.insert(0, str(H)); sys.dont_write_bytecode = True
import stage1 as S1, compare as CM
one = S1.one
ON = {'tire', 'box', 'chassis', 'taps', 'low', 'start'}
START, TODAY, SALT0 = '2026-12-31', '2026-12-30', (R / 'tools/rally-v11/r5_today.txt').read_text().strip()
def core(s):
    s = CM.engine(s)
    s, n = re.subn(r"typeof window !== 'undefined' && !!window\.__v11 && window\.__v11\.(\w+) === true", lambda m: '!!(s.track && s.track.r5 === true)' if m[1] in ON else 'false', s); assert n == 10, n
    i = s.index("V11S = typeof window === 'undefined'"); s = s[:i] + 'V11S = 0' + s[s.index(';', i):]
    i = s.index("    if (typeof window !== 'undefined' && window.__v11 && window.__v11.gravel === true)"); s = s[:i] + s[s.index('\n', i) + 1:]
    assert '__v11' not in s; return s
def rules(s):
    s = one(s, "var TGKRally = { PHYS: 'rally-r4', phys: function (date, salt) { return TGKRally.off1(date, salt)", "var TGKRally = { PHYS: 'rally-r5', r5: function (date, salt) { return typeof date === 'string' && (date >= '%s' || (date === '%s' && salt !== '%s')); },       /* (R5) Jon's setup of 30 Dec: from the next race day, and at once on a road made again on the day itself. Every earlier road keeps its own car */ phys: function (date, salt) { return TGKRally.r5(date, salt) ? 'rally-r5' : TGKRally.off1(date, salt)" % (START, TODAY, SALT0))
    return one(s, "t.off1 = TGKRally.off1(date, salt); C.internals.makeRally(t);", "t.off1 = TGKRally.off1(date, salt); t.r5 = TGKRally.r5(date, salt); C.internals.makeRally(t);")
if __name__ == '__main__':
    B = pathlib.Path(sys.argv[1]) / 'supabase/functions/submit-mode/core_rally.js'; f = R / 'rally.html'; p = f.read_text(encoding='utf-8'); b = B.read_text(encoding='utf-8'); i, j = S1.core(p); old = p[i:j]; assert b.count(old.strip()) == 1
    new = core(old); p = rules(p[:i] + new + p[j:]); b = rules(b.replace(old.strip(), new.strip()).replace('the Rally driving code (rally-r4)', 'the Rally driving code (rally-r5)').replace('tools/rally-live/build_rally_page.py', 'tools/rally-v11/live.py', 1))
    import live_page; p = live_page.patch(p)
    f.write_text(p, encoding='utf-8'); B.write_text(b, encoding='utf-8'); print('rally.html', len(p), '| core_rally.js', len(b))
