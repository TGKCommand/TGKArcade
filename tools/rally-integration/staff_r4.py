"""RALLY R4 staff page: rally.html on this branch, loading Rally from assets/rally, sealed like the Stage 3 staff pages (own storage copy, signed out, only reading requests reach the server). python3 tools/rally-integration/staff_r4.py
Leaving it for Arcade, Realistic, Drift or the garage opens the normal live game."""
import re
src = open('tools/stage3/staff.py', encoding='utf-8').read(); SEAL = eval(src[src.index('SEAL = ') + 7:src.index("\nfor f, out in")])
SEAL = SEAL.replace('tgk.staffSmooth', 'tgk.staffRallyR4').replace('STAFF TEST: smooth racing.', 'STAFF TEST: Rally R4.')
s = open('rally.html', encoding='utf-8', newline='').read(); s = s.replace('<head>', '<head>' + SEAL, 1)
s, n = re.subn(r"(['\"])rally\.html(\?|\1)", r"\1staff-rally-r4.html\2", s)
open('staff-rally-r4.html', 'w', encoding='utf-8', newline='').write(s); print(len(s), 'links', n)

# ride.js and sound.js are used by the live page too, so the staff page gets its own copies: putting it online changes no file the live game loads
import pathlib as P4
d4 = P4.Path('assets/rally-r4-staff'); d4.mkdir(exist_ok=True); f4 = P4.Path('staff-rally-r4.html'); t4 = f4.read_bytes().decode()
for n4 in ('ride.js', 'sound.js'):
    a4 = '<script src="assets/rally/%s?v=' % n4; assert t4.count(a4) == 1, n4
    (d4 / n4).write_bytes(P4.Path('assets/rally/' + n4).read_bytes()); t4 = t4.replace(a4, a4.replace('assets/rally/', 'assets/rally-r4-staff/'))
f4.write_bytes(t4.encode()); print('staff copies: ride.js, sound.js')
