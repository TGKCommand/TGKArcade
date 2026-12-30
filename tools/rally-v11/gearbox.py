#!/usr/bin/env python3
"""RALLY V1.1, STAGE 2.5: SEQUENTIAL GEARBOX (Jon's brief, 2026-12-29 21:03). On top of the approved car: Stage 1 tires, Stage 2 drivetrain, clutch handbrake. stage1.py and stage2.py are not edited. Staff page only:
  staff-rally-v11-gearbox.html     Car: GEARBOX / STAGE 2 / R4
window.__v11.box = true turns on the gearbox; everything else about the car is the same.
  1. A change of gear is a thing that happens, not a pause: the old gear comes out, the engine turns free, the drum brings the next gear, its dogs go in, and what is left of the difference in revs is taken up through the clutch plates. Only neighboring gears; one at a time.
  2. Up: the spark is cut until the revs have come down. Down: the engine gives itself gas until it has reached the revs of the lower gear.
  3. When to go down: by the revs the lower gear would have when it goes in, against a ceiling that rises with the brake. No fixed low threshold.
  4. No gear goes in that would turn the engine past its limiter."""
import pathlib, re, sys
H = pathlib.Path(__file__).resolve().parent; R = H.parents[1]; sys.path.insert(0, str(H)); sys.dont_write_bytecode = True
import stage1 as S1, stage2 as S2
one = S1.one
BOX = """  /* (V1.1 GEARBOX) a six-speed dog box with a drum, worked by a paddle or by a driver who thinks ahead. Times in s, revs in rpm. out: dogs out and drum turned, up and down; most: a blip gives up after this; dwell: the drum's ratchet back before the next pull; sync: most the plates pass while they even out the revs (Nm at the crank: more is a harder kick that spins the wheels on loose ground); stop: no lower gear goes in above these revs. lever: revs the driver keeps with his right foot while the handbrake is up and the clutch is down, so the wheels take hold the moment it comes up; join: s until the rear axle pulls as hard as the front */
  var V11G = false, BX = { up: 0.033, dn: 0.042, most: 0.10, dwell: 0.033, near: 300, sync: 300, stop: 8700, lever: 6500, join: 0.10 };
  function boxAuto(s, D, g, eng, now, low, thr, brk, hb) {       /* the gear a driver in a hurry wants. now: revs the wheels ask for in this gear, low: in the next lower one at the moment it will go in */
    var top = D.gears.length, b = Math.max(brk, hb > 0.1 ? 0.8 : 0), c;
    if (g < top && b < 0.05 && thr > 0.1 && eng > D.shiftUp && now * D.gears[g] / D.gears[g - 1] > D.shiftDown * (s.gSpin > 0 ? 1 : 0.8)) return g + 1;
    if (g < top && now > 8950) return g + 1;
    if (g < 2) return g;
    /* the ceiling: braking hard he takes the lower gear as soon as the engine can stand it, rolling he waits, on the gas he wants the pull. First is for hairpins only: on the brake down to about 35 mph, on the lever alone about 22, or it just spins the wheels on the way out */
    if (b > 0.05) c = g === 2 ? (brk > 0.05 ? 5200 + 1100 * brk : 3900) : 6600 + 1700 * b; else if (thr > 0.3) c = s.gLev > 0 ? 0 : g === 2 ? 3300 : 7000; else c = g === 2 ? 3600 : 5600;
    return low < c ? g - 1 : g; }
  function gearbox(s, D, u, thr, brk, hb, dt, open) {       /* open: the clutch is held down */
    var w = s.dw, K = D.final * 9.549297, g = s.dGear, road = Math.abs(u) / D.wheelR, av = hb > 0.1 ? 0 : Math.abs(w[0] + w[1] + w[2] + w[3]) / 4, wh = Math.max(road, av), z;
    s.gSpin = av > road * 1.15 ? 1 : 0; s.gHold = Math.max(0, (s.gHold || 0) - dt); s.gLev = hb > 0.1 ? 0.6 : Math.max(0, (s.gLev || 0) - dt);       /* just off the lever and on the gas: pull in the gear you have, no change of gear now */ if (!(s.dEr > 0)) s.gSy = false;
    if (s.gPh > 0) {
      s.gT += dt; s.gTgt = Math.max(av, road * 0.8) * D.gears[s.gTo - 1] * K;       /* what the wheels are doing now, not the road: braked wheels turn a little slower */
      if (s.gPh === 1 ? s.gT >= BX.up - 1e-6 : s.gT >= BX.dn - 1e-6 && (s.dEr >= s.gTgt - BX.near || s.gT >= BX.most)) {
        if (s.gPh === 2 && wh * D.gears[s.gTo - 1] * K > BX.stop + 200) s.gTo = g;       /* the car has sped up meanwhile: the dogs stay out of the lower gear and go back */
        s.dGear = s.gTo; s.gPh = 0; s.gHold = BX.dwell; s.gSy = !open; s.dClP = open ? 0 : 1; z = s.gEv[s.gEv.length - 1]; z.done = s.gT; z.rpm = s.dEr || s.dRpm; z.tgt = s.gTgt; z.to = s.dGear; s.gN = (s.gN || 0) + 1; }
    } else if (s.gHold <= 0 && !s.gSy && !s.dNeut) {
      var man = s.dRigOn === true && s.dGearSel > 0 && s.dGearSel < 7, now = wh * D.gears[g - 1] * K, low = g > 1 ? Math.max(0, wh + Math.min(0, s.dAxF || 0) * 0.07 / D.wheelR) * D.gears[g - 2] * K : 0, eng = open || s.dEr > 0 ? now : Math.max(now, s.dRpm || 0);
      var want = s.gWant = man ? Math.min(s.dGearSel, D.gears.length) : boxAuto(s, D, g, eng, now, low, thr, brk, hb), to = want > g ? g + 1 : want < g && low < BX.stop ? g - 1 : g;
      if (to !== g) { s.gPh = to > g ? 1 : 2; s.gFrom = g; s.gTo = to; s.gT = 0; s.gTgt = wh * D.gears[to - 1] * K; if (!s.gEv) s.gEv = []; if (s.gEv.length > 15) s.gEv.shift(); s.gEv.push({ n: s.gSt = (s.gSt || 0) + 1, up: to > g, from: g, to: to, r0: s.dRpm || 0, r1: s.gTgt, gas: thr, tick: s.tick || 0, done: 0 }); }
    }
    return D.gears[s.dGear - 1] * D.final; }
"""
def engine(s):
    s = S2.engine(s)
    s = one(s, "  function driveline(s, D, Tax,", "  @@BOX@@  function driveline(s, D, Tax,").replace("  @@BOX@@", BOX)
    s = one(s, "V11D = V11T && window.__v11.drive === true;", "V11D = V11T && window.__v11.drive === true; V11G = V11D && window.__v11.box === true; if (!V11G) { s.gPh = 0; s.gSy = false; }")
    s = one(s, "    if (!s.dRev) {\n      if (s.dRigOn === true && s.dGearSel > 0 && s.dGearSel < 7) { var gM = Math.min(s.dGearSel, D.gears.length); if (gM !== s.dGear) { s.dGear = gM; s.dShift = D.shiftTime; } }\n", "    if (V11G) { s.dShift = 0; if (s.dRev) { s.gPh = 0; s.dGear = 1; } else { G = gearbox(s, D, u, thr, brk, hb, dt, clutch); if (s.gPh > 0) clutch = true; } }\n    else if (!s.dRev) {\n      if (s.dRigOn === true && s.dGearSel > 0 && s.dGearSel < 7) { var gM = Math.min(s.dGearSel, D.gears.length); if (gM !== s.dGear) { s.dGear = gM; s.dShift = D.shiftTime; } }\n")
    # off the handbrake and on the gas (Jon, 21:42: "it should immediately pulling forward"). The revs are kept up while the lever is up; the clutch comes up with the gas, or once the revs have come down to the wheels', so that letting go without gas gives no push
    s = one(s, "hook = V11L && D.hook ? { t: 0.4, max: 2600 } : D.hook", "hook = V11L && D.hook ? V11G ? { t: BX.join, max: 3000 } : { t: 0.4, max: 2600 } : D.hook")
    s = one(s, "clutch = (hb > 0.1 && CL.lever === true && !cut) || ckIn;", "clutch = (hb > 0.1 && CL.lever === true && !cut) || ckIn; if (V11G) { if (hb > 0.1) s.gReady = 0.35; else if (s.gReady > 0) { s.gReady -= dt; if (thr > 0.1 || !(s.dEr > 0) || s.dEr < Math.abs(u) / D.wheelR * D.gears[s.dGear - 1] * D.final * 9.549297 + 300) s.gReady = 0; else clutch = true; } }")
    # between gears the engine is on its own: spark cut on the way up, its own gas on the way down
    s = one(s, "      else if (s.dShift > 0 && !(s.dEr > 0)) Te = 0;\n      else if (thr > 0.02) { Te = dTorque(eR, D) * (D.pwr || 1) * thr * clamp((D.rpmLimit + 250 - eR) / 250, 0, 1);", "      else if (s.dShift > 0 && !(s.dEr > 0)) Te = 0;\n      else if (V11G && (s.gPh === 1 || (s.gSy && !clutch && eR > rpm + 60))) { Te = -D.engineBrake * eR / D.rpmLimit; s.gBl = 0; }\n      else if (V11G && s.gPh === 2) { s.gBl = clamp((s.gTgt + 60 - eR) / 250, 0, 1); Te = s.gBl * dTorque(eR, D) * (D.pwr || 1) * (0.45 + 0.55 * s.dBst) - (1 - s.gBl) * D.engineBrake * eR / D.rpmLimit; }\n      else if (V11G && hb > 0.1 && clutch && Math.abs(u) > 4) Te = clamp((BX.lever - eR) / 300, -0.3, 1) * dTorque(eR, D) * (D.pwr || 1) * (0.45 + 0.55 * s.dBst);\n      else if (thr > 0.02) { Te = dTorque(eR, D) * (D.pwr || 1) * thr * clamp((D.rpmLimit + 250 - eR) / 250, 0, 1);")
    s = one(s, "Tck = (gap > 0 ? 1 : -1) * CL.max * s.dClP *", "Tck = (gap > 0 ? 1 : -1) * (V11G && s.gSy ? Math.min(BX.sync, Math.abs(gap) / 9.549297 / h / (1 / D.engineI + G * G / (4 * D.wheelI + D2.shaft))) : CL.max) * s.dClP *")
    s = one(s, "if (!clutch && (s.dEr - rpm) * gap <= 0) {", "if (!clutch && ((s.dEr - rpm) * gap <= 0 || (V11G && s.gSy && Math.abs(s.dEr - rpm) < 80))) {")
    s = one(s, "s.dAx = [TF, TR];", "s.dAx = [TF, TR]; s.dTax = Tax;")
    s = one(s, "s.dGear = 1; s.dShift = 0; s.dAxF", "s.dGear = 1; s.dShift = 0; s.gPh = 0; s.gSy = false; s.gHold = 0; s.dAxF")
    return s

