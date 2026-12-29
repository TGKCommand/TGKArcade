#!/usr/bin/env python3
"""OFF-ROAD DRIVING 1, STAFF PAGES ONLY. patch(html) puts off_core.js into the page's simulation behind t.off1; staff-offroad.html (Realistic, Drift) and staff-rally-offroad.html are written by staff.py. Never apply this to index.html or rally.html without new physics ids and the same change on the server."""
import pathlib, re
H = pathlib.Path(__file__).resolve().parent
def patch(page, rally=False):
    B = [m.group(0) for m in re.finditer(r'<script>.*?</script>', page, re.S) if 'function generateTrackAt(' in m.group(0)]; assert len(B) == 1; s = B[0]
    def one(a, b, c=1):
        nonlocal s
        assert s.count(a) == c, (s.count(a), a[:150]); s = s.replace(a, b)
    one("  function Sim(track) { this.track = track;", (H / 'off_core.js').read_text() + "  function Sim(track) { this.track = track;")
    one("      // the road's own slope, crest or camber is not a bump:", "      if (t.off1 === true && sf2) { if (!this.oHad) { this.oHad = true; } if (!t.wx && this.dPk) this.dPk[0] = this.dPk[1] = this.dPk[2] = this.dPk[3] = 1; if (t.rally === true) this.oB = smoothstep(1.0, 2.5, Math.abs(this.lat) - half); else for (wi2 = 0; wi2 < 4; wi2++) { var oX = fx0 * WXs[wi2] + fz0 * WYs[wi2], oZ = fz0 * WXs[wi2] - fx0 * WYs[wi2]; offWheel(this, t, wi2, this.x + oX, this.z + oZ, this.sGo[wi2].lat, kb4); } sl *= offHill(this, dt); }\n      // the road's own slope, crest or camber is not a bump:")
    one("  Sim.prototype.step = function (bits) {\n    var SX = ", "  Sim.prototype.step = function (bits) {\n    if (typeof window !== 'undefined' && window.__off1 && this.track.ax !== true) this.track.off1 = window.__off1.on;\n    var SX = ")
    if not rally: one("var fz = Fz[i] > 0 ? Fz[i] : 0, vx = u - r * Y[i]", "var fz = Fz[i] > 0 ? Fz[i] : 0; if (s.oLd) { fz += (i < 2 ? Fzf0 : Fzr0) * s.oLd; if (!(fz > 0) || !(Fz[i] > 0)) fz = 0; } var vx = u - r * Y[i]")
    # traction control lets the tires dig as far as this ground needs before they pull best
    if not rally: one("Te *= 1 - tcs * (1 - clamp(1 - (srA - tcT) / 0.06, 0.12, 1));", "if (s.oB > 0 && s.dPk) tcT += (Math.max(tcT, D.srPeak * s.dPk[2] * 0.9) - tcT) * s.oB; Te *= 1 - tcs * (1 - clamp(1 - (srA - tcT) / 0.06, 0.12, 1));")
    a = "this.felledList.push(p); this.u *= (t.stx"; i = s.index(a); assert s.count(a) == 1
    j = s.index("       /* a thin tree hit at over 20 mph snaps", i); old = s[i:j]
    s = s[:i] + "this.felledList.push(p); if (t.off1 === true) offSnap(this, -vn0, 9 + Math.max(0, P.r[p] - 0.38) * 40, n0x, n0z, cx, cz); else { " + old[len("this.felledList.push(p); "):] + " }" + s[j:]
    one("            if (c4) this.r *= sc0;", "            if (t.off1 === true) offKick(this, j, nx, nz); if (c4) this.r *= sc0;")
    return page.replace(B[0], s)
