#!/usr/bin/env python3
"""apply.py <page> [...]: puts Jon's models (assets/driver3d) into the cockpit of index.html / rally.html. Drawing only. Every place must be found exactly once."""
import sys, hashlib, os
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../..'); V = hashlib.sha256(b''.join(open(R + '/assets/driver3d/' + f, 'rb').read() for f in sorted(os.listdir(R + '/assets/driver3d')))).hexdigest()[:8]
def rp(s, a, b):
    if s.count(a) != 1: sys.exit('STOP %d: %s' % (s.count(a), a[:120]))
    return s.replace(a, b)
def apply(s):
    i = s.index('window.TGKCabLook = (function () {'); i = s.index('</script>', i) + 9; s = s[:i] + '\n<script src="assets/driver3d/set.js?v=%s"></script>' % V + s[i:]
    s = rp(s, "    body.userData.sharedGeo = false; body.userData.body = 1; api.body = body; api.lay = lay; return api;", "    body.userData.sharedGeo = false; body.userData.body = 1; api.body = body; api.lay = lay; if (o.ck && !o.still && window.TGKSet && TGKSet.ready) try { TGKSet.driver(THREE, api, { CH: CH, xd: xd, hy: hy, hz: ez + 0.060, sy: SP, sz: zS(0.44) + 0.004, up: DRV_UP, fo: DRV_FO, LG: LG, knD: o.knD || 0 }); } catch (e3) { window.__setErr = String(e3 && e3.stack || e3); } return api;       /* (tools/driver3d) */")
    s = rp(s, "    (function () {\n      var kH = Math.max(0.9, Math.min(1.08, (eyeY - hipY) / 0.66)), HT9", "    (function () { if (CK && window.TGKSet && TGKSet.ready) { TGKSet.seat(THREE, root, { x: xd, y: hipY + 0.010, z: eyeZ - 0.123 + (REC - 0.21) * 0.30 - REC * 0.33, col: m.sc ? m.sc.map(function (q) { return q / 255; }) : null }); return; }\n      var kH = Math.max(0.9, Math.min(1.08, (eyeY - hipY) / 0.66)), HT9")
    s = rp(s, "wm9.userData.noProbe = true; wspin.add(wm9); }", "wm9.userData.noProbe = true; if (CK.round() && window.TGKSet && TGKSet.ready) { wm9.geometry.dispose(); wspin.add(TGKSet.wheel(THREE, wGX)); } else wspin.add(wm9); }")
    s = rp(s, "CK.leverFixed(CK.B, HK9);", "var S39 = window.TGKSet && TGKSet.ready; if (!S39) CK.leverFixed(CK.B, HK9);")
    # both grips stand where the driver sees them
    s = rp(s, 'HK9 = CK.leverPlace({ floorY: floorY, tunH: tunH, eyeZ: eyeZ, eyeY: eyeY });', 'HK9 = CK.leverPlace({ floorY: floorY, tunH: tunH, eyeZ: eyeZ, eyeY: eyeY }); if (CK && window.TGKSet && TGKSet.ready) HK9.top += 0.095;')
    s = rp(s, 'var SK9 = CK.shiftPlace({ floorY: floorY, tunH: tunH, eyeZ: eyeZ, eyeY: eyeY }),', 'var SK9 = (function (q) { if (S39) q.top += 0.050; return q; })(CK.shiftPlace({ floorY: floorY, tunH: tunH, eyeZ: eyeZ, eyeY: eyeY })),')
    s = rp(s, "CK.shiftFixed(CK.B, SK9);", "if (!S39) CK.shiftFixed(CK.B, SK9);")
    s = rp(s, "root.userData.hbrake = { g: hG9, L: HK9.L, r0: HK9.r0, r1: HK9.r1, yaw: 1.15 };", "root.userData.hbrake = { g: hG9, L: HK9.L, r0: HK9.r0, r1: HK9.r1, yaw: 1.15 }; if (CK && S39) { TGKSet.levers(THREE, root); root.userData.set3 = 1; }")
    # built again once the models are here, as for a change of game: never in a race
    s = rp(s, "if (carObj.setInteriorColor && carObj.cabinMesh.userData.ckm && carObj.cabinMesh.userData.ckm !== ckW) {", "if (carObj.setInteriorColor && carObj.cabinMesh.userData.ckm && (carObj.cabinMesh.userData.ckm !== ckW || (window.TGKSet && TGKSet.ready && !carObj.cabinMesh.userData.set3))) {")
    return rp(s, "u !== 'hshift' && u !== 'ckm') nm.userData[u]", "u !== 'hshift' && u !== 'ckm' && u !== 'set3') nm.userData[u]")
if __name__ == '__main__':
    for f in sys.argv[1:]:
        p = open(f, encoding='utf8', newline='').read(); open(f, 'w', encoding='utf8', newline='').write(apply(p)); print(f, V)
