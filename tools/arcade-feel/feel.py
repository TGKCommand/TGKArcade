"""ARCADE FEEL (staff test, 2026-12-27; Jon: "arcade feels to much to realistic now and not arcade style"). Puts two livelier settings next to the live Arcade physics, in a COPY of the live core.
Only a course that asks for it (generateTrack hint feel: 1 or 2) drives by them; every other course runs exactly the live lines.   python3 feel.py <core_arcade.js> <out.js>"""
import sys
# NEW (1) and EXTRA (2), next to today's numbers. Every car uses the same ones.
F = """  /* (ARCADE FEEL) what a course with feel 1 (New) or 2 (Extra) changes. pull, launch, top speed; steering rack; slides start easier (ps), stay longer (catchA, catchB: where the car pulls itself straight), are caught easier (cs) and keep their speed (sb);
     more lean before it can go over (roll, leanMax, tipK); landings upset it less (landK); wx: how much of the weather reaches the tires; gA: gravity in the air; jB: jump height on the course */
  var AXF = [null,
    Object.freeze(Object.assign({}, AXU, { engine: 10.6, tractionLaunch: 10.0, vMax: 90, topV: 75, sIn: 7.5, sOut: 12, ps: 0.64, psFade: 0.55, catchA: 0.36, catchB: 0.85, cs: 1.6, kR: 1.40, sb: 0.24, sbU0: 45, sbU1: 65, sbC: 0.55, sbD: 0.8, roll: 0.36, leanMax: 0.68, tipK: 2.1, landK: 0.45, wx: 0.25, gA: 8.2, jB: 1.15 })),
    Object.freeze(Object.assign({}, AXU, { engine: 11.6, tractionLaunch: 11.2, vMax: 95, topV: 80, sIn: 8.5, sOut: 14, ps: 0.70, psFade: 0.45, catchA: 0.44, catchB: 0.95, cs: 2.0, kR: 1.38, sb: 0.34, sbU0: 48, sbU1: 70, sbC: 0.7, sbD: 0.95, roll: 0.46, leanMax: 0.80, tipK: 2.4, landK: 0.30, wx: 0.12, gA: 7.4, jB: 1.35 }))], AXJF = 0;
"""
def apply(s):
    def r(a, b, n=1):
        nonlocal s
        assert s.count(a) == n, (s.count(a), a[:110]); s = s.replace(a, b)
    r("  var B_BOOST = 1048576;", F + "  var B_BOOST = 1048576;")
    r("AC = AX ? (this.track.slow5 === true ? AXU5 : AXU) : null;", "AC = AX ? (this.track.feel ? AXF[this.track.feel] : this.track.slow5 === true ? AXU5 : AXU) : null;")
    r("    A.m = (A.mF + A.mR) / 2; s.wxG = A.m; return A; }", "    if (t.feel) { var kw = AXF[t.feel].wx; A.mF = 1 + (A.mF - 1) * kw; A.mR = 1 + (A.mR - 1) * kw; A.pF = 1 + (A.pF - 1) * kw; A.pR = 1 + (A.pR - 1) * kw; A.d *= kw; A.tq *= kw; A.h *= kw; for (i = 0; i < 4; i++) s.wMu[i] = 1 + (s.wMu[i] - 1) * kw; }\n    A.m = (A.mF + A.mR) / 2; s.wxG = A.m; return A; }")
    r("    else { this.vy -= 9.81 * dt; this.y += this.vy * dt;", "    else { this.vy -= (t.feel ? AXF[t.feel].gA : 9.81) * dt; this.y += this.vy * dt;")
    r("    for (ss = 0; ss < nS; ss++) { vy -= 9.81 * dt; push = 0;", "    for (ss = 0; ss < nS; ss++) { vy -= (t.feel && !B.touch ? AXF[t.feel].gA : 9.81) * dt; push = 0;")
    # bigger and more jumps: same road, higher crests
    r("jP = AXJ2 ? 0.6 : AXJ_P;", "jP = AXJ2 ? 0.6 : AXJ_P, jH = AXJF ? AXF[AXJF].jB : 1;")
    # (the live rule only looks at road pieces laid as "straight", and most courses have none that fit: 6 of 7 test days had no jump at all.) Here every stretch that is straight enough to take off and land on counts
    r("      for (jpass = 0; jpass < (AXJ2 ? 2 : 1); jpass++) {", """      if (AXJF) { var hx9 = function (q) { q = Math.min(N - 2, Math.max(0, q)); return DM.atan2(X[q + 1] - X[q], Z[q + 1] - Z[q]); }, q9, g9, ok9, last9 = 0, w9 = Math.round(105 / DS);
        for (q9 = Math.round(170 / DS); q9 < N - Math.round(330 / DS) && jn < 5; q9++) { if (S[q9] - last9 < 220 && jn) continue; var h9 = hx9(q9), m9 = 0; for (g9 = 0; g9 <= w9 && m9 < 0.17; g9 += 2) { var d9 = hx9(q9 + g9) - h9; if (d9 > 3.1416) d9 -= 6.2832; if (d9 < -3.1416) d9 += 6.2832; m9 = Math.max(m9, Math.abs(d9)); } if (m9 >= 0.17) continue;
          jn++; last9 = S[q9]; jlist.push([Math.round(S[q9]), 125]); for (jq = 0; jq < N; jq++) Y[jq] += pgKick(S[jq], S[q9] + 22, 1.05 * jH, 13, 9); } }
      for (jpass = AXJF ? 9 : 0; jpass < (AXJ2 ? 2 : 1); jpass++) {""")
    r("AXJ2 = !!(AXJ && h.axJ2 === 1); var tk;", "AXJ2 = !!(AXJ && h.axJ2 === 1); AXJF = AXJ && h && (h.feel === 1 || h.feel === 2) ? h.feel : 0; var fl9 = AXJF, tk;")
    r("finally { AXJ = false; AXJ2 = false; }", "finally { AXJ = false; AXJ2 = false; AXJF = 0; } if (tk && fl9) tk.feel = fl9;")
    return s
if __name__ == '__main__':
    s = apply(open(sys.argv[1], encoding='utf8').read()); open(sys.argv[2], 'w', encoding='utf8').write(s); print('ok', len(s))
