"""GT3 turn-in, round 3 (2026-12-25, staff review only), after Jon drove phase 2: "Braking pushes wide still, turn in is still not a lot". On top of brake1.py and balance2.py, own settings block.
Measured: with brake and full steering, phases 1 and 2 turned LESS in the first second than the live car (100 mph, half brake: live 24, phase 1 21, phase 2 18 degrees).
1. absLat 0.8: the front ABS holds less braking slip the more the front tires are cornering (up to 80% less at their peak slip angle), so steering keeps its grip. In a straight line nothing changes.
2. Front tires back up: grip 1.57 / 1.66 (phase 1: 1.56 / 1.62), slip angle at peak 0.150 / 0.120, side force builds over 0.35 m, bars 14,000 / 13,000 N/m. The phase 2 breakaway curve stays."""
def apply(s, FROM):
    def rp(x, y):
        nonlocal s
        if s.count(x) != 1: raise SystemExit('anchor %d: %s' % (s.count(x), x[:110]))
        s = s.replace(x, y)
    A = "/* (GT3B2) balance: anti-roll bars, tire breakaway */"
    rp(A, A + "\n  var GT3B3 = { from: '%s' }, DCAR_GT3B3 = Object.freeze(Object.assign({}, DCAR_GT3B2, { absLat: 0.8, muF: 1.57, muR: 1.66, saPeakF: 0.15, saPeakR: 0.12, relax: 0.35, arbF: 14000, arbR: 13000 }));       /* (GT3B3) turn-in: ABS leaves the fronts grip to steer with */" % FROM)
    rp("(t.gt3b2 === true ? DCAR_GT3B2 :", "(t.gt3b3 === true ? DCAR_GT3B3 : t.gt3b2 === true ? DCAR_GT3B2 :")
    rp("d.slice(0, 10) >= GT3B2.from) tk.gt3b2 = true;", "d.slice(0, 10) >= GT3B2.from) tk.gt3b2 = true; if (tk && tk.gt3b2 && d.slice(0, 10) >= GT3B3.from) tk.gt3b3 = true;")
    rp("if (Tb > 0) { var abs = clamp(1 - (-s.dSr[i] - (rear && D.absSlipR !== undefined ? D.absSlipR : D.absSlip)) / 0.06,",
       "if (Tb > 0) { var aS1 = rear && D.absSlipR !== undefined ? D.absSlipR : D.absSlip; if (D.absLat && !rear) { var sy1 = s.dSaF[i] / D.saPeakF; aS1 *= 1 - D.absLat * Math.min(1, sy1 * sy1); } var abs = clamp(1 - (-s.dSr[i] - aS1) / 0.06,")
    return s
