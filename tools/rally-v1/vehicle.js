  /* ============ THE SHARED VEHICLE ENGINE (V1) ============
     One set of equations for every car. It reads a specification (plain numbers about a physical car), the ground under each wheel and what the driver does with the steering, pedals and lever. It never asks which car or which game this is.
       vehDriver   the driver: turns keys, thumbs or a steering wheel into hands on the steering and feet on the pedals. It reads nothing about the car but its speed. It does not know the car is sliding and never helps.
       vehStep     the car: suspension, tires, engine, driveline, brakes, body.
     Taken from the game's four-tire model, term for term. */
  /** the driver's hands and feet, the same for every car. hand: how fast a key or thumb asks for steering and lets go of it (per second). low, high, speed: how far a held key turns the front wheels (rad), less at speed, the same in both directions and whatever the car is doing. out, back: how fast hands turn the wheels, and let them come back (rad/s). cross, again: going straight from one side to the other (within this many seconds) is a throw of the wheel: faster, and the longer the key is held (from tap to throwT seconds) the further, up to most (rad). The faster the car, the less of the wheel hands throw: half as much at fast (m/s). (Up to stage 5 it was a full armful at any speed, and at 65 mph a caught slide became a bigger one the other way.) A tap is a small correction, at any speed. flick (stage 5.6; 0.55 there, 0.42 from 5.8, which has the grip to need less): the first moment of such a throw is an armful, wound straight back off: up to this many rad, less the faster the car (half at flickV, m/s), over flickT seconds from the key going down (full by the first, held to the second, back to the ordinary throw by the third). A key held all the way across used to stop at 11 to 16 degrees. In a slide of 20 that only pointed the front wheels where the car was already going, so the front tires pushed neither way and the next bend had to wait. Once for each change of side, not for each press. It looks at the player's own buttons and at nothing about the car.
      arm: how stiffly hands hold the wheel (Nm/rad at the front wheels) and give: how much they damp it. gasOn, gasOff, brakeOn, brakeOff, leverOff: a foot and a hand take this long (s). A quick dab of the brake is a light one; a held one goes to the floor and will lock the wheels. (Up to stage 5.4 the foot took 0.35 s to the floor: a tap of 0.12 s reached a third of the pedal and did no more than lifting off the gas.) trail: for a driver who asked for it (s.dTrail), how much of the brake pedal the foot gives back at full steering. A button is all or nothing; a foot is not. It follows the player's two buttons and nothing about the car: it does not know whether a wheel slips */
  var DRIVER = Object.freeze({ hand: [30, 30], low: 0.60, high: 0.08, speed: 12, out: 2.6, back: 4, cross: 7, again: 0.5, tap: 0.05, throwT: 0.45, most: 0.42, fast: 36, flick: 0.42, flickV: 38, flickT: Object.freeze([0.14, 0.22, 0.42]), arm: 6000, give: 180, gasOn: 0.06, gasOff: 0.06, brakeOn: 0.25, brakeOff: 0.08, leverOff: 0.06, trail: 0.40 });
  function vehDriver(s, D, u, steer, thr, brk, hb, dt, free) {
    if (s.dThF === undefined) { s.dThF = thr; s.dHbF = 0; s.dBrF = 0; } s.dThF += (thr - s.dThF) * (1 - Math.exp(-dt / (thr > s.dThF ? DRIVER.gasOn : DRIVER.gasOff))); if (thr === 0 && s.dThF < 0.04) s.dThF = 0; s.dHbF = hb > s.dHbF ? hb : Math.max(hb, s.dHbF - dt / DRIVER.leverOff);
    s.dDirect2 = s.dDirect === true; if (s.dDirect2) s.dTgt = steer * D.steerLock;
    else { var lim = DRIVER.low / (1 + DM.pow(Math.abs(u) / DRIVER.speed, 1.5)) + DRIVER.high;
      var sd = free ? 0 : steer > 0 ? 1 : -1; if (sd !== 0 && sd !== s.dSide) { s.dCross = s.dSide !== undefined && s.dGone < DRIVER.again; s.dSide = sd; s.dFlick = s.dCross; } else if (sd === 0) s.dFlick = false; s.dHeld = sd !== 0 && sd === s.dSd0 ? (s.dHeld || 0) + dt : 0; s.dSd0 = sd; s.dGone = sd === 0 ? (s.dGone || 0) + dt : 0; if (s.dGone > DRIVER.again) s.dCross = false;
      var far = s.dCross ? lim + Math.max(0, Math.min(DRIVER.most / (1 + u * u / (DRIVER.fast * DRIVER.fast)), D.steerLock) - lim) * smoothstep(DRIVER.tap, DRIVER.throwT, s.dHeld) : lim, FT = DRIVER.flickT;
      if (s.dFlick) far = Math.max(far, lim + (Math.min(DRIVER.flick / (1 + u * u / (DRIVER.flickV * DRIVER.flickV)), D.steerLock) - lim) * smoothstep(DRIVER.tap, FT[0], s.dHeld) * (1 - smoothstep(FT[1], FT[2], s.dHeld)));
      s.dTgt = clamp(steer * far, -D.steerLock, D.steerLock);       /* the key and the speed, nothing else: the tires' pull on the steering never adds lock */ s.dRack = free ? DRIVER.back : s.dCross ? DRIVER.cross : DRIVER.out; }
    if (s.dTrail === true && !s.dDirect2 && !s.dRev) brk *= 1 - DRIVER.trail * Math.min(1, Math.abs(steer));
    s.dBrF += clamp(brk - s.dBrF, -dt / DRIVER.brakeOff, dt / DRIVER.brakeOn); s.dThr = s.dThF; s.dBrk = s.dBrF; s.dHb = s.dHbF;
  }
  /** one tick of the car. u forward, v sideways, r yaw rate; thr, brk, hb: pedals and lever, 0..1; s.dTgt: where the hands hold the front wheels; gsurf: grip of the ground (1 = the specification's own); slU, slV: gravity along the slope. Writes s.dU, s.dV, s.dR */
  function vehStep(s, D, u, v, r, thr, brk, hb, gsurf, extraDrag, slU, slV, dt) {
    if (s.dLc === undefined) { s.dLc = s.dLf = s.dLr = 0; } if (!s.dw || !(s.sZ + s.sTh + s.sPh + s.dw[0] + s.dw[1] + s.dw[2] + s.dw[3] + s.dAxN + s.dAyN === s.sZ + s.sTh + s.sPh + s.dw[0] + s.dw[1] + s.dw[2] + s.dw[3] + s.dAxN + s.dAyN) || Math.abs(s.dw[2]) > 1e4) driftInit(s, u);
    var L = D.a1 + D.a2, hT = D.track / 2, n = 4, h = dt / n, w = s.dw, k, i, sp0 = Math.sqrt(u * u + v * v), awd = D.awd;
    // --- steering: the hands pull the front wheels toward where they want them, the tires pull back. Side force acts behind the steering axis (caster, and the tire's own trail), so the driver holds against it and the wheels give way a few degrees. A real steering wheel is already where the driver holds it
    var dl = s.dDel || 0, dn = s.dDirect2 ? clamp((s.dTgt - dl) / dt, -30, 30) : clamp(((s.dTgt - dl) * DRIVER.arm + (s.dMzS || 0)) / DRIVER.give, -s.dRack, s.dRack); s.dDel = clamp(dl + dn * dt, -D.steerLock, D.steerLock);
    var delta = s.dDel, cd = DM.cos(delta), sd = DM.sin(delta), mzs = 0, TO = s.dTo || (s.dTo = {}), BL = s.dBl || (s.dBl = {}); if (!s.dSx) { s.dSx = [0, 0, 0, 0]; s.dSp = [1, 1, 1, 1]; s.dRh = [0, 0, 0, 0]; s.dPl = [0, 0, 0, 0]; }
    vehLag(s, D, thr, brk, hb, dt); carUnits(s, D, u, brk, thr, dt); brakeLines(D.brakes, brk, hb, BL);
    var dnf = 0.5 * 1.2 * D.downCl * sp0 * sp0, dnf0 = dnf, aeroX = 0, ckIn = s.dRigOn === true && ((s.dClQ || 0) >= 8 || s.dNeut === true), CL = D.clutch, hook = D.hook, cut = D.lever === 'rear' && (hb > 0.1 || (hook !== undefined && s.dHk < 1)), clutch = (hb > 0.1 && CL.lever === true && !cut) || ckIn;       /* cut: a car whose lever unhooks the rear axle from the shaft instead of opening the clutch. hook: { t, max }: a plate coupling takes it up again, squeezed harder and harder over t seconds, up to max Nm; until then it drags the rear wheels up to the speed of the shaft */
    if (hook) s.dHk = hb > 0.1 ? 0 : Math.min(1, (s.dHk === undefined ? 1 : s.dHk) + dt / hook.t);       // the lever opens the clutch only if the car is built that way
    // --- gearbox: by road speed, or the driver's own gear on a rig; a short torque cut on each shift ---
    if (thr > 0.02 || brk < 0.02 || s.dBoth === true) s.dRev = false; else if (u < 0.6 && u > -1.2 && Math.abs(v) < 2) s.dRev = true;       // reverse goes in only from a standstill: rolling backward the brake pedal is still a brake
    var G = s.dRev ? -D.reverse * D.final : D.gears[s.dGear - 1] * D.final, roadRpm = Math.abs(u) / D.wheelR * Math.abs(G) * 9.549297, engRpm = clutch || s.dEr > 0 ? roadRpm : Math.max(roadRpm, s.dRpm || 0);       // clutch in: by the road. Otherwise the gears change by the engine's own revs, as the driver hears them: wheels that spin up run it up and call for the next gear
    if (!s.dRev) {
      if (s.dRigOn === true && s.dGearSel > 0 && s.dGearSel < 7) { var gM = Math.min(s.dGearSel, D.gears.length); if (gM !== s.dGear) { s.dGear = gM; s.dShift = D.shiftTime; } }
      if (s.dShift > 0) s.dShift -= dt;
      else if (s.dRigOn === true && s.dGearSel > 0) { }
      else if (engRpm > D.shiftUp && s.dGear < D.gears.length && roadRpm * D.gears[s.dGear] / D.gears[s.dGear - 1] > D.shiftDown) {       /* not into a gear the car is too slow for: with the wheels spinning in a tight corner the driver holds the gear he has */ s.dGear++; s.dShift = D.shiftTime; }
      else if (engRpm < D.shiftDown * (D.gears[s.dGear - 1] / D.gears[Math.max(0, s.dGear - 2)]) * 1.0 && s.dGear > 1 && engRpm * D.gears[s.dGear - 2] / D.gears[s.dGear - 1] < D.shiftUp * 0.93) { s.dGear--; s.dShift = D.shiftTime; }
      G = D.gears[s.dGear - 1] * D.final;
    }
    // the engine's own inertia, felt at the wheels it drives
    var loose = clutch || s.dEr > 0, IrF = awd && !loose ? D.wheelI + D.engineI * G * G / (cut ? 2 : 4) : D.wheelI, Ir = loose || cut ? D.wheelI : D.wheelI + D.engineI * G * G / (awd ? 4 : 2), W = D.mass * 9.81, Fzf0 = W * D.a2 / L / 2, Fzr0 = W * D.a1 / L / 2, mov, sp, dnF = dnf * D.downFront / 2, dnR = dnf * (1 - D.downFront) / 2, sGv = s.sGv, spin = 0;
    var X = [D.a1, D.a1, -D.a2, -D.a2], Y = [hT, -hT, hT, -hT], axN = 0, ayN = 0;
    // the tires as springs of their own, for a car whose specification has them. Kt: up and down stiffness (N/m), Ct: its damping. Each wheel then has its own height and weight between the road and the suspension: a sharp stone first squeezes the tire, and a wheel can leave the road before the suspension has let it go
    var Kt = D.tireKz, zw = s.dWy, zv = s.dWv, gy0 = s.gy || 0, Mb = Kt ? D.mass - 4 * D.unsprung : D.mass, link = [0, 0, 0, 0], fresh = Kt && (!s.sInit || !zw || !(Math.abs(zw[0] + zw[1] + zw[2] + zw[3]) < 1e6));
    if (Kt) { if (!zw) { zw = s.dWy = [0, 0, 0, 0]; zv = s.dWv = [0, 0, 0, 0]; } for (i = 0; i < 4; i++) { var h9 = s.sZ - s.sTh * X[i] + s.sPh * Y[i]; if (fresh) { zv[i] = s.sG[i] - h9 < -D.droop ? s.sZv : 0; zw[i] = Math.max(s.sG[i], h9 - D.droop); s.sDp[i] = zw[i] - h9; } else zw[i] -= gy0; } }
    for (k = 0; k < n; k++) {
      // --- aero that follows ride height, for a car whose specification has it ---
      if (D.aero) { var Ae = D.aero, qCL = 0.5 * 1.2 * D.downCl * sp0 * sp0, qRef = 0.5 * 1.2 * D.downCl * Ae.vRef * Ae.vRef, hfR = -qRef * D.downFront / 2 / D.kF, hrR = -qRef * (1 - D.downFront) / 2 / D.kR;
        var hfA = (s.sZ - s.sTh * D.a1) - (s.sG[0] + s.sG[1]) / 2, hrA = (s.sZ + s.sTh * D.a2) - (s.sG[2] + s.sG[3]) / 2, aFt = clamp(1 + Ae.kF * (hfR - hfA), Ae.lo, Ae.hi), aRt = clamp(1 + Ae.kR * (hrR - hrA), Ae.lo, Ae.hi), kAe = 1 - Math.exp(-h / Ae.tau), aF, aR;
        if (s.aeF === undefined) { s.aeF = aFt; s.aeR = aRt; } else { s.aeF += (aFt - s.aeF) * kAe; s.aeR += (aRt - s.aeR) * kAe; } aF = s.aeF; aR = s.aeR;
        dnF = qCL * D.downFront * aF / 2; dnR = qCL * (1 - D.downFront) * aR / 2; dnf = 2 * dnF + 2 * dnR; aeroX = dnf0 > 1 ? CAR.drag * sp0 * sp0 * Ae.dragK * (dnf / dnf0 - 1) : 0; }
      // --- suspension: each corner's spring and damper is worked by the gap between its own wheel and the body above it. The four forces are the tire loads, and they move the body in heave, pitch and roll. Body height, pitch and roll are measured in the world, gravity always pulls, and nothing here asks whether the car is on the ground or in the air: a wheel carries load while its leg is long enough to reach the road, and none when it is not. sG: height of the road under each wheel; sGv: how much that changed during this tick ---
      var Fz = [0, 0, 0, 0], FX = 0, FY = 0, MZ = 0, Fxw = [0, 0, 0, 0], dF = [0, 0, 0, 0], sG = s.sG, c;
      for (c = 0; c < 4; c++) { var hc = s.sZ - s.sTh * X[c] + s.sPh * Y[c], road = sG[c] - (sGv ? sGv[c] * (n - 1 - k) / n : 0), dc = (Kt ? zw[c] : road) - hc, dv2 = (dc - s.sDp[c]) / h, fr2 = c < 2; if (k === 0 && !s.sInit) dv2 = 0; s.sDp[c] = dc;
        var fS = (fr2 ? D.kF : D.kR) * dc + (D.damp ? damper(fr2 ? D.damp.f : D.damp.r, D.damp.knee, dv2) : (fr2 ? D.cF : D.cR) * (D.susp ? (dv2 > 0 ? D.susp.bump : D.susp.reb) : 1) * clamp(dv2, -3, 3)); if (D.ends) fS += travelEnds(D.ends, D, dc, dv2, fr2); else if (dc > D.bump) { var fB = (fr2 ? D.kF : D.kR) * D.bumpK * (dc - D.bump); fS += D.stop ? (dv2 > 0 ? fB + (D.stop.zone ? 0 : D.stop.c * Math.min(dv2, 8) * Math.min(1, (dc - D.bump) / 0.03)) : fB * (1 - D.stop.loss)) : fB; } if (D.stop && D.stop.zone && dv2 > 0 && dc > D.stop.from) fS += D.stop.c * Math.min(dv2, 8) * Math.min(1, (dc - D.stop.from) / D.stop.zone);       /* from, zone (stage 5.8): a long-stroke rally damper closes harder the deeper it goes, so a landing is caught over the whole travel and not all at the end */       /* the end of the travel. stop: a hydraulic one resists how fast it is closed and gives back only part of what it took */
        if (Kt) { var pt = road - zw[c], fT = (c < 2 ? Fzf0 : Fzr0) + Kt * pt + D.tireCz * ((sGv ? sGv[c] / dt : 0) - zv[c]); Fz[c] = fT > 0 ? fT : 0; if (dc < -D.droop) fS += (fr2 ? D.kF : D.kR) * 8 * (dc + D.droop); }
        dF[c] = fS; s.sC[c] = dc < -D.droop ? 0 : 1; s.sD[c] = dc < -D.droop ? -D.droop : dc; }
      var ar = D.arbF * (s.sD[0] - s.sD[1]); dF[0] += ar; dF[1] -= ar; ar = D.arbR * (s.sD[2] - s.sD[3]); dF[2] += ar; dF[3] -= ar; s.sInit = 1;
      for (c = 0; c < 4; c++) { var f0 = (c < 2 ? Fzf0 : Fzr0), fU = D.unsprung * 9.81, air = s.sC[c] === 0; if (Kt) { if (dF[c] < -(f0 - fU) && s.sDp[c] > -D.droop) dF[c] = -(f0 - fU); s.sC[c] = Fz[c] > 0 ? 1 : 0; continue; } if (dF[c] < -(f0 - fU)) dF[c] = -(f0 - fU); Fz[c] = air ? 0 : f0 + dF[c]; if (air) dF[c] = -f0; }       /* (up to stage 5.1 the load was cut off at 3.5 times the resting one, and the travel at the stops: a hard landing had to be faked) */
      var gFr = 0, rArm = D.cgH;
      if (D.susp) { var Sp = D.susp, aX = s.dAxN, aY = s.dAyN, gB = aX < 0 ? Sp.ad : Sp.as, Tgf = D.mass * (D.a2 / L) * aY * Sp.rcF / D.track, Tgr = D.mass * (D.a1 / L) * aY * Sp.rcR / D.track, Gp = -D.mass * aX * D.cgH / L * gB;       // load that goes through the links
        gFr = gB; rArm = D.cgH - (Sp.rcF * (D.a2 / L) + Sp.rcR * (D.a1 / L));
        if (Kt) { link[0] = Gp / 2 - Tgf; link[1] = Gp / 2 + Tgf; link[2] = -Gp / 2 - Tgr; link[3] = -Gp / 2 + Tgr; if (air4(Fz)) link[0] = link[1] = link[2] = link[3] = 0; } else if (!air4(Fz)) { Fz[0] += Gp / 2 - Tgf; Fz[1] += Gp / 2 + Tgf; Fz[2] += -Gp / 2 - Tgr; Fz[3] += -Gp / 2 + Tgr; for (c = 0; c < 4; c++) if (Fz[c] < 0 || s.sC[c] === 0) Fz[c] = 0; } }
      if (Kt) for (c = 0; c < 4; c++) { zv[c] += (Fz[c] - (c < 2 ? Fzf0 : Fzr0) - dF[c] - link[c]) / D.unsprung * h; zw[c] += zv[c] * h; }       /* the wheel: pushed up by the road, down by its spring and by the links */
      var zdd = (dF[0] + dF[1] + dF[2] + dF[3] - dnf) / Mb, thdd = (-(X[0] * (dF[0] + dF[1]) + X[2] * (dF[2] + dF[3])) - D.mass * s.dAxN * D.cgH * (1 - gFr) + D.a1 * dnF * 2 - D.a2 * dnR * 2 - spin) / D.iPitch, phdd = (Y[0] * (dF[0] + dF[2]) + Y[1] * (dF[1] + dF[3]) + D.mass * s.dAyN * rArm) / D.iRoll;
      s.sZv += zdd * h; s.sZ += s.sZv * h; s.sThv += thdd * h; s.sTh += s.sThv * h; s.sPhv += phdd * h; s.sPh += s.sPhv * h; spin = 0;
      // --- tires: slip along and across share one budget of grip ---
      sp = Math.sqrt(u * u + v * v); mov = clamp(sp / 2.5, 0, 1);
      for (i = 0; i < 4; i++) {
        var fz = Fz[i] > 0 ? Fz[i] : 0, vx = u - r * Y[i], vy = v + r * X[i], vxw = vx, vyw = vy, front = i < 2;
        if (front) { vxw = vx * cd + vy * sd; vyw = -vx * sd + vy * cd; }
        // slip, with the lag of a tire that has to roll before its force has built up
        var T = front ? D.tireF : D.tireR, S = s.dGr ? s.dGr[i] : GROUND.asphalt, den = Math.max(Math.abs(vxw), 3), srRaw = (w[i] * D.wheelR - vxw) / den, saRaw = DM.atan2(vyw, den), sr = s.dSx[i] + (srRaw - s.dSx[i]) * Math.min(1, den * h / T.lagX), saf = s.dSaF[i] + (saRaw - s.dSaF[i]) * Math.min(1, den * h / T.lagY), sa = D.toe ? saf - D.toe * s.sD[i] * (i % 2 ? -1 : 1) * (front ? 1 : -0.5) : saf; s.dSaF[i] = saf; s.dSx[i] = sr;
        var lk = gsurf * (s.dMuW ? s.dMuW[i] : 1), H = T.heat, vl = Math.abs(w[i] * D.wheelR - vxw), vc = Math.abs(vyw);
        if (H) { if (!s.tT) s.tT = [H.t0, H.t0, H.t0, H.t0]; var dTm = (s.tT[i] - H.tOpt) / H.tW, dGm = H.cam + (1 - H.gain) * (-s.sPh * (Y[i] > 0 ? 1 : -1)) * 57.29578 - H.gOpt; lk *= Math.max(H.lo, 1 - H.kT * dTm * dTm) * Math.max(0.9, 1 - H.kG * dGm * dGm); }
        tireForce(T, S, fz, sr, sa, vl, vc, lk, TO); var F = TO.f, st = DM.tan ? DM.tan(sa) : DM.sin(sa) / Math.max(0.05, DM.cos(sa)), sl2 = Math.sqrt(sr * sr + st * st);
        if (H) { var Tn = s.tT[i] + h * (H.kh * F * den * sl2 - H.kc * (1 + sp / H.vC) * (s.tT[i] - H.tA)) / H.C; s.tT[i] = Tn < H.tA ? H.tA : Tn > 160 ? 160 : Tn; }
        var fxw = sl2 > 1e-9 ? F * sr / sl2 + (sr > 0 ? 1 : -1) * TO.px * Math.min(1, Math.abs(sr) * 50) : 0, fyw = sl2 > 1e-9 ? -(F * st / sl2 + (sa > 0 ? 1 : -1) * TO.py * Math.min(1, Math.abs(sa) * 50)) * mov : 0, fx = fxw, fy = fyw;       // friction points against the way the contact patch slides over the ground: the two speeds along and across, not the angle. (Up to stage 3.4 the angle was used. In a deep slide with spinning wheels that left the tire almost no grip across)
        if (front) { fx = fxw * cd - fyw * sd; fy = fxw * sd + fyw * cd; }
        if (front) mzs -= fyw * (TO.trail + D.steer.caster);
        if (fz > 0) { var vq = Math.sqrt(vx * vx + vy * vy), fd = (T.roll + (S.roll || 0) + (s.dDrW ? s.dDrW[i] : 0) / 9.81) * fz * clamp(vq, 0, 1); if (vq > 1e-6) { fx -= fd * vx / vq; fy -= fd * vy / vq; } }       // rolling resistance and soft ground hold back this wheel, at its own contact patch
        if (s.dWat && s.dWat[i] > 0.01) { var wdp = s.dWat[i] < 0.9 ? s.dWat[i] : 0.9, vq2 = vx * vx + vy * vy, pl = 1 - 0.5 * smoothstep(10, 28, Math.sqrt(vq2)) * (1 - smoothstep(0.1, 0.3, wdp)), fwt = (250 * 0.22 * (wdp < 0.6 ? wdp : 0.6) * pl + (wdp > 0.3 ? 250 * 0.5 * (wdp - 0.3) : 0)) * vq2; if (fwt > 6000) fwt = 6000; if (vq2 > 1e-6) { var vqw = Math.sqrt(vq2); fx -= fwt * vx / vqw; fy -= fwt * vy / vqw; } }       // and so does standing water
        s.dSr[i] = sr; FX += fx; FY += fy; MZ += X[i] * fy - Y[i] * fx; Fxw[i] = fxw; if (k === n - 1 && s.dDrW) { s.dFxB[i] = fx; s.dFyB[i] = fy; }
        if (k === n - 1) { s.dSa[i] = sa; s.dUse[i] = fz > 1 && TO.cap > 1 ? Math.min(1.5, Math.sqrt(fxw * fxw + fyw * fyw) / TO.cap) : 0; s.dFz[i] = fz; s.dSp[i] = S.spread; s.dRh[i] = TO.rho; s.dPl[i] = TO.pl; }
      }
      // --- body ---
      var ax = FX / D.mass, ay = FY / D.mass;
      if (Math.abs(u) > 0.05) ax -= (u > 0 ? 1 : -1) * (CAR.drag * u * u + extraDrag + aeroX);
      var du = ax + v * r - slU, dv = ay - u * r - slV, dr = MZ / (D.mass * D.izK), low = clamp(1 - sp / 3, 0, 1);
      dv -= v * low * 9; dr -= r * low * 5;       // (standstill only)
      // --- engine ---
      // launch: pulling away in first the clutch slips and holds the engine at these revs, by how far the gas is down, until the wheels have caught up
      var wAv = cut ? (w[0] + w[1]) / 2 : awd ? (w[0] + w[1]) / 2 * awd.f + (w[2] + w[3]) / 2 * (1 - awd.f) : (w[2] + w[3]) / 2, rpm = Math.max(D.launch && s.dGear === 1 ? D.rpmIdle + (D.launch - D.rpmIdle) * thr : D.rpmIdle, Math.abs(wAv * G) * 9.549297), Te = 0, Tck = 0;
      // clutch open: the engine is on its own and turns with its own weight, fuel and friction. Closing: the plates drag engine and wheels together, up to the torque they can carry, then they turn as one
      var eR = rpm; if (clutch) { if (!(s.dEr > 0)) s.dEr = rpm; s.dClP = 0; } if (s.dEr > 0) eR = s.dEr;
      if (s.dRev && !(s.dEr > 0)) Te = dTorque(rpm, D) * brk * 0.55 * (u > -9 ? 1 : 0);
      else if (s.dShift > 0 && !(s.dEr > 0)) Te = 0;
      else if (thr > 0.02) { Te = dTorque(eR, D) * (D.pwr || 1) * thr * clamp((D.rpmLimit + 250 - eR) / 250, 0, 1); if (D.turbo) Te *= 0.45 + 0.55 * s.dBst; if (D.tcs) Te *= s.dTq; }
      else Te = -D.engineBrake * eR / D.rpmLimit;
      if (s.dEr > 0) { var gap = s.dEr - rpm;
        if (!clutch) { s.dClP = Math.min(1, s.dClP + h / CL.bite); Tck = (gap > 0 ? 1 : -1) * CL.max * s.dClP * (s.dRigOn === true ? clamp(1 - (s.dClQ || 0) / 8, 0, 1) : 1); }
        s.dEr = Math.max(D.rpmIdle, s.dEr + (Te - Tck) / D.engineI * 9.549297 * h); Te = 0; if (!clutch && (s.dEr - rpm) * gap <= 0) { s.dEr = 0; eR = rpm; } else eR = s.dEr; }
      // --- differentials ---
      var Tax = (Te + Tck) * G * D.eff, Tl;
      if (D.lsd) { var Lk = D.lsd, dwr = w[2] - w[3], Tlk = Math.min(Lk.max, Lk.pre + (Tax > 0 ? Lk.pwr * Tax : -Lk.cst * Tax)), Tst = 0.9 * Math.abs(dwr) * Ir / (2 * h); if (Lk.tau) { if (!(s.dLkS >= 0)) s.dLkS = Tlk; s.dLkS += (Tlk - s.dLkS) * Math.min(1, h / (Tlk > s.dLkS ? Lk.tauUp : Lk.tau)); Tlk = s.dLkS; } Tl = (dwr > 0 ? 1 : dwr < 0 ? -1 : 0) * Math.min(Tlk, Tst); }
      else Tl = 0;
      var TaxF = 0, TaxR = Tax, TlF = 0; if (awd) {       // three differentials: each splits the drive, and its plates drag the faster side back toward the slower one with up to the torque they are squeezed to
        var Tcc = plates(((w[2] + w[3]) - (w[0] + w[1])) / 2, s.dLc, (Ir + IrF) / 2, h); TaxF = Tax * awd.f + Tcc; if (cut) { TaxF = Tax; if (hook && s.dHk > 0) TaxF -= plates(((w[0] + w[1]) - (w[2] + w[3])) / 2, s.dHk * s.dHk * hook.max, 4 * Ir * IrF / (Ir + IrF), h); } TaxR = Tax - TaxF; TlF = plates(w[0] - w[1], awd.ramp ? ramps(awd.ramp.front, TaxF) : s.dLf, IrF, h) / 2; Tl = plates(w[2] - w[3], awd.ramp ? ramps(awd.ramp.rear, TaxR) : s.dLr, Ir, h) / 2; }
      for (i = 0; i < 4; i++) {
        var rear = i >= 2, I = rear ? Ir : IrF, Td = rear ? TaxR / 2 + (i === 2 ? -Tl : Tl) : TaxF / 2 + (i === 0 ? -TlF : TlF), wn = w[i] + h * (Td - Fxw[i] * D.wheelR) / I, tbi = s.dRev ? (rear ? BL.h : 0) : (rear ? BL.r : BL.f) * (D.abs ? s.dAb[i] : 1) + (rear ? BL.h : 0);       // the lever works past the anti-lock unit, on its own line
        var db = h * tbi / I;
        if (db > 0) { if (Math.abs(wn) <= db) wn = 0; else wn -= (wn > 0 ? 1 : -1) * db; }
        if (s.sC[i] === 0) spin += D.wheelI * (wn - w[i]) / h;       /* a wheel that hangs free and is spun up or braked turns the body the other way */
        w[i] = wn;
      }
      u += du * h; v += dv * h; r += dr * h;
      s.dAxF += (ax - s.dAxF) * Math.min(1, h / D.suspTau); s.dAyF += (ay - s.dAyF) * Math.min(1, h / D.suspTau); axN = ax; ayN = ay; s.dRpm = eR; s.dAxN = clamp(s.dAxN + (ax - s.dAxN) * Math.min(1, h / 0.02), -40, 40); s.dAyN = clamp(s.dAyN + (ay - s.dAyN) * Math.min(1, h / 0.02), -40, 40);
    }
    if (Kt) for (i = 0; i < 4; i++) zw[i] += gy0;
    s.dU = u; s.dV = v; s.dR = r; s.dAxNow = axN; s.dAyNow = ayN; s.dDelta = delta; s.dBeta = DM.atan2(v, Math.max(Math.abs(u), 3)); s.dSlipR = (s.dSa[2] + s.dSa[3]) / 2; s.dThr = thr; s.dHb = hb; s.dBrk = brk; s.dMzS = mzs / n;       // (steering torque, Nm at the front wheels: what a steering wheel will one day push back with)
  }
  /** once a tick: what takes time in the engine and driveline: turbo, and the pressure on the plates of the differentials */
  function vehLag(s, D, thr, brk, hb, dt) {
    if (s.dBst === undefined) s.dBst = 0.6; var rp = s.dRpm || 1200, A = D.awd;
    if (D.turbo) { var T = D.turbo, bt = thr > 0.05 ? thr * smoothstep(T.r0, T.r1, rp) : T.off; if (T.hold) { if (thr > 0.05) s.dAls = 0; else { s.dAls = (s.dAls || 0) + dt; bt = s.dAls < T.hold && (rp > T.holdRpm || s.dAls > dt * 1.5 && s.dAlsOn) ? T.off : 0.2; s.dAlsOn = bt === T.off; } }       /* hold: fuel burned in the manifold keeps the turbo turning this many seconds after the driver lifts */
      var bs = 1 - Math.exp(-dt / (bt > s.dBst ? T.up : T.down)); s.dBst += (Math.max(T.min, bt) - s.dBst) * bs; }
    if (!A) return;
    // the plates of each differential are squeezed by the gas, the brake or the speed of the car, whichever asks for most. Gas and brake together use the center's own setting for left-foot braking; the lever lets the center go
    var v = Math.abs(s.dU || 0), gas = s.dRev ? brk : thr, br = s.dRev ? 0 : brk, k = 1 - Math.exp(-dt / A.lag), c = hb > A.lever ? 0 : gas > 0.05 && br > 0.05 ? A.center.both : lockOf(A.center, gas, br, v);
    s.dLc += (c * A.center.max - s.dLc) * k; s.dLf += (lockOf(A.front, gas, br, v) * A.front.max - s.dLf) * k; s.dLr += (lockOf(A.rear, gas, br, v) * A.rear.max - s.dLr) * k;
  }
  function map3(m, x) { return x < 0.5 ? m[0] + (m[1] - m[0]) * x * 2 : m[1] + (m[2] - m[1]) * (Math.min(x, 1) * 2 - 1); }
  /** share of its full torque a differential is locked to: gas, brake: at none, half and full pedal; speed: at 0, 25 and 50 m/s */
  function lockOf(P, gas, brk, v) { return Math.max(map3(P.gas, gas), map3(P.brake, brk), map3(P.speed, v / 50)); }
  /** a damper with two slopes each way: steep up to the knee (m/s), where its valves open, flatter beyond. P: { bl, bh, rl, rh } closing and opening, slow and fast (Ns/m) */
  function damper(P, knee, v) { var a = v < 0 ? -v : v, lo = v > 0 ? P.bl : P.rl, hi = v > 0 ? P.bh : P.rh, f = a < knee ? lo * a : lo * knee + hi * (a - knee); return v > 0 ? f : -f; }
  /** the two ends of the travel. last (m) before full bump a rubber that hardens with the square of how far it is pressed, k at full bump (N), with damping of its own; past that the metal stop. In the last out (m) of droop the opening damper gets up to grow times stiffer */
  function travelEnds(E, D, d, v, front) { var f = 0, p = d - (D.bump - E.last), q = -D.droop + E.out - d; if (p > 0) { var x = p / E.last; f = E.k * x * x * (v < 0 ? 1 - E.loss : 1) + (v > 0 ? E.c * Math.min(v, 8) * Math.min(1, x) : 0); } if (E.deep && d > E.deep.from) f += (v > 0 ? E.deep.c * Math.min(v, 8) : E.deep.back * v) * Math.min(1, (d - E.deep.from) / E.deep.zone);       /* deep: a bypass damper works harder the deeper it is pressed, closing (c) and opening (back) */ if (q > 0 && v < 0) f += (E.grow - 1) * Math.min(1, q / E.out) * damper(front ? D.damp.f : D.damp.r, D.damp.knee, v); return f; }
  /** a differential with ramps: drive torque spreads its rings and squeezes the plates. P: { pre: always on (Nm), pwr, cst: share of the torque under power and when the engine holds back } */
  function ramps(P, T) { return P.pre + (T > 0 ? P.pwr * T : -P.cst * T); }
  /** torque through a set of plates: against the difference in speed, never more than they are squeezed to, never more than brings both sides together */
  function plates(d, most, I, h) { return (d > 0 ? 1 : d < 0 ? -1 : 0) * Math.min(most, 0.9 * Math.abs(d) * I / (2 * h)); }
  /** driver and car together, for the game and for the bench tests */
  function vehDrive(s, u, v, r, steer, thr, brk, hb, gsurf, extraDrag, slU, slV, dt, free) {
    if (!s.dw) driftInit(s, u);
    vehDriver(s, s.dCfg, u, steer, thr, brk, hb, dt, free); vehStep(s, s.dCfg, u, v, r, s.dThr, s.dBrk, s.dHb, gsurf, extraDrag, slU, slV, dt);
  }
