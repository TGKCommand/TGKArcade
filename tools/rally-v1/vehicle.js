  /* ============ THE SHARED VEHICLE ENGINE (V1) ============
     One set of equations for every car. It reads a specification (plain numbers about a physical car), the ground under each wheel and what the driver does with the steering, pedals and lever. It never asks which car or which game this is.
       vehDriver   the driver: turns keys, thumbs or a steering wheel into a front wheel angle and pedal positions. Optional assists live here and may only move those same controls. They never put a force on the car.
       vehStep     the car: suspension, tires, engine, driveline, brakes, body. No assist in here.
     Taken from the game's four-tire model, term for term. INTERIM marks what still stands in for physics that a later stage brings; it is data in the specification, and a specification without it skips it. */
  /** the driver's hands and feet: the same for every car. hand: how fast a key or thumb moves the steering, out and back (per second). lock: a key is all or nothing, so how far it turns the wheels falls with speed; a real steering wheel has no such limit */
  var DRIVER = Object.freeze({ hand: [9.5, 14], low: 0.60, high: 0.10, speed: 12, hbMore: 0.45, rack: 4.6, gasOn: 0.09, gasOff: 0.06, leverOff: 0.22, brakeOn: 0.05 });
  /** driver assists, the same for every car. hands: with no key held, a light hand on the wheel catches a slide and stops the wheel from running on. counter: aims the wheels when steering into a slide. gas: eases the throttle when the wheels spin. brake: eases the pedal when an axle is about to lock */
  var ASSIST = { on: Object.freeze({ hands: true, counter: true, gas: true, brake: true }), off: Object.freeze({ hands: false, counter: false, gas: false, brake: false }) };
  var ASSISTK = Object.freeze({ hb0: 0.05, hb1: 0.16, hK: 0.8, hR: 0.30, b0: 0.24, b1: 0.46, csK: 0.2, csB0: 0.14, csB1: 0.34, csV0: 20, csV1: 32, spin0: 0.18, spin1: 0.22, spinB: 1.65, spinW: 0.26, free: 4, spinMin: 0.32, lockF: 1.7, lockR: 1.1, lat: 0.8, lockW: 0.8, brakeMin: 0.15, brakeRate: 9 });
  function vehDriver(s, D, A, u, v, r, steer, thr, brk, hb, dt, free) {
    var K = ASSISTK, w = s.dw, au0 = Math.abs(u), beta0 = DM.atan2(v, Math.max(au0, 3)), ab = Math.abs(beta0), sp0 = Math.sqrt(u * u + v * v), direct = s.dDirect === true, i;
    /* feet and hand: a key is all or nothing, a foot is not */
    if (s.dThF === undefined) { s.dThF = thr; s.dHbF = 0; } s.dThF += (thr - s.dThF) * (1 - Math.exp(-dt / (thr > s.dThF ? DRIVER.gasOn : DRIVER.gasOff))); if (thr === 0 && s.dThF < 0.04) s.dThF = 0; s.dHbF = hb > s.dHbF ? hb : Math.max(hb, s.dHbF - dt / DRIVER.leverOff); thr = s.dThF; hb = s.dHbF;
    /* steering */
    var lim = DRIVER.low / (1 + DM.pow(au0 / DRIVER.speed, 1.5)) + DRIVER.high; if (direct) lim = D.steerLock; lim *= 1 + DRIVER.hbMore * clamp(hb, 0, 1);
    if (steer * v > 0) lim = Math.max(lim, Math.min(D.steerLock, ab * 1.05 + 0.12));       // steering into a slide, a key reaches as far as the way the car is going
    var deltaT = clamp(steer * lim, -D.steerLock, D.steerLock); if (A.counter && !direct && steer * v > 0 && au0 > K.csV0) { var cs5 = clamp(beta0 + K.csK * (DM.atan2(v + r * D.a1, au0) - beta0), -D.steerLock, D.steerLock) * Math.abs(steer); deltaT += (cs5 - deltaT) * smoothstep(K.csB0, K.csB1, ab) * smoothstep(K.csV0, K.csV1, au0); }
    /* no key held: the hands let the wheel run. What turns it then is the car's own steering torque. Almost stopped, the hands bring it back to the middle */
    var held = !free || direct || sp0 < K.free; s.dHold = held ? 1 : A.hands ? smoothstep(K.hb0, K.hb1, ab) : 0; s.dTgt = held ? deltaT : clamp(K.hK * beta0 - K.hR * r, -D.steerLock, D.steerLock); s.dRack = direct ? 30 : DRIVER.rack;
    /* throttle: how much faster the driven wheels turn than the road, against what the corner or the slide calls for */
    if (A.gas && thr > 0.02 && w) { var wAv = D.awd ? (w[0] + w[1] + w[2] + w[3]) / 4 : (w[2] + w[3]) / 2, sl = (Math.abs(wAv) * D.wheelR - sp0) / Math.max(sp0, 7), want = Math.max(Math.abs(steer), ab / 0.3); thr *= clamp(1 - (sl - (K.spin0 + K.spin1 * (want < 1 ? want : 1) + K.spinB * smoothstep(K.b0 - 0.05, K.b1, ab) * Math.min(1.2, Math.abs(DM.sin(beta0) / Math.max(0.5, DM.cos(beta0)))))) / K.spinW, K.spinMin, 1); }
    /* (with an anti-lock unit fitted there is nothing to ease) brake: one foot on one pedal, eased for whichever axle is nearer to locking */
    var bT = 1; if (A.brake && !D.abs && brk > 0.02 && s.dSr) { var pk = s.dSp || [1, 1, 1, 1], sF = -(s.dSr[0] / pk[0] + s.dSr[1] / pk[1]) / 2 / D.tireF.kP, sR = -(s.dSr[2] / pk[2] + s.dSr[3] / pk[3]) / 2 / D.tireR.kP, sy = (s.dSaF[0] / pk[0] + s.dSaF[1] / pk[1]) / 2 / D.tireF.aP, tF = K.lockF * (1 - K.lat * Math.min(1, sy * sy)); bT = clamp(1 - Math.max(sF - tF, sR - K.lockR) / K.lockW, K.brakeMin, 1); }
    if (s.dBrT === undefined || brk < 0.02) s.dBrT = 1; s.dBrT += clamp(bT - s.dBrT, -K.brakeRate * 2 * dt, K.brakeRate * dt); brk *= s.dBrT;
    s.dThr = thr; s.dBrk = brk; s.dHb = hb;
  }
  /** one tick of the car. u forward, v sideways, r yaw rate; thr, brk, hb: pedals and lever, 0..1; s.dTgt, s.dHold: where the hands want the front wheels and how firmly they hold them (1 firm, 0 let go); gsurf: grip of the ground (1 = the specification's own); slU, slV: gravity along the slope. Writes s.dU, s.dV, s.dR */
  function vehStep(s, D, u, v, r, thr, brk, hb, gsurf, extraDrag, slU, slV, dt) {
    if (!s.dw || !(s.sZ + s.sTh + s.sPh + s.dw[0] + s.dw[1] + s.dw[2] + s.dw[3] + s.dAxN + s.dAyN === s.sZ + s.sTh + s.sPh + s.dw[0] + s.dw[1] + s.dw[2] + s.dw[3] + s.dAxN + s.dAyN) || Math.abs(s.dw[2]) > 1e4) driftInit(s, u);
    var L = D.a1 + D.a2, hT = D.track / 2, n = 4, h = dt / n, w = s.dw, k, i, Q = D.interim, beta0 = DM.atan2(v, Math.max(Math.abs(u), 3)), ab0 = Math.abs(beta0), sp0 = Math.sqrt(u * u + v * v), awd = D.awd;
    // --- steering: held by the hands, or turned by the front tires. Side force acts behind the steering axis (caster, and the tire's own trail), so a tire pushed sideways turns itself toward the way it is going. The torque fades as the tire lets go
    s.dDel = clamp((s.dDel || 0) + s.dHold * clamp(s.dTgt - (s.dDel || 0), -s.dRack * dt, s.dRack * dt) + (1 - s.dHold) * clamp((s.dMzS || 0) / D.steer.damp, -s.dRack, s.dRack) * dt, -D.steerLock, D.steerLock);
    var delta = s.dDel, cd = DM.cos(delta), sd = DM.sin(delta), mzs = 0, TO = s.dTo || (s.dTo = {}), BL = s.dBl || (s.dBl = {}); if (!s.dSx) { s.dSx = [0, 0, 0, 0]; s.dSp = [1, 1, 1, 1]; s.dRh = [0, 0, 0, 0]; s.dPl = [0, 0, 0, 0]; }
    vehLag(s, D, thr, brk, hb, dt); carUnits(s, D, u, brk, thr, dt); brakeLines(D.brakes, brk, hb, BL);
    var dnf = 0.5 * 1.2 * D.downCl * sp0 * sp0, dnf0 = dnf, aeroX = 0, ckIn = s.dRigOn === true && ((s.dClQ || 0) >= 8 || s.dNeut === true), clutch = (hb > 0.1 && !awd) || ckIn;
    // --- gearbox: by road speed, or the driver's own gear on a rig; a short torque cut on each shift ---
    if (thr > 0.02 || brk < 0.02 || s.dBoth === true) s.dRev = false; else if (u < 0.6 && Math.abs(v) < 2) s.dRev = true;
    var G = s.dRev ? -D.reverse * D.final : D.gears[s.dGear - 1] * D.final, roadRpm = Math.abs(u) / D.wheelR * Math.abs(G) * 9.549297;
    if (!s.dRev) {
      if (s.dRigOn === true && s.dGearSel > 0 && s.dGearSel < 7) { var gM = Math.min(s.dGearSel, D.gears.length); if (gM !== s.dGear) { s.dGear = gM; s.dShift = D.shiftTime; } }
      if (s.dShift > 0) s.dShift -= dt;
      else if (s.dRigOn === true && s.dGearSel > 0) { }
      else if (roadRpm > D.shiftUp && s.dGear < D.gears.length) { s.dGear++; s.dShift = D.shiftTime; }
      else if (roadRpm < D.shiftDown * (D.gears[s.dGear - 1] / D.gears[Math.max(0, s.dGear - 2)]) * 1.0 && s.dGear > 1 && roadRpm * D.gears[s.dGear - 2] / D.gears[s.dGear - 1] < D.shiftUp * 0.93) { s.dGear--; s.dShift = D.shiftTime; }
      G = D.gears[s.dGear - 1] * D.final;
    }
    // the engine's own inertia, felt at the wheels it drives
    var IrF = awd ? D.wheelI + D.engineI * G * G / 4 * (1 - 0.5 * s.dCc) : D.wheelI, Ir = (clutch || s.dEr > 0) ? D.wheelI : awd ? D.wheelI + D.engineI * G * G / 4 * s.dCc : D.wheelI + D.engineI * G * G / 2, W = D.mass * 9.81, Fzf0 = W * D.a2 / L / 2, Fzr0 = W * D.a1 / L / 2, mov, sp, dnF = dnf * D.downFront / 2, dnR = dnf * (1 - D.downFront) / 2, zLo = D.heave ? D.heave[0] : -0.12, zHi = D.heave ? D.heave[1] : 0.12;
    var X = [D.a1, D.a1, -D.a2, -D.a2], Y = [hT, -hT, hT, -hT], axN = 0, ayN = 0;
    for (k = 0; k < n; k++) {
      // --- aero that follows ride height, for a car whose specification has it ---
      if (D.aero) { var Ae = D.aero, qCL = 0.5 * 1.2 * D.downCl * sp0 * sp0, qRef = 0.5 * 1.2 * D.downCl * Ae.vRef * Ae.vRef, hfR = -qRef * D.downFront / 2 / D.kF, hrR = -qRef * (1 - D.downFront) / 2 / D.kR;
        var hfA = (s.sZ - s.sTh * D.a1) - (s.sG[0] + s.sG[1]) / 2, hrA = (s.sZ + s.sTh * D.a2) - (s.sG[2] + s.sG[3]) / 2, aFt = clamp(1 + Ae.kF * (hfR - hfA), Ae.lo, Ae.hi), aRt = clamp(1 + Ae.kR * (hrR - hrA), Ae.lo, Ae.hi), kAe = 1 - Math.exp(-h / Ae.tau), aF, aR;
        if (s.aeF === undefined) { s.aeF = aFt; s.aeR = aRt; } else { s.aeF += (aFt - s.aeF) * kAe; s.aeR += (aRt - s.aeR) * kAe; } aF = s.aeF; aR = s.aeR;
        dnF = qCL * D.downFront * aF / 2; dnR = qCL * (1 - D.downFront) * aR / 2; dnf = 2 * dnF + 2 * dnR; aeroX = dnf0 > 1 ? CAR.drag * sp0 * sp0 * Ae.dragK * (dnf / dnf0 - 1) : 0; }
      // --- suspension: each corner's spring and damper is worked by the gap between its own wheel and the body above it. The four forces are the tire loads, and they move the body in heave, pitch and roll ---
      var Fz = [0, 0, 0, 0], FX = 0, FY = 0, MZ = 0, Fxw = [0, 0, 0, 0], dF = [0, 0, 0, 0], sG = s.sG, c;
      for (c = 0; c < 4; c++) { var hc = s.sZ - s.sTh * X[c] + s.sPh * Y[c], dc = clamp(sG[c] - hc, -D.droop - 0.04, D.bump + 0.035), dv2 = (dc - s.sDp[c]) / h, fr2 = c < 2; if (k === 0 && !s.sInit) dv2 = 0; s.sDp[c] = dc;
        var fS = (fr2 ? D.kF : D.kR) * dc + (fr2 ? D.cF : D.cR) * (D.susp ? (dv2 > 0 ? D.susp.bump : D.susp.reb) : 1) * clamp(dv2, -3, 3); if (dc > D.bump) fS += (fr2 ? D.kF : D.kR) * D.bumpK * (dc - D.bump);
        dF[c] = fS; s.sD[c] = dc; }
      var ar = D.arbF * (s.sD[0] - s.sD[1]); dF[0] += ar; dF[1] -= ar; ar = D.arbR * (s.sD[2] - s.sD[3]); dF[2] += ar; dF[3] -= ar; s.sInit = 1;
      for (c = 0; c < 4; c++) { var f0 = (c < 2 ? Fzf0 : Fzr0), fU = D.unsprung * 9.81, air = s.sD[c] < -D.droop; if (dF[c] < -(f0 - fU) || air) dF[c] = -(f0 - fU); Fz[c] = air ? 0 : Math.min(f0 + dF[c], f0 * 3.5 + (c < 2 ? dnF : dnR)); if (air) dF[c] = -f0; else if (dF[c] > f0 * 2.5) dF[c] = f0 * 2.5; s.sC[c] = air ? 0 : 1; }
      var gFr = 0, rArm = D.cgH;
      if (D.susp) { var Sp = D.susp, aX = s.dAxN, aY = s.dAyN, gB = aX < 0 ? Sp.ad : Sp.as, Tgf = D.mass * (D.a2 / L) * aY * Sp.rcF / D.track, Tgr = D.mass * (D.a1 / L) * aY * Sp.rcR / D.track, Gp = -D.mass * aX * D.cgH / L * gB;       // load that goes through the links
        gFr = gB; rArm = D.cgH - (Sp.rcF * (D.a2 / L) + Sp.rcR * (D.a1 / L));
        if (!air4(Fz)) { Fz[0] += Gp / 2 - Tgf; Fz[1] += Gp / 2 + Tgf; Fz[2] += -Gp / 2 - Tgr; Fz[3] += -Gp / 2 + Tgr; for (c = 0; c < 4; c++) if (Fz[c] < 0) Fz[c] = 0; } }
      var zdd = (dF[0] + dF[1] + dF[2] + dF[3] - dnf) / D.mass - (s.dAv || 0), thdd = (-(X[0] * (dF[0] + dF[1]) + X[2] * (dF[2] + dF[3])) - D.mass * s.dAxN * D.cgH * (1 - gFr) + D.a1 * dnF * 2 - D.a2 * dnR * 2) / D.iPitch, phdd = (Y[0] * (dF[0] + dF[2]) + Y[1] * (dF[1] + dF[3]) + D.mass * s.dAyN * rArm) / D.iRoll;
      s.sZv = clamp(s.sZv + zdd * h, -3, 3); s.sZ = clamp(s.sZ + s.sZv * h, zLo, zHi); s.sThv = clamp(s.sThv + thdd * h, -4, 4); s.sTh = clamp(s.sTh + s.sThv * h, -0.07, 0.07); s.sPhv = clamp(s.sPhv + phdd * h, -4, 4); s.sPh = clamp(s.sPh + s.sPhv * h, -0.09, 0.09);
      // --- tires: slip along and across share one budget of grip ---
      sp = Math.sqrt(u * u + v * v); mov = clamp(sp / 2.5, 0, 1);
      for (i = 0; i < 4; i++) {
        var fz = Fz[i] > 0 ? Fz[i] : 0, vx = u - r * Y[i], vy = v + r * X[i], vxw = vx, vyw = vy, front = i < 2;
        if (front) { vxw = vx * cd + vy * sd; vyw = -vx * sd + vy * cd; }
        // slip, with the lag of a tire that has to roll before its force has built up
        var T = front ? D.tireF : D.tireR, S = s.dGr ? s.dGr[i] : GROUND.asphalt, den = Math.max(Math.abs(vxw), 3), srRaw = (w[i] * D.wheelR - vxw) / den, saRaw = DM.atan2(vyw, den), sr = s.dSx[i] + (srRaw - s.dSx[i]) * Math.min(1, den * h / T.lagX), saf = s.dSaF[i] + (saRaw - s.dSaF[i]) * Math.min(1, den * h / T.lagY), sa = D.toe ? saf - D.toe * s.sD[i] * (i % 2 ? -1 : 1) * (front ? 1 : -0.5) : saf; s.dSaF[i] = saf; s.dSx[i] = sr;
        var lk = gsurf * (s.dMuW ? s.dMuW[i] : 1), H = T.heat, vs = den * Math.sqrt(srRaw * srRaw + saRaw * saRaw);
        if (H) { if (!s.tT) s.tT = [H.t0, H.t0, H.t0, H.t0]; var dTm = (s.tT[i] - H.tOpt) / H.tW, dGm = H.cam + (1 - H.gain) * (-s.sPh * (Y[i] > 0 ? 1 : -1)) * 57.29578 - H.gOpt; lk *= Math.max(H.lo, 1 - H.kT * dTm * dTm) * Math.max(0.9, 1 - H.kG * dGm * dGm); }
        tireForce(T, S, fz, sr, sa, vs, lk, TO); var F = TO.f, sl2 = Math.sqrt(sr * sr + sa * sa);
        if (H) { var Tn = s.tT[i] + h * (H.kh * F * den * sl2 - H.kc * (1 + sp / H.vC) * (s.tT[i] - H.tA)) / H.C; s.tT[i] = Tn < H.tA ? H.tA : Tn > 160 ? 160 : Tn; }
        var fxw = sl2 > 1e-9 ? F * sr / sl2 : 0, fyw = sl2 > 1e-9 ? -F * sa / sl2 * mov : 0, fx = fxw, fy = fyw;       // the force points against the way the contact patch slides over the ground
        if (front) { fx = fxw * cd - fyw * sd; fy = fxw * sd + fyw * cd; }
        if (front) mzs -= fyw * (TO.trail + D.steer.caster);
        if (fz > 0) { var vq = Math.sqrt(vx * vx + vy * vy), fd = (T.roll + (s.dDrW ? s.dDrW[i] : 0) / 9.81) * fz * clamp(vq, 0, 1); if (vq > 1e-6) { fx -= fd * vx / vq; fy -= fd * vy / vq; } }       // rolling resistance and soft ground hold back this wheel, at its own contact patch
        if (s.dWat && s.dWat[i] > 0.01) { var wdp = s.dWat[i] < 0.9 ? s.dWat[i] : 0.9, vq2 = vx * vx + vy * vy, pl = 1 - 0.5 * smoothstep(10, 28, Math.sqrt(vq2)) * (1 - smoothstep(0.1, 0.3, wdp)), fwt = (250 * 0.22 * (wdp < 0.6 ? wdp : 0.6) * pl + (wdp > 0.3 ? 250 * 0.5 * (wdp - 0.3) : 0)) * vq2; if (fwt > 6000) fwt = 6000; if (vq2 > 1e-6) { var vqw = Math.sqrt(vq2); fx -= fwt * vx / vqw; fy -= fwt * vy / vqw; } }       // and so does standing water
        s.dSr[i] = sr; FX += fx; FY += fy; MZ += X[i] * fy - Y[i] * fx; Fxw[i] = fxw; if (k === n - 1 && s.dDrW) { s.dFxB[i] = fx; s.dFyB[i] = fy; }
        if (k === n - 1) { s.dSa[i] = sa; s.dUse[i] = fz > 1 && TO.cap > 1 ? Math.min(1.5, F / TO.cap) : 0; s.dFz[i] = fz; s.dSp[i] = S.spread; s.dRh[i] = TO.rho; s.dPl[i] = TO.pl; }
      }
      // --- body ---
      var ax = FX / D.mass, ay = FY / D.mass;
      if (Math.abs(u) > 0.05) ax -= (u > 0 ? 1 : -1) * (CAR.drag * u * u + extraDrag + aeroX);
      var du = ax + v * r - slU, dv = ay - u * r - slV, dr = MZ / (D.mass * D.izK), low = clamp(1 - sp / 3, 0, 1);
      dv -= v * low * 9; dr -= r * low * 5;       // (standstill only)
      // --- engine ---
      var wAv = awd ? ((w[0] + w[1]) * (2 - s.dCc) + (w[2] + w[3]) * s.dCc) / 4 : (w[2] + w[3]) / 2, rpm = Math.max(D.rpmIdle, Math.abs(wAv * G) * 9.549297), Te = 0, Tck = 0;
      if (s.dRigOn === true) {       // clutch pedal: out, the engine revs freely; coming up, it slips the difference into the wheels, then locks
        if (ckIn) { if (!(s.dEr > 0)) s.dEr = rpm; var tgtE = thr > 0.02 ? D.rpmIdle + (D.rpmLimit - D.rpmIdle) * thr : D.rpmIdle; s.dEr += clamp(tgtE - s.dEr, -4000 * h, 12000 * h); }
        else if (s.dEr > 0) { if (s.dEr > rpm + 30) { Tck = Math.min(450 * clamp(1 - (s.dClQ || 0) / 8, 0, 1), 0.6 * (s.dEr - rpm)); s.dEr -= Tck / D.engineI * 9.549297 * h; if (s.dEr <= rpm) s.dEr = 0; } else s.dEr = 0; } }
      if (s.dRev) Te = dTorque(rpm, D) * brk * 0.55 * (u > -9 ? 1 : 0);
      else if (s.dShift > 0 || clutch) Te = 0;
      else if (thr > 0.02) { Te = dTorque(rpm, D) * (D.pwr || 1) * thr * clamp((D.rpmLimit + 250 - rpm) / 250, 0, 1); if (D.turbo) Te *= 0.45 + 0.55 * s.dBst; if (D.tcs) Te *= s.dTq; }
      else Te = -D.engineBrake * rpm / D.rpmLimit;
      // --- differentials ---
      var Tax = (Te + Tck) * G * D.eff, Tl;
      if (D.lsd) { var Lk = D.lsd, dwr = w[2] - w[3], Tlk = Math.min(Lk.max, Lk.pre + (Tax > 0 ? Lk.pwr * Tax : -Lk.cst * Tax)), Tst = 0.9 * Math.abs(dwr) * Ir / (2 * h); if (Lk.tau) { if (!(s.dLkS >= 0)) s.dLkS = Tlk; s.dLkS += (Tlk - s.dLkS) * Math.min(1, h / (Tlk > s.dLkS ? Lk.tauUp : Lk.tau)); Tlk = s.dLkS; } Tl = (dwr > 0 ? 1 : dwr < 0 ? -1 : 0) * Math.min(Tlk, Tst); }
      else Tl = 0;
      var TaxF = 0, TaxR = Tax, TlF = 0; if (awd) { var cc = s.dCc, Tcc = clutch ? 0 : clamp(awd.c * cc * ((w[2] + w[3]) - (w[0] + w[1])) / 2, -awd.max * cc, awd.max * cc), fA = awd.f;
        if (Q) {       /* INTERIM until stage 3 brings three real differentials: engine braking, center split and handbrake by rule */
          if (Tax < 0) { fA = Q.fb; Tax = Math.max(Tax, -Q.ebMax * (1 - 0.35 * smoothstep(24, 42, sp))) * (0.25 + 0.75 * s.dEb) * (1 - 0.45 * smoothstep(0.35, 1.3, s.dOv)) * (1 - 0.6 * clamp(brk, 0, 1)) * (1 - 0.65 * smoothstep(0.32, 0.65, ab0)); }
          else fA += Q.fs * smoothstep(0.65, 1.0, ab0) - Q.fr * smoothstep(Q.s0, Q.s1, ab0) * smoothstep(0.05, 0.60, thr);
          if (hb > 0.05) fA += (0.85 - fA) * (1 - cc); }
        TaxF = Tax * fA + Tcc; TaxR = Tax - TaxF; TlF = clamp(awd.d * (w[0] - w[1]), -awd.dm, awd.dm); }
      for (i = 0; i < 4; i++) {
        var rear = i >= 2, I = rear ? Ir : IrF, Td = rear ? TaxR / 2 + (i === 2 ? -Tl : Tl) : TaxF / 2 + (i === 0 ? -TlF : TlF), wn = w[i] + h * (Td - Fxw[i] * D.wheelR) / I, tbi = s.dRev ? (rear ? BL.h : 0) : (rear ? BL.r : BL.f) * (D.abs ? s.dAb[i] : 1) + (rear ? BL.h : 0);       // the lever works past the anti-lock unit, on its own line
        var db = h * tbi / I;
        if (db > 0) { if (Math.abs(wn) <= db) wn = 0; else wn -= (wn > 0 ? 1 : -1) * db; }
        w[i] = wn;
      }
      u += du * h; v += dv * h; r += dr * h;
      s.dAxF += (ax - s.dAxF) * Math.min(1, h / D.suspTau); s.dAyF += (ay - s.dAyF) * Math.min(1, h / D.suspTau); axN = ax; ayN = ay; s.dRpm = rpm; s.dAxN = clamp(s.dAxN + (ax - s.dAxN) * Math.min(1, h / 0.02), -40, 40); s.dAyN = clamp(s.dAyN + (ay - s.dAyN) * Math.min(1, h / 0.02), -40, 40);
    }
    s.dU = u; s.dV = v; s.dR = r; s.dAxNow = axN; s.dAyNow = ayN; s.dDelta = delta; s.dBeta = DM.atan2(v, Math.max(Math.abs(u), 3)); s.dSlipR = (s.dSa[2] + s.dSa[3]) / 2; s.dThr = thr; s.dHb = hb; s.dBrk = brk; s.dMzS = mzs / n;       // (steering torque, Nm at the front wheels: what a steering wheel will one day push back with)
  }
  /** once a tick: what takes time in the engine and driveline. Turbo; the center coupling (INTERIM rules when the specification has them, otherwise simply engaged) */
  function vehLag(s, D, thr, brk, hb, dt) {
    if (s.dCc === undefined) { s.dCc = 1; if (s.dBst === undefined) s.dBst = 0.6; } var rp = s.dRpm || 1200, Q = D.interim;
    if (D.turbo) { var T = D.turbo, bt = thr > 0.05 ? thr * smoothstep(T.r0, T.r1, rp) : T.off, bs = 1 - Math.exp(-dt / (bt > s.dBst ? T.up : T.down)); s.dBst += (Math.max(T.min, bt) - s.dBst) * bs; }
    if (!Q) return;
    s.dEb = (s.dEb || 0) + ((thr > 0.05 ? 0 : 1) - (s.dEb || 0)) * (1 - Math.exp(-dt / (thr > 0.05 ? 0.05 : 0.13))); s.dOv = thr > 0.05 ? Math.max(0, (s.dOv || 0) - 4 * dt) : Math.min(3, (s.dOv || 0) + dt);
    var ab = Math.abs(s.dBeta || 0), ct = hb > 0.05 ? 0 : thr > 0.05 ? (0.55 + 0.45 * thr) * (1 - Q.ccOpen * smoothstep(Q.s0, Q.s1, ab)) : brk > 0.05 ? 0.15 : 0.05; s.dCc += (ct - s.dCc) * (1 - Math.exp(-dt / (ct < s.dCc ? (hb > 0.05 ? 0.035 : 0.09) : (hb > 0 ? 0.20 : 0.10 + (Q.ccBack - 0.10) * smoothstep(Q.s0, Q.s1, ab)))));
  }
  /** driver and car together, for the game and for the bench tests */
  function vehDrive(s, u, v, r, steer, thr, brk, hb, gsurf, extraDrag, slU, slV, dt, free) {
    var D = s.dCfg, A = s.assist || (s.dDirect === true ? ASSIST.off : ASSIST.on); if (!s.dw) driftInit(s, u);
    vehDriver(s, D, A, u, v, r, steer, thr, brk, hb, dt, free); vehStep(s, D, u, v, r, s.dThr, s.dBrk, s.dHb, gsurf, extraDrag, slU, slV, dt);
  }
