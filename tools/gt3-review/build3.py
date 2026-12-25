#!/usr/bin/env python3
"""Builds staff-gt3b3.html (STAFF ONLY) from index.html: brake1 + balance2 + turn3. Same course for all: ?grip=1 is 12% more tire grip, ?phase=2 and ?phase=1 the earlier rounds, ?old=1 the live gt3-r6.1 car. usage: build3.py <day>"""
import pathlib, subprocess, sys
root = pathlib.Path(__file__).resolve().parents[2]; sys.path.insert(0, str(root / 'tools/gt3-review')); import turn3
PIN = sys.argv[1]; P2 = root / 'staff-gt3b2.html'; keep = P2.read_bytes()
try: subprocess.run([sys.executable, '-W', 'ignore', str(root / 'tools/gt3-review/build2.py'), PIN], check=True); s = P2.read_text(encoding='utf-8')
finally: P2.write_bytes(keep)       # the earlier pages stay exactly as they were
s = turn3.apply(s, PIN)
def one(a, b):
    global s
    assert s.count(a) == 1, a; s = s.replace(a, b)
one("var GT3B3 = { from: '%s' }" % PIN, "var GT3B3 = { from: typeof location !== 'undefined' && /[?&]phase=[12]/.test(location.search) ? '9999-12-31' : '%s' }, GQ3 = typeof location !== 'undefined' && /[?&]grip=1/.test(location.search) ? 1.12 : 1" % PIN)
one("muF: 1.57, muR: 1.66,", "muF: 1.57 * GQ3, muR: 1.66 * GQ3,")
one('GT3 BALANCE 2 STAFF</div>', 'GT3 TURN-IN 3 STAFF</div>')
i = s.rindex('</body>'); s = s[:i] + '<script>(function(){var q=location.search,g=document.getElementById("gb1");if(/[?&]phase=2/.test(q)){g.textContent="PHASE 2 (compare)";g.style.background="#7a5a1f";}else if(/[?&]grip=1/.test(q)&&!/[?&](old|phase)=/.test(q)){g.textContent="TURN-IN 3 + MORE GRIP";g.style.background="#1f7a45";}})();</script>' + s[i:]
(root / 'staff-gt3b3.html').write_text(s, encoding='utf-8'); print('staff-gt3b3.html', len(s))