# ---- sound: the gearbox is heard as it happens. The game sends each change of gear once, with its real revs and how far it has got; the audio thread plays it sample by sample
DSP = """  /* (V1.1 GEARBOX) the rally car's box. e: { up, r0, r1: revs before and after (this engine's own scale), d: s between gears, t: s already gone, gas, g: the new gear } */
  Gearbox.prototype.shift = function (e) { this.q = e; this.dog(e.up ? 0.30 : 0.36, 0); if (e.up) this.eng.cutFor(Math.max(0.005, e.d - e.t + 0.022), 0); };
  /* steel dogs meeting: the drum clicks over, the faces strike, bounce once and seat, and the casing answers. a: how hard, seat: 1 the gear going in, 0 the old one coming out */
  Gearbox.prototype.dog = function (a, seat) { if (!this.D) this.D = [[104, 0.030, 1.5], [233, 0.020, 1.25], [560, 0.012, 1.0], [1270, 0.0085, 0.95], [2480, 0.0055, 0.85], [4150, 0.0035, 0.6]].map(function (m) { var r = Math.exp(-1 / (fs * m[1])), th = TAU * m[0] / fs; return { a: 2 * r * Math.cos(th), b: -r * r, g: m[2] * Math.sin(th), y1: 0, y2: 0 }; }); this.H = this.H || []; var v = 0.88 + 0.24 * rnd(); a *= v; this.H.push({ t: 0, a: a, w: seat ? 0.0007 : 0.0004 }); if (seat) this.H.push({ t: -(0.0045 + 0.002 * rnd()), a: a * 0.55, w: 0.0005 }, { t: -(0.0115 + 0.003 * rnd()), a: a * 0.28, w: 0.0004 }); this.dl = fs * 0.25; };
  var TEETH = [0, 12, 13, 15, 16, 18, 20];
  /** r: revs on this engine's scale, rr: real revs, tq: load on the teeth 0..1, cut: spark off, blip: 0..1, als: anti-lag at work */
  Gearbox.prototype.seq = function (dt, r, thr, gear, rr, tq, cut, blip, als) { var e = this.eng, q = this.q, u, load = cut ? 0 : Math.max(thr, 0.9 * blip), rpm;
    e.selfPop = 0; this.ph = 0; this.gear = gear; this.rr = rr; this.tq += (tq - this.tq) * Math.min(1, dt / 0.02);
    if (q) { q.t += dt; u = Math.min(1, q.t / q.d);
      if (q.up) { rpm = q.t < q.d ? q.r0 + (q.r1 - q.r0) * 0.22 * u : q.r0 + (q.r1 - q.r0) * (0.22 + 0.78 * Math.min(1, (q.t - q.d) / 0.045)); load = q.t < q.d + 0.02 ? 0 : thr; }
      else { rpm = q.r0 + (q.r1 - q.r0) * (u < 1 ? Math.pow(u, 0.85) : 1); load = u < 1 ? 0.95 : q.t < q.d + 0.018 ? 0.5 : thr; }
      if (q.t >= q.d && !q.in) { q.in = 1; this.dog(q.up ? 0.75 + 0.25 * q.gas : 0.85, 1); this.shT = 0; this.sh = q.up ? -0.012 * q.gas : 0.006; this.n = (this.n || 0) + 1;
        if (q.up) { e.bark = 1.1 * q.gas; if (q.gas > 0.5 && rr > 6000 && rnd() < 0.75) e.bang(0.45 + 0.4 * rnd()); } else if (rr > 4200 && rnd() < 0.5) this.pq = 0.02 + 0.03 * rnd(); }       /* fuel left over from the cut burns as the drive returns; after a blip sometimes, a moment later */
      if (q.t >= q.d + 0.05) this.q = null;
    } else rpm = this.rpm + (r - this.rpm) * Math.min(1, dt / 0.010);
    if (this.pq > 0) { this.pq -= dt; if (this.pq <= 0) e.bang(0.3 + 0.35 * rnd()); }
    /* anti-lag: fuel burning in the manifold after a lift. Dull, uneven, thinning out; never a regular beat */
    if (als && load < 0.1 && !q) { this.at = (this.at || 0) + dt; this.an = (this.an === undefined ? 0.05 : this.an) - dt; if (this.an <= 0) { e.bang((rnd() < 0.18 ? 0.65 + 0.3 * rnd() : 0.16 + 0.26 * rnd()) * (1 - 0.3 * Math.min(1, this.at / 2))); this.an = 0.05 - Math.log(1 - 0.97 * rnd()) * (0.10 + 0.16 * this.at); } } else { this.at = 0; this.an = 0.04 + 0.06 * rnd(); }
    this.shT += dt; this.rpm = rpm; e.rpm = Math.max(600, rpm * (1 + this.sh * Math.exp(-this.shT / 0.05) * Math.cos(TAU * 11 * this.shT))); e.load = load; if (this.tb) { this.tb.rpm = e.rpm; this.tb.load = q && q.up ? thr : Math.max(thr, als ? 0.35 : 0); } };
  Gearbox.prototype.seqTick = function () { var y = 0, i, j, m, F = 0, h, dt = 1 / fs, D = this.D;
    if (this.dl > 0) { this.dl--; for (i = this.H.length - 1; i >= 0; i--) { h = this.H[i]; h.t += dt; if (h.t >= 0) { if (h.t > h.w) this.H.splice(i, 1); else F += h.a * Math.sin(Math.PI * h.t / h.w) * (0.75 + 0.5 * rnd()); } }
      for (j = 0; j < D.length; j++) { m = D[j]; var z = m.a * m.y1 + m.b * m.y2 + F * m.g; m.y2 = m.y1; m.y1 = z; y += z; } y = y * DOGV; y = y / (1 + Math.abs(y) * 0.5); }
    /* straight-cut teeth: a whine at teeth x revs of the input shaft, so every gear has its own note; louder with the load on it, slightly uneven once a turn */
    var rv = (this.rr || 0) / 60; this.w1 = (this.w1 || 0) + rv * dt; if (this.w1 > 1) this.w1 -= 1; this.w2 = (this.w2 || 0) + rv * (TEETH[this.gear] || 14) * dt; if (this.w2 > 1) this.w2 -= 1; var a = WHV * Math.pow(Math.min(1, rv / 150), 1.3) * (0.22 + 0.78 * this.tq) * (this.q && !this.q.in ? 0.15 : 1) * (1 + 0.25 * Math.sin(TAU * this.w1)); this.wA = (this.wA || 0) + (a - (this.wA || 0)) * dt / 0.004;
    return y + this.wA * (Math.sin(TAU * this.w2) + 0.45 * Math.sin(TAU * 2 * this.w2 + 0.7) + 0.2 * Math.sin(TAU * 3 * this.w2 + 1.9)); };
  Gearbox.prototype.tq = 0;
  /** the garage's blow-off part and its preview button"""
