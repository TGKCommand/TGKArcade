"""GT3 balance, phase 2 (2026-12-25, staff review only). Applied on top of brake1.py. Realistic GT3 R car only; phase 1 keeps its own settings block and is unchanged.
1. Anti-roll bars that do something: front 9,140 -> 12,000 N/m, rear 2,030 -> 16,000 N/m (they were 2 to 6% of the springs). The rear axle takes a bigger share of the side-to-side load, the front tires a smaller one.
   22,000 at the rear can spin the car in a held corner on part throttle; 16,000 stays stable even with 20% added.
2. Front tire grip 1.56 -> 1.52, so the better balance does not turn into more cornering grip. Rear stays 1.62: with equal tires (rear working at 0.95 or more) the car spins, so that old rear margin has to stay.
3. Past the peak a tire lets go more: shapeC 1.30 -> 1.50 (shapeB = tan(pi / (2 shapeC)) keeps the peak at the same slip): 93% of peak grip at twice the ideal slip, 88% at three times (was 97 and 95). One smooth curve, no step.
4. Slip angle at peak grip: front 0.150 -> 0.140, rear 0.140 -> 0.100 rad; side force builds over 0.45 m of rolling, was 0.8 m. The rear answers sooner, which damps the weave after turn-in.
Steering, springs, dampers, aero, weight and the phase 1 brakes are not touched."""
def apply(s, FROM):
    def rp(x, y):
        nonlocal s
        if s.count(x) != 1: raise SystemExit('anchor %d: %s' % (s.count(x), x[:110]))
        s = s.replace(x, y)
    rp("brkUp: 0.10, brkDn: 0.07 }));", "brkUp: 0.10, brkDn: 0.07 }));\n  var GT3B2 = { from: '%s' }, DCAR_GT3B2 = Object.freeze(Object.assign({}, DCAR_GT3B1, { arbF: 12000, arbR: 16000, muF: 1.52, shapeC: 1.5, shapeB: 1.7320508075688772, saPeakF: 0.14, saPeakR: 0.10, relax: 0.45 }));       /* (GT3B2) balance: anti-roll bars, tire breakaway */" % FROM)
    rp("(t.gt3b1 === true ? DCAR_GT3B1 :", "(t.gt3b2 === true ? DCAR_GT3B2 : t.gt3b1 === true ? DCAR_GT3B1 :")
    rp("d.slice(0, 10) >= GT3B1.from) tk.gt3b1 = true;", "d.slice(0, 10) >= GT3B1.from) tk.gt3b1 = true; if (tk && tk.gt3b1 && d.slice(0, 10) >= GT3B2.from) tk.gt3b2 = true;")
    rp("DM.sin(D.shapeC * DM.atan(DSHAPE_B * rho))", "DM.sin(D.shapeC * DM.atan((D.shapeB || DSHAPE_B) * rho))")
    return s
