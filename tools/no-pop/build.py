#!/usr/bin/env python3
"""NO POP (looks only). A car that leaves the ground, lands, or starts to tumble is drawn by a different rule from one moment to the next; the two rules never agree exactly, so the car used to jump up to half a meter and several degrees in one frame.
Now the difference between the pose last shown and the new rule's pose is carried over and fades in about a fifth of a second. usage: build.py in.html out.html"""
import pathlib, sys, re
def core(s): return [m.group(0) for m in re.finditer(r'<script>.*?</script>', s, re.S) if 'function generateTrackAt(' in m.group(0)]
def patch(s):
    c0 = core(s); assert c0
    def one(a, b, c=1):
        nonlocal s
        assert s.count(a) == c, (s.count(a), a[:150]); s = s.replace(a, b)
    one("  function wheelPlane(car, X, Z, yaw, hint) {", """  /* NO POP, looks only (tools/no-pop): see there. y0: the height the driving gives the car this frame */
  function noPop(c, s, y0, dt, fresh) { var b = c.body, g = c.group, P = c._np, sw = (s.rb ? 2 : 0) + (s.grounded ? 1 : 0), ry = g.position.y + b.position.y - y0; if (!P) P = c._np = { q: b.quaternion.clone(), e: new THREE.Quaternion(), t: new THREE.Quaternion(), i: new THREE.Quaternion(), y: ry, ey: 0, w: 0, sw: sw };
    if (fresh || !(dt > 0)) { P.w = 0; P.ey = 0; } else { if (sw !== P.sw) { P.ey = C.clamp(P.y - ry, -0.7, 0.7); P.e.copy(b.quaternion).invert().premultiply(P.q); if (P.e.w < 0) { P.e.x *= -1; P.e.y *= -1; P.e.z *= -1; P.e.w *= -1; } P.w = P.e.w > 0.8 ? 1 : 0; }
      var k = Math.exp(-11 * dt); P.ey *= k; P.w *= k; b.position.y += P.ey; if (P.w > 0.004) { P.t.copy(P.i).slerp(P.e, P.w); b.quaternion.premultiply(P.t); } }
    P.sw = sw; P.y = g.position.y + b.position.y - y0; P.q.copy(b.quaternion); }
  function wheelPlane(car, X, Z, yaw, hint) {""")
    one("    if (!on6 && track && track.ax === true) calm6(carObj, dt, false);", "    if (!atRest && track && track.ax !== true) try { noPop(carObj, sim, view.y, dt, put16); } catch (eNP) { window.__npErr = String(eNP && eNP.stack || eNP); }\n    if (!on6 && track && track.ax === true) calm6(carObj, dt, false);")
    # RIDES THE GROUND (looks only): Arcade's lean carries the slope of the ground through a slow spring, so the car leaned into a bank after it had already left it. The same spring is run here on the slope alone and taken back out;
    # what is left is the lean from cornering, and the slope is the one under the four wheels now
    one("    var gt3v = driftMode || !!(track && (track.gt3 || track.arcB)), susp =", "    if (track && track.ax === true && !atRest) { var lb = c._lb || (c._lb = { a: 0, v: 0, c: 0, n: 0 }), cs9 = s.gx * fz - s.gz * fx, of9 = C.smoothstep(0, 6, Math.max(0, Math.abs(s.lat || 0) - track.width / 2)), T9 = Math.atan(cs9) * 0.9 * (0.4 + 0.6 * of9), n9 = Math.max(1, Math.min(12, Math.round(dt * 120))), h9 = Math.min(dt, 0.1) / n9, on9 = s.grounded && !s.rolled && !s.rb && !(s.surf && s.surf.onRamp); if (!s.rb && !s.rolled) { for (var q9 = 0; q9 < n9; q9++) { if (on9) { lb.v += (16 * (T9 - lb.a) - 5.5 * lb.v) * h9; } else lb.v *= Math.exp(-3 * h9); lb.a += lb.v * h9; } if (Math.abs(s.lean) < 1e-9 && Math.abs(s.leanV || 0) < 1e-9 || lb.x === undefined || Math.abs(vx - lb.x) + Math.abs(vz - lb.z) > 6 || lb.rc !== s.recoveries) { lb.a = lb.v = 0; } lb.x = vx; lb.z = vz; lb.rc = s.recoveries; if (onWheels) tr = s.lean - lb.a + Math.atan(cross); } else lb.a = lb.v = 0; }\n    var gt3v = driftMode || !!(track && (track.gt3 || track.arcB)), susp =")
    assert core(s) == c0, 'the simulation text changed'; return s
if __name__ == '__main__':
    s = pathlib.Path(sys.argv[1]).read_text(encoding='utf-8'); o = patch(s); pathlib.Path(sys.argv[2]).write_text(o, encoding='utf-8'); print(sys.argv[2], len(s), '->', len(o))
