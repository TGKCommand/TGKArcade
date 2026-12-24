"""Drift realism Stage 1 (2026-12-24, staff review only): the Drift car gets the GT3 R suspension geometry and a drift tire temperature and camber model.
Both features already exist in the shared vehicle code (GT3R4 tires, GT3R5 suspension); this only switches them on for the Drift car with drift-tire numbers.
- Suspension (GT3 R values): roll centers front 0.055 m / rear 0.090 m, anti-dive 0.25, anti-squat 0.20, damper bump 0.75 x / rebound 1.25 x.
- Tires: start at 80 C, best grip at 110 C with a wide window (50 C), at most 10% grip lost when far too hot or cold; heat from sliding, cooling by air.
  Camber front -3.5, rear -1.5 degrees (drift setup: big front camber for steering grip, little at the rear for drive).
Measured on the flat pad (scripted pro driver, same gains, 2026-12-24 car = d6.8): holds as steady or steadier (20 deg: 23% -> 56% in band), speed the same,
rear tires 96-113 C, fronts about 80 C after 9 s. FROM is the day it is switched on; the live game keeps it held."""
SUSP = "{ rcF: 0.055, rcR: 0.090, ad: 0.25, as: 0.20, bump: 0.75, reb: 1.25 }"
TYRE = "{ t0: 80, tA: 25, tOpt: 110, tW: 50, kT: 0.06, lo: 0.9, C: 10000, kh: 0.28, kc: 12, vC: 40, camF: -3.5, camR: -1.5, gOpt: -3.0, gainF: 0.75, gainR: 0.65, kG: 0.004 }"
def apply(s, FROM):
    A = "var DCAR_DRIFT6 = Object.freeze(Object.assign({}, DCAR_DRIFT5, { relax: 0.5, steerRate: 6, muR: 1.68, shiftHyst: 1.15 }));"
    if A not in s: return s
    def rp(x, y):
        nonlocal s
        if s.count(x) != 1: raise SystemExit('anchor %d: %s' % (s.count(x), x[:90]))
        s = s.replace(x, y)
    rp("  var DRIFT6 = { from: '2026-12-15' };", "  var DRIFT6 = { from: '2026-12-15' }, DRIFT9 = { from: '%s' };       /* (DRIFT9) realism stage 1: suspension geometry and drift tires */" % FROM)
    rp(A, A + "\n  var DCAR_DRIFT9 = Object.freeze(Object.assign({}, DCAR_DRIFT6, { susp: " + SUSP + ", tyre: " + TYRE + " }));")
    rp("(t.drift6 === true ? DCAR_DRIFT6 :", "(t.drift9 === true ? DCAR_DRIFT9 : t.drift6 === true ? DCAR_DRIFT6 :")
    rp("d.slice(0, 10) >= DRIFT6.from) tk.drift6 = true;", "d.slice(0, 10) >= DRIFT6.from) tk.drift6 = true; if (tk && tk.drift === true && typeof d === 'string' && d.slice(0, 10) >= DRIFT9.from) tk.drift9 = true;")
    return s
