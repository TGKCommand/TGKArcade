#!/usr/bin/env python3
"""Builds staff-gt3b4.html (STAFF ONLY): build3.py's page with power4.py on top. ?phase=3 drives round 3 and ?old=1 the live gt3-r6.1 car on the same course. usage: build4.py <day>"""
import pathlib, subprocess, sys
root = pathlib.Path(__file__).resolve().parents[2]; sys.path.insert(0, str(root / 'tools/gt3-review')); import power4
PIN = sys.argv[1]; P3 = root / 'staff-gt3b3.html'; keep = P3.read_bytes()
try: subprocess.run([sys.executable, str(root / 'tools/gt3-review/build3.py'), PIN], check=True); s = P3.read_text(encoding='utf-8')
finally: P3.write_bytes(keep)
s = power4.apply(s, PIN)
def one(a, b):
    global s
    assert s.count(a) == 1, a; s = s.replace(a, b)
one("var GT3B4 = { from: '%s' }" % PIN, "var GT3B4 = { from: typeof location !== 'undefined' && /[?&]phase=[123]/.test(location.search) ? '9999-12-31' : '%s' }" % PIN)
one('GT3 TURN-IN 3 STAFF</div>', 'GT3 POWER 4 STAFF</div>')
i = s.rindex('</body>'); s = s[:i] + '<script>if(/[?&]phase=3/.test(location.search)){var g4=document.getElementById("gb1");g4.textContent="ROUND 3 (compare)";g4.style.background="#7a5a1f";}</script>' + s[i:]
(root / 'staff-gt3b4.html').write_text(s, encoding='utf-8'); print('staff-gt3b4.html', len(s))
