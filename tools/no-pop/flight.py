#!/usr/bin/env python3
"""ONE FLIGHT, ONE RULE (looks only). From the moment the wheels leave the ground to the moment they are back, the car is drawn where the driving has it, by one rule. Before, the first quarter second had a rule of its own: the car was drawn sinking 20 cm and was then pulled back up.
And for half a second after a take-off or a landing, a step in the drawn height is taken up and let go like a car on its springs. usage: flight.py in.html out.html (on a page that already has build.py's change)"""
import pathlib, sys
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent)); from build import core
NEW = """  function noPop(c, s, y0, dt, fresh) { var b = c.body, g = c.group, P = c._np, sw = (s.rb ? 2 : 0) + (s.grounded ? 1 : 0), h = Math.min(Math.max(dt, 0), 0.05);
    if (!s.grounded && !s.rb && !s.rolled && !fresh) { var H = 0.45, L = H - (c.stance || 0), q = b.quaternion, ux = 2 * (q.x * q.y - q.w * q.z), uy = 1 - 2 * (q.x * q.x + q.z * q.z), uz = 2 * (q.y * q.z + q.w * q.x); b.position.set(-ux * L, H - uy * L, -uz * L); }       /* in the air: the middle of mass stays where the driving has it, exactly as in the free-body rule that follows */
    var ry = g.position.y + b.position.y - y0; if (!P) P = c._np = { q: b.quaternion.clone(), e: new THREE.Quaternion(), t: new THREE.Quaternion(), i: new THREE.Quaternion(), r: new THREE.Quaternion(), y: ry, ry: ry, ey: 0, ve: 0, w: 0, vw: 0, T: 9, sw: sw };
    if (fresh || !(dt > 0)) { P.w = P.vw = P.ey = P.ve = 0; P.T = 9; } else { P.T += dt; if (sw !== P.sw) P.T = 0;
      if (P.T < 0.5) { var d = ry - P.ry, m = 0.5 * h, x = d > m ? d - m : d < -m ? d + m : 0; P.ey = C.clamp(P.ey - x, -0.8, 0.8); }
      if (P.T === 0) { P.e.copy(b.quaternion).invert().premultiply(P.q); if (P.e.w < 0) { P.e.x *= -1; P.e.y *= -1; P.e.z *= -1; P.e.w *= -1; } P.w = P.e.w > 0.8 ? 1 : 0; P.vw = 0; }
      var w0 = 13, k = 1 + 2 * w0 * h + w0 * w0 * h * h; P.ve = (P.ve - w0 * w0 * h * P.ey) / k; P.ey += P.ve * h; P.vw = (P.vw - w0 * w0 * h * P.w) / k; P.w += P.vw * h; b.position.y += P.ey; if (P.w > 0.004) { P.t.copy(P.i).slerp(P.e, P.w); b.quaternion.premultiply(P.t); } }
    P.sw = sw; P.ry = ry; P.y = g.position.y + b.position.y - y0; P.q.copy(b.quaternion); }
"""
def patch(s):
    c0 = core(s); i = s.index("  function noPop(c, s, y0, dt, fresh) {"); j = s.index("  function wheelPlane(car, X, Z, yaw, hint) {", i); assert s.count("  function noPop(c, s, y0, dt, fresh) {") == 1 and j - i < 2500, j - i
    s = s[:i] + NEW + s[j:]; assert core(s) == c0; return s
if __name__ == '__main__':
    s = pathlib.Path(sys.argv[1]).read_text(encoding='utf-8'); o = patch(s); pathlib.Path(sys.argv[2]).write_text(o, encoding='utf-8'); print(sys.argv[2], len(s), '->', len(o))
