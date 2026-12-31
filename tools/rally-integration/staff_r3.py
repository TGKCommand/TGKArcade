"""RALLY R3 staff page: rally.html on this branch, loading Rally from assets/rally, sealed like the Stage 3 staff pages (own storage copy, signed out, only reading requests reach the server). python3 tools/rally-integration/staff_r3.py
Leaving it for Arcade, Realistic, Drift or the garage opens the normal live game."""
import re
src = open('tools/stage3/staff.py', encoding='utf-8').read(); SEAL = eval(src[src.index('SEAL = ') + 7:src.index("\nfor f, out in")])
SEAL = SEAL.replace('tgk.staffSmooth', 'tgk.staffRallyR3').replace('STAFF TEST: smooth racing.', 'STAFF TEST: Rally R3.')
s = open('rally.html', encoding='utf-8', newline='').read(); s = s.replace('<head>', '<head>' + SEAL, 1)
s, n = re.subn(r"(['\"])rally\.html(\?|\1)", r"\1staff-rally-r3.html\2", s)
open('staff-rally-r3.html', 'w', encoding='utf-8', newline='').write(s); print(len(s), 'links', n)
