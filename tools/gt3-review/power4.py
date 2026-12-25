"""GT3 round 4 (2026-12-25, staff review only), after Jon drove round 3: "Still pushes. Id like more brake power and more throttle in turns. Too much traction control". On top of turn3.py, own settings block.
1. Traction control: in a turn it used to allow 80% less wheelspin than on a straight and took away 40 to 68% of the throttle. Now 40% less (tcLat 0.4), and it goes back to the old strictness only as the car really starts to slide (from 2 to 6 degrees, tcB0 / tcB1).
2. Tire grip 1.80 front / 1.92 rear (live 1.56 / 1.62): Jon asked for more brake and more drive, and both were already at the tires' limit.
3. Brake pressure +30% (brakeT 13440), so the brakes can use that grip at high speed."""
def apply(s, FROM):
    def rp(x, y):
        nonlocal s
        if s.count(x) != 1: raise SystemExit('anchor %d: %s' % (s.count(x), x[:110]))
        s = s.replace(x, y)
    A = "/* (GT3B3) turn-in: ABS leaves the fronts grip to steer with */"
    rp(A, A + "\n  var GT3B4 = { from: '%s' }, DCAR_GT3B4 = Object.freeze(Object.assign({}, DCAR_GT3B3, { muF: 1.80, muR: 1.92, brakeT: 13440, tcLat: 0.4, tcB0: 0.035, tcB1: 0.105 }));       /* (GT3B4) more brake, more throttle in turns */" % FROM)
    rp("(t.gt3b3 === true ? DCAR_GT3B3 :", "(t.gt3b4 === true ? DCAR_GT3B4 : t.gt3b3 === true ? DCAR_GT3B3 :")
    rp("d.slice(0, 10) >= GT3B3.from) tk.gt3b3 = true;", "d.slice(0, 10) >= GT3B3.from) tk.gt3b3 = true; if (tk && tk.gt3b3 && d.slice(0, 10) >= GT3B4.from) tk.gt3b4 = true;")
    rp("D.tcSlip * (1 - 0.8 * Math.min(1, Math.abs(s.dAyF) / 11))", "D.tcSlip * (1 - (D.tcLat === undefined ? 0.8 : D.tcLat + (0.8 - D.tcLat) * smoothstep(D.tcB0, D.tcB1, Math.abs(s.dBeta || 0))) * Math.min(1, Math.abs(s.dAyF) / 11))")
    return s
