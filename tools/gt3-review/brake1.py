"""GT3 brakes, phase 1 (2026-12-25, staff review only). Realistic GT3 R car only: Drift and every earlier Realistic day never read the new settings.
1. ABS reads each wheel's slip at every internal step (4 per tick). It used to read it once per tick, so it acted on old slip and the fronts swung out to 31%.
2. brkF 0.70: front share of the foot brake (was brakeBias 0.62). ebd 1.10: the rear share never exceeds 1.10 x the share of the load the rear tires carry at that moment,
   so when the nose loads up the rears get less, not a fixed split. (1.10 because a lightly loaded tire grips a little more per kg; 0.95 left the rears idle and stopped longer, 1.3 let them lead.) brakeBias itself stays 0.62 because the suspension's anti-dive reads it, and the suspension is not part of this phase.
3. Pedal: a key or touch button builds pressure over 0.10 s and lets go over 0.07 s, on a smooth curve. A pad or wheel pedal is passed through as it is, and above 5 m/s its throttle
   and brake can overlap. On keys and touch the brake still wins over the throttle, and the throttle is back the moment the brake is let go.
Tires, anti-roll bars, steering, aero and suspension are not touched. FROM is the day it is switched on; nothing live uses it."""
def apply(s, FROM):
    def rp(x, y, n=1):
        nonlocal s
        if s.count(x) != n: raise SystemExit('anchor %d: %s' % (s.count(x), x[:110]))
        s = s.replace(x, y)
    A = "susp: { rcF: 0.055, rcR: 0.090, ad: 0.25, as: 0.20, bump: 0.75, reb: 1.25 } }));\n  /* (v48) DRIFT car only"
    rp(A, A.replace("\n", "\n  var GT3B1 = { from: '%s' }, DCAR_GT3B1 = Object.freeze(Object.assign({}, DCAR_GT3R5, { brkF: 0.70, ebd: 1.10, absNow: 1, brkUp: 0.10, brkDn: 0.07 }));       /* (GT3B1) brakes: ABS on current slip, front bias, pedal build-up */\n" % FROM, 1))
    rp("(t.gt3r5 === true ? DCAR_GT3R5 :", "(t.gt3b1 === true ? DCAR_GT3B1 : t.gt3r5 === true ? DCAR_GT3R5 :")
    rp("d.slice(0, 10) >= GT3R5.from) tk.gt3r5 = true;", "d.slice(0, 10) >= GT3R5.from) tk.gt3r5 = true; if (tk && tk.gt3r5 && d.slice(0, 10) >= GT3B1.from) tk.gt3b1 = true;")
    rp("FX += fx; FY += fy; MZ += X[i] * fy - Y[i] * fx; Fxw[i] = fxw;", "if (D.absNow) s.dSr[i] = sr; FX += fx; FY += fy; MZ += X[i] * fy - Y[i] * fx; Fxw[i] = fxw;")
    rp("TbF = Tb * D.brakeBias / 2, TbR = Tb * (1 - D.brakeBias) / 2 + hb * D.hbT;",
       "bF1 = D.brkF === undefined ? D.brakeBias : D.brkF, bR1 = 1 - bF1, FzA = Fz[0] + Fz[1] + Fz[2] + Fz[3]; if (D.ebd && FzA > 1) bR1 = Math.min(bR1, D.ebd * (Fz[2] + Fz[3]) / FzA); var TbF = Tb * bF1 / 2, TbR = Tb * bR1 / 2 + hb * D.hbT;")
    rp("tbi = rear ? Tb * (1 - D.brakeBias) / 2 * abs + hb * D.hbT : TbF * abs;", "tbi = rear ? Tb * bR1 / 2 * abs + hb * D.hbT : TbF * abs;")
    rp("    var u = this.u, v = this.v, r = this.r;\n    var au = Math.abs(u);\n    var lock = 0, drift = 0;",
       "    var b1 = t.gt3b1 === true, bPd = brk ? brkF : 0, bOv = b1 && brk && thr && (bits & 64) !== 0 && this.u > 5;       /* (GT3B1) pedals */\n"
       "    if (b1) { var bk1 = this.brkK || 0; if (bits & 64) bk1 = bPd; else { bk1 = clamp(bk1 + (brk ? dt / DCAR_GT3B1.brkUp : -dt / DCAR_GT3B1.brkDn), 0, 1); bPd = bk1 * bk1 * (3 - 2 * bk1); } this.brkK = bk1; }\n"
       "    var u = this.u, v = this.v, r = this.r;\n    var au = Math.abs(u);\n    var lock = 0, drift = 0;")
    rp("this.dBoth = t.wat2 === true && !!thr && !!brk;", "this.dBoth = t.wat2 === true && !!thr && !!brk || (b1 && !brk && bPd > 0);")
    rp("thr && !brk ? thrF * (t.wat2 === true ? 1 - 0.6 * smoothstep(0.45, 0.9, this.wd || 0) : 1) : 0, brk ? brkF : 0, lock,", "thr && (!brk || bOv) ? thrF * (t.wat2 === true ? 1 - 0.6 * smoothstep(0.45, 0.9, this.wd || 0) : 1) : 0, bPd, lock,")
    rp("this.driftScore = 0; this.dw = null; this.sPl = null;", "this.driftScore = 0; this.dw = null; this.sPl = null; if (this.track && this.track.gt3b1 === true) this.brkK = 0;")
    return s
