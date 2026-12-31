"""The new ground in players' Rally: two places in rally.html are joined to it, and its four files are asked for by their stamps. Safe to run again: it only renews the stamps.   python3 tools/world/live_w2.py"""
import hashlib, re
s = open('rally.html', encoding='utf-8', newline='').read(); F = ('ground', 'marks', 'nearroad', 'rally-ground')
def rp(a, b):
    global s
    assert s.count(a) == 1, (s.count(a), a[:70]); s = s.replace(a, b)
st = lambda p: hashlib.sha256(open(p, 'rb').read()).hexdigest()[:8]
if 'assets/world-shared/marks.js' not in s:
    rp('  function gndH(x, z, top) { var best = null', '  function gndH(x, z, top) { if (window.TGKRallyGround) { var w2 = TGKRallyGround.y && TGKRallyGround.y(x, z, top); if (w2 !== null && w2 !== undefined) return w2; } var best = null')
    rp('    var RD = RR.rideStep(dt', '    if (window.TGKRallyGround && TGKRallyGround.press && track.rally) TGKRallyGround.press(track, sim, view); var RD = RR.rideStep(dt')
    i = s.index('</script>', s.index('<script src="assets/rally/connect.js')) + 9; s = s[:i] + ''.join('<script src="assets/world-shared/%s.js?v=0"></script>' % f for f in F) + s[i:]
for f in F: s, n = re.subn(r'assets/world-shared/%s\.js\?v=[0-9a-f]+' % f, 'assets/world-shared/%s.js?v=%s' % (f, st('assets/world-shared/%s.js' % f)), s); assert n == 1, f
open('rally.html', 'w', encoding='utf-8', newline='').write(s); print('rally.html', len(s))