def sound(p):
    p = one(p, "  /** the garage's blow-off part and its preview button", DSP.replace('DOGV', '0.048').replace('WHV', '0.020'))
    p = one(p, "if(m.crash)cr.hit(m.crash[0],m.crash[1],m.crash[2]);};}", "if(m.crash)cr.hit(m.crash[0],m.crash[1],m.crash[2]);if(m.gear)gb.shift(m.gear);if(m.gin&&gb.q&&!gb.q.in)gb.q.d=Math.min(gb.q.d,gb.q.t);};}")
    p = one(p, "gb.race=S[31]?1:0;gb.ctl(dt,S[0],thr,S[2]);", "gb.race=S[31]?1:0;var SQ=S[32]===1;if(SQ)gb.seq(dt,S[0],thr,S[2],S[33],S[34],S[35],S[36],S[37]);else{gb.q=null;gb.ctl(dt,S[0],thr,S[2]);}")
    assert p.count("gb.tick()*wg") == 2; p = p.replace("gb.tick()*wg", "(SQ?gb.seqTick():gb.tick())*wg")
    p = one(p, "if(eng.rpm>cfg.red*0.992&&thr>0.5&&limT<=0&&gb.ph===0)", "if(eng.rpm>cfg.red*0.992&&thr>0.5&&limT<=0&&gb.ph===0&&!gb.q)")
    # the game's side: the revs go straight through, and each change of gear is sent once
    p = one(p, "function update(st, now, demo) {", "function update(st, now, demo) { var sq9 = model.on && st.seq || null; model.seq = !!sq9;")
    p = one(p, "        model.post({ s: [rpmM,", "        if (sq9) { rpmM = 850 + clamp((sq9.rpm - 1500) / 7500, 0, 1.03) * (red - 850); sq9.ev.forEach(function (e) { var to = function (r) { return 850 + clamp((r - 1500) / 7500, 0, 1.03) * (red - 850); }; model.post({ gear: { up: e.up, r0: to(e.r0), r1: to(e.r1), d: e.d, t: e.t, gas: e.gas, g: e.g } }); }); if (sq9.fin) model.post({ gin: 1 }); }\n        model.post({ s: [rpmM,")
    p = one(p, ".concat([st.twoStep ? 1 : 0, st.simGear ? 1 : 0]) }); }", ".concat([st.twoStep ? 1 : 0, st.simGear ? 1 : 0]).concat(sq9 ? [1, sq9.rpm, sq9.tq, sq9.cut, sq9.blip, sq9.als] : [0, 0, 0, 0, 0, 0]) }); }")
    p = one(p, "var bg = !!(extra && extra.big), rq0 = Math.random(); if (name === 'pop') {", "var bg = !!(extra && extra.big), rq0 = Math.random(); if (model.seq && (name === 'pop' || name === 'shiftBang' || name === 'bang')) return; if (name === 'pop') {")
    p = one(p, "    aud.update({ simGear: (function () {", "    aud.update({ seq: boxSound(), simGear: (function () {")
    p = one(p, "  function applyAudioParts(acc) { try {", "  function applyAudioParts(acc) { BXS.acc = acc; BXS.v = ''; try {")
    p = one(p, "  var GEARS = [0, 35, 66, 96, 124, 148, 999];\n  function buildCkBar()", """  /* (V1.1 GEARBOX) what the sound needs to know about the box this frame. A change of gear is sent once, with the time it has already been under way */
  var BXS = { n: 0, g: 0, v: '', acc: null };
  function boxSound() { var V = window.__v11 || {}, s = sim, on = V.box === true && s.gEv && s.phase === 'racing' && s.dRpm > 0, voice = V.voice === true ? 'outrider' : ''; if (voice !== BXS.v) { BXS.v = voice; var a9 = BXS.acc; try { aud.setEngine(voice || ENGMAP[a9 && a9.engine] || null); } catch (e) { } }
    if (!on) { BXS.n = s.gSt || 0; return null; } var ev = []; if ((s.gSt || 0) < BXS.n) BXS.n = 0; s.gEv.forEach(function (e) { if (e.n > BXS.n && s.tick - e.tick < 24) ev.push({ up: e.up, r0: e.r0, r1: e.r1, d: e.done || (e.up ? 0.033 : Math.max(0.05, Math.ceil((e.r1 - e.r0 - 300) / 225 + 0.5) / 120)), t: (s.tick - e.tick) / 120, gas: e.gas, g: e.to }); }); BXS.n = s.gSt || 0; var fin = (s.gN || 0) > BXS.g && !ev.length; BXS.g = s.gN || 0; window.__gbLog && ev.forEach(function (e) { window.__gbLog.push([s.tick, e.g, e.t]); });
    return { rpm: s.dRpm, ev: ev, fin: fin, tq: Math.min(1, Math.abs(s.dTax || 0) / 4500), cut: s.gPh === 1 ? 1 : 0, blip: s.gPh === 2 ? s.gBl || 0 : s.dHb > 0.1 && Math.abs(s.u) > 4 ? 0.45 : 0, als: s.dThr < 0.05 && s.dAlsOn && s.dAls < 2 && s.dRpm > 3500 ? 1 : 0 }; }
  var GEARS = [0, 35, 66, 96, 124, 148, 999];
  function buildCkBar()""")
    p = one(p, "function rigOK() { return !!(driftMode && track && track.rig13 === true); }", "function rigOK() { if (track && track.rally === true) { track.rig13 = !!(window.__v11 && window.__v11.box && RIG.box === 'manual'); return track.rig13; } return !!(driftMode && track && track.rig13 === true); }       /* manual gears in Rally: the same keys, paddles and buttons as in Drift */\n  window.__box = { get: function () { return RIG.box; }, set: function (m) { RIG.box = m; if (sim && sim.dGear) RIG.gear = sim.dGear; } };")
    p = one(p, "if (sim && sim.phase === 'countdown') RIG.gear = 1;", "if (sim && sim.phase === 'countdown') RIG.gear = 1; if (track && track.rally && !RIG.hGear && sim && sim.dGear && !(sim.gPh > 0) && Math.abs(RIG.gear - sim.dGear) > 3) RIG.gear = sim.dGear;")
    return p

