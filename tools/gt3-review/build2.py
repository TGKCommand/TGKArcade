#!/usr/bin/env python3
"""Builds staff-gt3b2.html (STAFF ONLY): build.py's page with phase 2 (balance2.py) on top. ?phase=1 drives the phase 1 car and ?old=1 the live gt3-r6.1 car, all on the same course. usage: build2.py <day>"""
import pathlib, re, sys
root = pathlib.Path(__file__).resolve().parents[2]; sys.path.insert(0, str(root / 'tools/gt3-review')); import balance2
PIN = sys.argv[1]; P1 = root / 'staff-gt3b1.html'; keep = P1.read_bytes(); src = (root / 'tools/gt3-review/build.py').read_text(encoding='utf-8')
try: exec(compile(src.replace('__file__', repr(str(root / 'tools/gt3-review/build.py'))), 'build.py', 'exec')); s = P1.read_text(encoding='utf-8')
finally: P1.write_bytes(keep)       # the phase 1 page stays exactly as it was
s = balance2.apply(s, PIN); G = "var GT3B2 = { from: '%s' }" % PIN; assert s.count(G) == 1
s = s.replace(G, "var GT3B2 = { from: typeof location !== 'undefined' && /[?&]phase=1/.test(location.search) ? '9999-12-31' : '%s' }" % PIN)
assert s.count('GT3 BRAKES 1 STAFF</div>') == 1; s = s.replace('GT3 BRAKES 1 STAFF</div>', 'GT3 BALANCE 2 STAFF</div>')
i = s.rindex('</body>'); s = s[:i] + '<script>if(/[?&]phase=1/.test(location.search)){var g2=document.getElementById("gb1");g2.textContent="PHASE 1 BRAKES (compare)";g2.style.background="#7a5a1f";}</script>' + s[i:]
(root / 'staff-gt3b2.html').write_text(s, encoding='utf-8'); print('staff-gt3b2.html', len(s))
