#!/usr/bin/env python3
"""Builds staff-gt3b5.html (STAFF ONLY): build4.py's page with counter5.py on top and the plain Arcade note. ?phase=4 drives round 4 and ?old=1 the live gt3-r6.1 car on the same course. usage: build5.py <day>"""
import pathlib, subprocess, sys
root = pathlib.Path(__file__).resolve().parents[2]; sys.path.insert(0, str(root / 'tools/gt3-review')); import counter5, arcade_note
PIN = sys.argv[1]; P4 = root / 'staff-gt3b4.html'; keep = P4.read_bytes()
try: subprocess.run([sys.executable, str(root / 'tools/gt3-review/build4.py'), PIN], check=True); s = P4.read_text(encoding='utf-8')
finally: P4.write_bytes(keep)
s = counter5.apply(s, PIN)
def one(a, b):
    global s
    assert s.count(a) == 1, a; s = s.replace(a, b)
one("var GT3B5 = { from: '%s' }" % PIN, "var GT3B5 = { from: typeof location !== 'undefined' && /[?&]phase=[1234]/.test(location.search) ? '9999-12-31' : '%s' }" % PIN)
one('GT3 POWER 4 STAFF</div>', 'GT3 ROUND 5 STAFF</div>')
E = 'return F.apply(this, arguments); }; })();</script>'; k = s.index(E) + len(E); s = s[:k] + arcade_note.JS + s[k:]
i = s.rindex('</body>'); s = s[:i] + '<script>if(/[?&]phase=4/.test(location.search)){var g5=document.getElementById("gb1");g5.textContent="ROUND 4 (compare)";g5.style.background="#7a5a1f";}</script>' + s[i:]
(root / 'staff-gt3b5.html').write_text(s, encoding='utf-8'); print('staff-gt3b5.html', len(s))
