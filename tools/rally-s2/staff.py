"""Staff pages for the phone test of S2 (memory, speed, switching). Nothing is saved or sent.   python3 tools/rally-s2/staff.py LIVE_CHECKOUT"""
import re, sys, hashlib
rd = lambda f: open(f, encoding='utf-8', newline='').read(); st = lambda f: hashlib.sha256(open(f, 'rb').read()).hexdigest()[:8]; LIVE = sys.argv[1]; OUT = sys.argv[2]; D = 'assets/rally-s2-staff/'; import os, shutil; os.makedirs(OUT + '/' + D, exist_ok=True)
MINE = ['assets/rally/' + n for n in ('life.js', 'codriver.js', 'menu.js', 'screens.js', 'world.js', 'light.js')] + ['assets/world-shared/rally-ground.js']       # S2's own versions: kept apart, so that no file of the players' game is touched
for f in MINE: shutil.copy(f, OUT + '/' + D + os.path.basename(f))
src = rd('tools/stage3/staff.py'); SEAL = eval(src[src.index('SEAL = ') + 7:src.index("\nfor f, out in")]).replace('tgk.staffSmooth', 'tgk.staffMemory').replace('STAFF TEST: smooth racing.', 'STAFF TEST: memory.')
M, ML, RL = 'staff-memory.html', 'staff-memory-live.html', 'staff-memory-rally.html'
def top(js): return "<script>window.__mtrStore = window.sessionStorage;" + js + "</script><script src=\"" + D + "staff-meter.js?v=" + st(OUT + '/' + D + 'staff-meter.js') + "\"></script>"
def go(s, back):
    s, n = re.subn(r"(['\"])rally\.html(\?|\1)", r"\1" + RL + r"\2", s); s, k = re.subn(r"location\.(replace\(|href = )'\./(\?|')", r"location.\1'" + back + r"\2", s); return s, n, k
for f, out, js in ((LIVE + '/index.html', ML, "window.__mtr = { way: 'live', name: 'Live version', links: [['Switch to NEW', '%s'], ['Rally', '%s']] };" % (M, RL)), ('index.html', M, "window.__mtr = { way: 'new', name: 'NEW (S2)', links: [['Switch to live', '%s'], ['Rally', '%s']] };" % (ML, RL)),
  ('rally.html', RL, "(function () { var q = new URLSearchParams(location.search), old = q.get('lists') === '1', st = q.get('stage') || 'desert', u = function (s, o) { return '%s?stage=' + s + (o ? '&lists=1' : ''); }; window.__mtr = { rally: true, way: old ? 'live' : 'new', name: old ? 'Rally, live way' : 'Rally, NEW (less memory)', links: [[old ? 'Switch to NEW' : 'Switch to live way', u(st, !old)], ['Desert', u('desert', old)], ['Pine', u('pine', old)], ['Other games', '%s']] }; })();" % (RL, M))):
    s = rd(f); s = s.replace('<head>', '<head>' + SEAL + top(js), 1); s, n, k = go(s, M)
    if f == 'rally.html':
        for q in MINE: s, c = re.subn(re.escape(q) + r'(?=\?v=)', D + os.path.basename(q), s); assert c, q
        s = s.replace("return '" + RL + "?stage=' + st + ", "return '" + RL + "?stage=' + st + (/[?&]lists=1/.test(location.search) ? '&lists=1' : '') + ", 1); assert "'&lists=1' : '') + (sky" in s
    open(OUT + '/' + out, 'w', encoding='utf-8', newline='').write(s); print(out, len(s), 'links', n, k)
