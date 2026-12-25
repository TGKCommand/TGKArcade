"""GT3 round 5 (2026-12-25, staff review only): COUNTERSTEER UNWINDING, on top of power4.py. One change, nothing else.
driftDyn lets opposite lock reach 1.05 x the slide angle + 0.12 rad (7 degrees past the way the car is going) and holds it there while the car swings back, which throws it into the opposite slide.
Now, while the driver steers against a slide, the front wheels aim at  beta + csK * (front axle travel angle - beta): the way the car is going, eased off as it rotates back. Scaled by how far the driver steers.
Blended in from csB0 to csB1 rad of slide and from csV0 to csV1 m/s, so slow corners (where the car points into the turn on its own) are untouched. The steering rate and lock are as before. A direct-drive wheel is left out."""
def apply(s, FROM):
    def rp(x, y):
        nonlocal s
        if s.count(x) != 1: raise SystemExit('anchor %d: %s' % (s.count(x), x[:110]))
        s = s.replace(x, y)
    A = "/* (GT3B4) more brake, more throttle in turns */"
    rp(A, A + "\n  var GT3B5 = { from: '%s' }, DCAR_GT3B5 = Object.freeze(Object.assign({}, DCAR_GT3B4, { csK: 0.3, csB0: 0.05, csB1: 0.12, csV0: 20, csV1: 32 }));       /* (GT3B5) countersteer unwinds as the car swings back */" % FROM)
    rp("(t.gt3b4 === true ? DCAR_GT3B4 :", "(t.gt3b5 === true ? DCAR_GT3B5 : t.gt3b4 === true ? DCAR_GT3B4 :")
    rp("d.slice(0, 10) >= GT3B4.from) tk.gt3b4 = true;", "d.slice(0, 10) >= GT3B4.from) tk.gt3b4 = true; if (tk && tk.gt3b4 && d.slice(0, 10) >= GT3B5.from) tk.gt3b5 = true;")
    rp("var stR13 = s.dDirect === true ? 30 : D.steerRate;",
       "if (D.csK && s.dDirect !== true && steer * v > 0 && au0 > D.csV0) { var cs5 = clamp(beta0 + D.csK * (DM.atan2(v + r * D.a1, au0) - beta0), -D.steerLock, D.steerLock) * Math.abs(steer); deltaT += (cs5 - deltaT) * smoothstep(D.csB0, D.csB1, Math.abs(beta0)) * smoothstep(D.csV0, D.csV1, au0); } var stR13 = s.dDirect === true ? 30 : D.steerRate;")
    return s
