"""W2 staff page: rally.html on this branch with the shared ground on top, sealed like the other staff pages (own storage, signed out, nothing is sent). python3 tools/world/staff_w2.py
Two places in the copy are joined to the new ground: the height of the drawn ground, and the moment before the car is set on its wheels. The live page is not changed."""
import re
src = open('tools/stage3/staff.py', encoding='utf-8').read(); SEAL = eval(src[src.index('SEAL = ') + 7:src.index("\nfor f, out in")])
SEAL = SEAL.replace('tgk.staffSmooth', 'tgk.staffRallyW2').replace('STAFF TEST: smooth racing.', 'STAFF TEST: Ground W2.')
s = open('rally.html', encoding='utf-8', newline='').read(); s = s.replace('<head>', '<head>' + SEAL, 1)
def rp(a, b):
    global s
    assert s.count(a) == 1, (s.count(a), a[:70]); s = s.replace(a, b)
rp('  function gndH(x, z, top) { var best = null', '  function gndH(x, z, top) { if (window.TGKRallyGround) { var w2 = TGKRallyGround.y && TGKRallyGround.y(x, z, top); if (w2 !== null && w2 !== undefined) return w2; } var best = null')
rp('    var RD = RR.rideStep(dt', '    if (window.TGKRallyGround && TGKRallyGround.press && track.rally) TGKRallyGround.press(track, sim, view); var RD = RR.rideStep(dt')
i = s.index('</script>', s.index('<script src="assets/rally/connect.js')) + 9; s = s[:i] + ''.join('<script src="assets/world-shared/%s.js"></script>' % f for f in ('ground', 'marks', 'nearroad', 'rally-ground', 'staff-w2')) + s[i:]
# the staff page stays on the ground that was picked, not on the stage of the day
rp('  /* the server says whether Rally is open and which stage', '  window.__w2 = 1;\n  /* the server says whether Rally is open and which stage')
rp("window.__rally.ask = function () { var c = window.TGK_CONFIG || {}; if (!c.supabaseUrl", "window.__rally.ask = function () { if (window.__w2) return; var c = window.TGK_CONFIG || {}; if (!c.supabaseUrl")
s, n = re.subn(r"(['\"])rally\.html(\?|\1)", r"\1staff-rally-ground.html\2", s)
open('staff-rally-ground.html', 'w', encoding='utf-8', newline='').write(s); print(len(s), 'links', n)
