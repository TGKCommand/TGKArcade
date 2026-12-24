"""Drift realism Stage 2 (2026-12-24, staff review only): the gearbox stops hunting and the throttle steers the slide.
Found on the live car (d6.9): in a held slide the gear hold changed up off the limiter, the power cut of the shift let the rear wheels slow for a moment, and
the old downshift rule took the gear straight back (up and down again 0.1 s later, 7-10 times in 9 s). With the engine bouncing off the limiter in 3rd,
more throttle added nothing, so the angle could only come from the steering.
- Off the limiter the gearbox now changes up when the SPINNING rear wheels would keep the engine above 5,500 rpm in the next gear (it used road speed > 3,800).
- For 0.5 s after that change up it only changes back down if the engine is truly bogging (rear wheels under 3,200 rpm).
Measured (flat pad, pro driver with a throttle-for-angle loop, same gains): 35 deg hold 86-90% in band (same as live), 45 deg 91% (live 83-85%),
gear changes in the 45 deg hold 2 (live 7-9). Wheel held still, angle 1 s after a throttle step: 19 deg at 0% up to 42 deg at full (live 3-22 deg).
FROM is the day it is switched on; the live game keeps it held."""
def apply(s, FROM):
    A = "roadRpm * D.gears[s.dGear] / D.gears[s.dGear - 1] > 3800)) && s.dGear < D.gears.length) { s.dGear++; s.dShift = D.shiftTime; s.dLimT = 0; } else if (s.dGear > 1 && !clutch && wR5 < 4600 && "
    if A not in s: return s
    def rp(x, y):
        nonlocal s
        if s.count(x) != 1: raise SystemExit('anchor %d: %s' % (s.count(x), x[:90]))
        s = s.replace(x, y)
    rp(A, "(s.track.dgear10 === true ? wR5 * D.gears[s.dGear] / D.gears[s.dGear - 1] > 5500 : roadRpm * D.gears[s.dGear] / D.gears[s.dGear - 1] > 3800))) && s.dGear < D.gears.length) { s.dGear++; s.dShift = D.shiftTime; s.dLimT = 0; if (s.track.dgear10 === true) s.dUpT = 0.5; } else if (s.dGear > 1 && !clutch && (s.dUpT > 0 ? (s.dUpT -= dt, wR5 < 3200) : wR5 < 4600) && ")
    rp("if (t5.drift === true && raceDate.slice(0, 10) >= DGEAR8.from) t5.dgear8 = true;", "if (t5.drift === true && raceDate.slice(0, 10) >= DGEAR8.from) t5.dgear8 = true; if (t5.drift === true && raceDate.slice(0, 10) >= DGEAR10.from) t5.dgear10 = true;")
    rp("  var DGEAR8 = { from: '2026-12-24' };", "  var DGEAR8 = { from: '2026-12-24' }, DGEAR10 = { from: '%s' };       /* (DGEAR 10) realism stage 2: change up on spinning-wheel rpm, no hunting back down */" % FROM)
    return s