def build():
    S2.build.__globals__['engine']; page = (R / 'rally.html').read_text(encoding='utf-8'); i, j = S1.core(page); src = (R / 'staff-rally-v11-stage2.html').read_text(encoding='utf-8')
    p = page[:i] + engine(page[i:j]) + page[j:]; p = sound(p); ISO = src[src.index('<head>') + 6:src.index("<script>(function () { var q = location.search, L = [['R4'")]
    BTN = """<script>(function () { var q = location.search, base = { tire: true, drive: true, lever: true }, L = [['R4', 'R4 (LIVE)', '#c2660a', {}], ['STAGE 2', 'STAGE 2 (APPROVED CAR, OLD GEARBOX)', '#2f6fd0', base], ['GEARBOX', 'NEW GEARBOX', '#0f8f84', Object.assign({ box: true }, base)]], n = /[?&]v=r4/.test(q) ? 0 : /[?&]v=2/.test(q) ? 1 : 2, voice = !/[?&]voice=car/.test(q);
function man() { return window.__box && __box.get() === 'manual'; } function set() { window.__v11 = Object.assign({ voice: voice, name: L[n][0] + (n === 2 && man() ? ' manual' : '') }, L[n][3]); } set();
window.addEventListener('load', function () { var css = 'position:fixed;left:6px;z-index:99999;border:0;border-radius:8px;color:#fff;font:700 13px system-ui,sans-serif;padding:9px 12px;top:', mk = function (id, top) { var b = document.createElement('button'); b.type = 'button'; b.id = id; b.style.cssText = css + top; document.body.appendChild(b); return b; }, b = mk('v11Btn', 'calc(27% - 44px)'), h = mk('v11Box', '27%'), o = mk('v11Snd', 'calc(27% + 88px)'), g = document.createElement('div');
 g.id = 'v11Tag'; g.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);bottom:8px;z-index:99999;border-radius:8px;color:#fff;font:800 14px system-ui,sans-serif;padding:6px 14px;pointer-events:none;white-space:nowrap'; document.body.appendChild(g);
 function t() { set(); b.textContent = 'Car: ' + L[n][0]; b.style.background = g.style.background = L[n][2]; h.textContent = 'Gears: ' + (man() ? 'MANUAL' : 'AUTO'); h.style.background = man() ? '#8a3fc0' : '#444'; h.style.display = n === 2 ? '' : 'none'; o.textContent = 'Engine sound: ' + (voice ? 'RALLY' : 'MY CAR'); o.style.background = voice ? '#8a3fc0' : '#444'; g.textContent = 'ACTIVE: ' + L[n][1] + (n === 2 ? man() ? ' \u00b7 MANUAL (E up, Q down)' : ' \u00b7 AUTO' : ''); }
 var on = function (x, f) { x.onclick = function (e) { e.stopPropagation(); f(); t(); x.blur(); }; }; on(b, function () { n = (n + 1) % 3; }); on(h, function () { if (window.__box) __box.set(man() ? 'auto' : 'manual'); }); on(o, function () { voice = !voice; }); t(); setTimeout(t, 1500);
 window.addEventListener('keydown', function (e) { if (e.repeat || (e.target && /INPUT|SELECT|TEXTAREA/.test(e.target.tagName))) return; if (e.code === 'KeyV') b.click(); if (e.code === 'KeyB' && n === 2) h.click(); if (e.code === 'KeyN') o.click(); }); }); })();</script>"""
    cf = [re.search(r'"%s": *"([^"]+)"' % k, page).group(1) for k in ('supabaseUrl', 'anonKey')]
    # ?stage=today: before the page is closed off it asks the race server which stage and road are on today, exactly as the game does, then opens that road. Nothing about the player goes along and nothing is posted
    TODAY = """<script>(function () { var q = new URLSearchParams(location.search), r = /^([a-z0-9]{6})-([0-9]{1,4})$/.exec(q.get('road') || ''); if (r) window.__v11Road = [r[1], +r[2]]; if (q.get('stage') !== 'today') return;
var d = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Chicago', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date()), go = function (s) { q.delete('road'); q.delete('stage'); q.delete('sky'); var x = q.toString(); location.replace('?' + s + (x ? '&' + x : '')); };
fetch('@URL@/functions/v1/submit-mode', { method: 'POST', headers: { apikey: '@KEY@', Authorization: 'Bearer @KEY@', 'Content-Type': 'application/json' }, body: JSON.stringify({ mode: 'rally', action: 'course', raceDate: d }) }).then(function (r) { return r.json(); }).then(function (a) { if (!a || a.status !== 'ok' || !a.stage || !a.salt) throw 0; go('stage=' + encodeURIComponent(a.stage) + '&road=' + a.salt + '-' + a.attempt + (a.sky ? '&sky=' + encodeURIComponent(a.sky) : '')); }).catch(function () { alert('The stage of today could not be read. Opening the Forest stage instead.'); go('stage=pine'); }); })();</script>""".replace('@URL@', cf[0]).replace('@KEY@', cf[1])
    p = one(p, "function sample(b) { var q = TGKRally.SAMPLE[window.__rlKey];", "function sample(b) { var q = window.__v11Road || TGKRally.SAMPLE[window.__rlKey];")
    p = one(p, '<head><script>/* RALLY, player page.', '<head>' + TODAY + ISO + BTN + '<script>/* RALLY, player page.')
    for a, b in [("var staff = !!(sess && sess.token && sess.exp > now && sess.staff === true), K =", "var staff = true, K ="), ("test: staff && Q.get('test') === '1' };", "test: true };"), ("return 'rally.html?stage='", "return 'staff-rally-v11-gearbox.html?stage='"), ("window.__rally.ask = function () { var c", "window.__rally.ask = function () { return; var c"), ("off1: function (date, salt) { return typeof date", "off1: function (date, salt) { return true || typeof date"), ("go: Q.get('go') === '1'", "go: Q.get('go') !== '0'")]: p = one(p, a, b)
    T = src[src.rindex("<script>(function () {       /* telemetry on the drive page"):src.rindex('</body>')]       # Stage 2's telemetry with the gearbox added
    T = one(T, "rear_plates_moved_Nm,boost'", "rear_plates_moved_Nm,boost,wanted_gear,between_gears,target_rpm,blip,since_shift_began_s,engine_to_wheels_Nm,clutch'"); T = one(T, "s.dBst || 0); B.push(q);", "s.dBst || 0, s.gWant || s.dGear, s.gPh || 0, s.gPh ? s.gTgt : s.dRpm, s.gPh === 2 ? s.gBl || 0 : 0, s.gPh ? s.gT : 0, s.dTax || 0, s.gPh || s.dHb > .1 ? 0 : s.dEr > 0 ? s.dClP || 0 : 1); B.push(q);")
    T = one(T, "' mph  gear ' + q[11] +", "' mph  gear ' + q[11] + (q[57] ? (q[57] === 1 ? ' UP' : ' DOWN') : '') + '  ' + q[12].toFixed(0) + ' rpm' +"); T = T.replace("calc(27% + 88px)", "calc(27% + 132px)")
    k = p.rindex('</body>'); p = p[:k] + T + p[k:]; (R / 'staff-rally-v11-gearbox.html').write_text(p, encoding='utf-8'); print('page', len(p))
if __name__ == '__main__' and len(sys.argv) == 1: build()
if __name__ == '__main__' and sys.argv[1:2] == ['core']:
    src = pathlib.Path(sys.argv[2]).read_text(encoding='utf-8'); i, j = S1.core(src); pathlib.Path(sys.argv[3]).write_text(src[:i] + engine(src[i:j]) + src[j:], encoding='utf-8')
