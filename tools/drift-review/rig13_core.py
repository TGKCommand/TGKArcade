"""Sim rig direct input, Stage A physics (Drift; Jon 2026-12-24: 1:1 steering, clutch pedal, automatic or manual gears, same leaderboard).
Input bits above the existing 20 (old runs carry zeros there, so every earlier run replays exactly as before; they are read only on tracks with rig13):
  20-23 clutch pedal 0..15 (15 = fully in)   24-26 gear: 0 automatic, 1-6 that gear, 7 neutral   27 direct steering   28-30 fine steering (8 sub-steps of the 31)
Direct steering: the wheel position drives the front wheels straight through the steering ratio (full rotation = full lock), no speed-based lock limit,
no rack smoothing, no castor assist (the wheel's force feedback does that). Clutch pedal at or past half: clutch out of the drive, the engine revs freely with the
throttle; letting it up slips the extra engine spin into the rear axle (clutch kick), capped by how far the pedal is up. Neutral = clutch out.
Manual: the car holds the gear the driver picks; a change still costs the shift time. FROM = first race day with rig13."""
import re
def _region(s, key):
    k = s.find(key)
    if k < 0: return None
    a = max(s.rfind('var TGKCore = (function', 0, k), s.rfind('/* TGK DAILY RACE - simulation core', 0, k))
    b = s.find('\n})();', k)
    return a, b
def apply_core(s, FROM, key="DGEAR10 = { from:"):
    R = _region(s, key)
    if not R: return s
    a, b = R; c = s[a:b]
    def rp(x, y):
        nonlocal c
        if c.count(x) != 1: raise SystemExit('rig anchor %d: %s' % (c.count(x), x[:100]))
        c = c.replace(x, y)
    rp("thr = tq > 0; brk = bq > 0; thrF = tq / 15; brkF = bq / 15;       // each pedal: 16 steps, never more than a key held down\n    }",
       "thr = tq > 0; brk = bq > 0; thrF = tq / 15; brkF = bq / 15;       // each pedal: 16 steps, never more than a key held down\n    }\n"
       "    var rigOn = t.rig13 === true, gsel = rigOn ? (bits >>> 24) & 7 : 0; this.dRigOn = rigOn; this.dDirect = rigOn && (bits & 64) !== 0 && (bits & 134217728) !== 0; this.dClQ = rigOn ? (bits >>> 20) & 15 : 0; this.dGearSel = gsel; this.dNeut = gsel === 7;       /* (RIG13) sim rig: clutch pedal, chosen gear, direct steering */\n"
       "    if (this.dDirect) { var aq2 = (bits >> 7) & 31; if (aq2 > 30) aq2 = 30; tgt = clamp((aq2 + ((bits >>> 28) & 7) / 8 - 15) / 15, -1, 1); }")
    rp("this.steer += clamp(d, -step, step);", "this.steer += clamp(d, -step, step); if (this.dDirect) this.steer = tgt;       /* (RIG13) a real wheel is already where the driver holds it */")
    rp("clutch = hb > 0.1;", "ckIn = s.dRigOn === true && ((s.dClQ || 0) >= 8 || s.dNeut === true), clutch = hb > 0.1 || ckIn;")
    m = re.search(r"var lim = D\.steerLow / \(1 \+ DM\.pow\(au0 / D\.steerSpeed, 1\.5\)\) \+ D\.steerHigh;", c)
    if not m: raise SystemExit('rig anchor lim')
    rp(m.group(0), m.group(0) + " if (s.dDirect === true) lim = D.steerLock;       /* (RIG13) direct steering: no speed-based lock limit */")
    rp("var alignT = free && sp0 > 4 ?", "var alignT = free && s.dDirect !== true && sp0 > 4 ?")
    rp("s.dDel = (s.dDel || 0) + clamp(deltaT - (s.dDel || 0), -D.steerRate * dt, D.steerRate * dt);",
       "var stR13 = s.dDirect === true ? 30 : D.steerRate; s.dDel = (s.dDel || 0) + clamp(deltaT - (s.dDel || 0), -stR13 * dt, stR13 * dt);")
    rp("var Ir = clutch ? D.wheelI : D.wheelI + D.engineI * G * G / 2,", "var Ir = (clutch || s.dEr > 0) ? D.wheelI : D.wheelI + D.engineI * G * G / 2,")
    rp("      if (s.dShift > 0) s.dShift -= dt;\n", "      if (s.dRigOn === true && s.dGearSel > 0 && s.dGearSel < 7) { var gM = Math.min(s.dGearSel, D.gears.length); if (gM !== s.dGear) { s.dGear = gM; s.dShift = D.shiftTime; s.dLimT = 0; s.dUpT = 0; } }       /* (RIG13) manual: the driver's gear */\n      if (s.dShift > 0) s.dShift -= dt;\n      else if (s.dRigOn === true && s.dGearSel > 0) { }       /* (RIG13) manual or neutral: the automatic gearbox stays out of it */\n")
    rp("var rpm = Math.max(D.rpmIdle, Math.abs((w[2] + w[3]) / 2 * G) * 9.549297), Te = 0;",
       "var rpm = Math.max(D.rpmIdle, Math.abs((w[2] + w[3]) / 2 * G) * 9.549297), Te = 0, Tck = 0;\n"
       "      if (s.dRigOn === true) {       /* (RIG13) clutch out: the engine revs freely. Pedal coming up with the engine above the wheels: the clutch slips that spin into the rear axle (clutch kick), then locks */\n"
       "        if (ckIn) { if (!(s.dEr > 0)) s.dEr = rpm; var tgtE = thr > 0.02 ? D.rpmIdle + (D.rpmLimit - D.rpmIdle) * thr : D.rpmIdle; s.dEr += clamp(tgtE - s.dEr, -4000 * h, 12000 * h); }\n"
       "        else if (s.dEr > 0) { if (s.dEr > rpm + 30) { Tck = Math.min(450 * clamp(1 - (s.dClQ || 0) / 8, 0, 1), 0.6 * (s.dEr - rpm)); s.dEr -= Tck / D.engineI * 9.549297 * h; if (s.dEr <= rpm) s.dEr = 0; } else s.dEr = 0; } }")
    rp("var Tax = Te * G * D.eff, Tl;", "var Tax = (Te + Tck) * G * D.eff, Tl;")
    rp("if (t5.drift === true && raceDate.slice(0, 10) >= DGEAR10.from) t5.dgear10 = true;", "if (t5.drift === true && raceDate.slice(0, 10) >= DGEAR10.from) t5.dgear10 = true; if (t5.drift === true && raceDate.slice(0, 10) >= RIG13.from) t5.rig13 = true;")
    rp("DGEAR10 = { from: '2026-12-24' };", "DGEAR10 = { from: '2026-12-24' }, RIG13 = { from: '%s' };       /* (RIG13) sim rig direct input */" % FROM)
    return s[:a] + c + s[b:]
