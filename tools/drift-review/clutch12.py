"""Drift clutch kick (Jon, 05:31 2026-12-24: "Yes to clutch kick"). A clutch input of its own (input bit 20 = 1048576), Drift only.
- Held: the clutch is in. The engine is free of the wheels and revs up toward the limiter with the throttle (12,000 rpm/s up, 4,000 rpm/s down).
- Released: the clutch slips the engine's extra spin into the rear axle (at most 450 Nm at the engine) until engine and wheels match, then locks as before.
  So dipping the clutch on the throttle mid-slide and dropping it spins the rear tires up and kicks the angle out, as in a real drift car.
- The handbrake still drops the clutch as before but does not flare the engine (handbrake entries are unchanged).
- Controls: Shift (either), the CLUTCH touch button above HANDBRAKE (Drift only), X / Square on a standard controller. The clutch bit is never sent outside Drift.
FROM is the day the physics is switched on (the flag dclutch on Drift tracks)."""
CL = 1048576
def apply_core(s, FROM):
    A = "var dnf = 0.5 * 1.2 * D.downCl * sp0 * sp0, dnf0 = dnf, aeroX = 0, clutch = hb > 0.1;"
    if A not in s: return s
    def rp(x, y):
        nonlocal s
        if s.count(x) != 1: raise SystemExit('anchor %d: %s' % (s.count(x), x[:90]))
        s = s.replace(x, y)
    rp("var thr = (bits & B_THR) !== 0, brk = (bits & B_BRK) !== 0, hb = (bits & B_HB) !== 0;",
       "var thr = (bits & B_THR) !== 0, brk = (bits & B_BRK) !== 0, hb = (bits & B_HB) !== 0; this.dClIn = (bits & 1048576) !== 0;       /* (DCLUTCH) bit 20: the clutch pedal (Drift only; it does nothing where the track has no dclutch flag) */")
    rp(A, "var dnf = 0.5 * 1.2 * D.downCl * sp0 * sp0, dnf0 = dnf, aeroX = 0, ckIn = s.track.dclutch === true && s.dClIn === true, clutch = hb > 0.1 || ckIn;")
    rp("var Ir = clutch ? D.wheelI : D.wheelI + D.engineI * G * G / 2,", "var Ir = (clutch || s.dEr > 0) ? D.wheelI : D.wheelI + D.engineI * G * G / 2,")
    rp("var rpm = Math.max(D.rpmIdle, Math.abs((w[2] + w[3]) / 2 * G) * 9.549297), Te = 0;",
       "var rpm = Math.max(D.rpmIdle, Math.abs((w[2] + w[3]) / 2 * G) * 9.549297), Te = 0, Tck = 0;\n"
       "      if (s.track.dclutch === true) {       /* (DCLUTCH) clutch in: the engine revs freely with the throttle. Clutch out with the engine above the wheels: the clutch slips that spin into the rear axle (a clutch kick), then locks */\n"
       "        if (ckIn) { if (!(s.dEr > 0)) s.dEr = rpm; var tgtE = thr > 0.02 ? D.rpmIdle + (D.rpmLimit - D.rpmIdle) * thr : D.rpmIdle; s.dEr += clamp(tgtE - s.dEr, -4000 * h, 12000 * h); }\n"
       "        else if (s.dEr > 0) { if (s.dEr > rpm + 30) { Tck = Math.min(450, 0.6 * (s.dEr - rpm)); s.dEr -= Tck / D.engineI * 9.549297 * h; if (s.dEr <= rpm) s.dEr = 0; } else s.dEr = 0; } }")
    rp("var Tax = Te * G * D.eff, Tl;", "var Tax = (Te + Tck) * G * D.eff, Tl;")
    rp("if (t5.drift === true && raceDate.slice(0, 10) >= DGEAR10.from) t5.dgear10 = true;", "if (t5.drift === true && raceDate.slice(0, 10) >= DGEAR10.from) t5.dgear10 = true; if (t5.drift === true && raceDate.slice(0, 10) >= DCLUTCH.from) t5.dclutch = true;")
    rp("DGEAR10 = { from: '2026-12-24' };", "DGEAR10 = { from: '2026-12-24' }, DCLUTCH = { from: '%s' };       /* (DCLUTCH) the clutch pedal and clutch kick in Drift */" % FROM)
    return s
def apply_client(s):
    def rp(x, y):
        nonlocal s
        if s.count(x) != 1: raise SystemExit('client anchor %d: %s' % (s.count(x), x[:90]))
        s = s.replace(x, y)
    rp("Space: B.HB, KeyR: B.RECOVER };", "Space: B.HB, KeyR: B.RECOVER, ShiftLeft: 1048576, ShiftRight: 1048576 };       // (DCLUTCH) Shift is the clutch in Drift")
    rp("  function curBits() {\n    if (rv) return rvBits();",
       "  var clOn = null; function curBits() { var on = !!(driftMode && track && track.dclutch === true); if (on !== clOn) { clOn = on; document.body.classList.toggle('dclutch', on); } var cb = curBits0(); return on ? cb : (cb & ~1048576); }       /* (DCLUTCH) the clutch bit only ever goes out in Drift, and the CLUTCH button only shows there */\n  function curBits0() {\n    if (rv) return rvBits();")
    rp("var pb = padBits(); if (pb !== null) return (b & (B.HB | B.RECOVER)) | pb; }", "var pb = padBits(); if (pb !== null) return (b & (B.HB | B.RECOVER | 1048576)) | pb; }")
    rp("return PAD.bits | (PAD.hb ? B.HB : 0);", "return PAD.bits | (PAD.hb ? B.HB : 0) | (PAD.cl ? 1048576 : 0);")
    rp("hb = pr(0) || pr(5); rec = pr(3);", "hb = pr(0) || pr(5); PAD.cl = pr(2); rec = pr(3);")
    rp('<div class="tp" id="tHb" data-bit="16" role="button" aria-label="Handbrake">HANDBRAKE</div>',
       '<div class="tp" id="tHb" data-bit="16" role="button" aria-label="Handbrake">HANDBRAKE</div>\n    <div class="tp" id="tCl" data-bit="1048576" role="button" aria-label="Clutch">CLUTCH</div>')
    css = ("#tCl{display:none;right:max(14px,env(safe-area-inset-right,0px));bottom:calc(env(safe-area-inset-bottom,0px) + 34vh + 34px + min(15vh,64px) + 10px);width:min(22vw,124px);height:min(12vh,52px);font-size:14px;letter-spacing:0;border-color:rgba(255,190,90,.6)}"
           "body.dclutch #tCl{display:flex}body.notouchui #tCl{display:none}"
           "body.touch.portrait #tCl{right:max(10px,env(safe-area-inset-right,0px));bottom:calc(env(safe-area-inset-bottom,0px) + 16px + var(--ph) + 10px + 48px + 8px);width:clamp(70px,22vw,98px);height:42px;font-size:11px}"
           "body.touch.landscape #tCl{width:calc(var(--pw) * 1.1)}\n")
    rp("#tHb,#tRec{letter-spacing:0}", css + "#tHb,#tRec{letter-spacing:0}")
    return s
