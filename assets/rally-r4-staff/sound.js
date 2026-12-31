/* RALLY: SOUND. Taken out of the shared game code word for word (R3, tools/rally-integration/r3.mjs). */
/** the rally car's gearbox, on top of the game's own one. This text also runs in the audio thread, so it may use nothing but what it is handed */
window.TGKRallyGearbox = function (Gearbox, fs, TAU, rnd) {
  /* (V1.1 GEARBOX) the rally car's box. e: { up, r0, r1: revs before and after (this engine's own scale), d: s between gears, t: s already gone, gas, g: the new gear } */
  Gearbox.prototype.shift = function (e) { this.q = e; this.dog(e.up ? 0.30 : 0.36, 0); if (e.up) this.eng.cutFor(Math.max(0.005, e.d - e.t + 0.022), 0); };
  /* steel dogs meeting: the drum clicks over, the faces strike, bounce once and seat, and the casing answers. a: how hard, seat: 1 the gear going in, 0 the old one coming out */
  Gearbox.prototype.dog = function (a, seat) { if (!this.D) this.D = [[104, 0.030, 1.5], [233, 0.020, 1.25], [560, 0.012, 1.0], [1270, 0.0085, 0.95], [2480, 0.0055, 0.85], [4150, 0.0035, 0.6]].map(function (m) { var r = Math.exp(-1 / (fs * m[1])), th = TAU * m[0] / fs; return { a: 2 * r * Math.cos(th), b: -r * r, g: m[2] * Math.sin(th), y1: 0, y2: 0 }; }); this.H = this.H || []; var v = 0.88 + 0.24 * rnd(); a *= v; this.H.push({ t: 0, a: a, w: seat ? 0.0007 : 0.0004 }); if (seat) this.H.push({ t: -(0.0045 + 0.002 * rnd()), a: a * 0.55, w: 0.0005 }, { t: -(0.0115 + 0.003 * rnd()), a: a * 0.28, w: 0.0004 }); this.dl = fs * 0.25; };
  var TEETH = [0, 12, 13, 15, 16, 18, 20];
  /** r: revs on this engine's scale, rr: real revs, tq: load on the teeth 0..1, cut: spark off, blip: 0..1, als: anti-lag at work */
  Gearbox.prototype.seq = function (dt, r, thr, gear, rr, tq, cut, blip, als) { var e = this.eng, q = this.q, u, load = cut ? 0 : Math.max(thr, 0.9 * blip), rpm;
    e.selfPop = 0; this.ph = 0; this.gear = gear; this.rr = rr; this.tq += (tq - this.tq) * Math.min(1, dt / 0.02);
    if (q) { q.t += dt; u = Math.min(1, q.t / q.d);
      if (q.up) { rpm = q.t < q.d ? q.r0 + (q.r1 - q.r0) * 0.22 * u : q.r0 + (q.r1 - q.r0) * (0.22 + 0.78 * Math.min(1, (q.t - q.d) / 0.045)); load = q.t < q.d + 0.02 ? 0 : thr; }
      else { rpm = q.r0 + (q.r1 - q.r0) * (u < 1 ? Math.pow(u, 0.75) : 1) * (1 + 0.05 * u * Math.exp(-Math.max(0, q.t - q.d) / 0.03)); load = u < 1 ? 1 : q.t < q.d + 0.03 ? 0.7 : thr; e.bark = Math.max(e.bark, u < 1 ? 1.2 : 0); }
      if (q.t >= q.d && !q.in) { q.in = 1; this.dog(q.up ? 0.75 + 0.25 * q.gas : 1.0, 1); this.shT = 0; this.sh = q.up ? -0.012 * q.gas : 0.006; this.n = (this.n || 0) + 1;
        if (q.up) { e.bark = 1.1 * q.gas; if (q.gas > 0.5 && rr > 6000 && rnd() < 0.75) e.bang(0.45 + 0.4 * rnd()); } else if (rr > 3600 && rnd() < 0.85) this.pq = 0.02 + 0.03 * rnd(); }       /* fuel left over from the cut burns as the drive returns; after a blip sometimes, a moment later */
      if (q.t >= q.d + 0.05) this.q = null;
    } else rpm = this.rpm + (r - this.rpm) * Math.min(1, dt / 0.010);
    if (this.pq > 0) { this.pq -= dt; if (this.pq <= 0) e.bang(0.45 + 0.35 * rnd()); }
    /* anti-lag: fuel burning in the manifold after a lift. Dull, uneven, thinning out; never a regular beat */
    if (als && load < 0.1 && !q) { this.at = (this.at || 0) + dt; this.an = (this.an === undefined ? 0.05 : this.an) - dt; if (this.an <= 0) { e.bang((rnd() < 0.18 ? 0.65 + 0.3 * rnd() : 0.16 + 0.26 * rnd()) * (1 - 0.3 * Math.min(1, this.at / 2))); this.an = 0.05 - Math.log(1 - 0.97 * rnd()) * (0.10 + 0.16 * this.at); } } else { this.at = 0; this.an = 0.04 + 0.06 * rnd(); }
    this.shT += dt; this.rpm = rpm; e.rpm = Math.max(600, rpm * (1 + this.sh * Math.exp(-this.shT / 0.05) * Math.cos(TAU * 11 * this.shT))); e.load = load; if (this.tb) { this.tb.rpm = e.rpm; this.tb.load = q && q.up ? thr : Math.max(thr, als ? 0.35 : 0); } };
  Gearbox.prototype.loud = function (dt) { var q = this.q, w = q && !q.up && q.t < q.d + 0.05 ? 1.55 : 1; this.lo = this.lo || 1; this.lo += (w - this.lo) * Math.min(1, dt / (w > this.lo ? 0.007 : 0.11)); return this.lo; };
  Gearbox.prototype.seqTick = function () { var y = 0, i, j, m, F = 0, h, dt = 1 / fs, D = this.D;
    if (this.dl > 0) { this.dl--; for (i = this.H.length - 1; i >= 0; i--) { h = this.H[i]; h.t += dt; if (h.t >= 0) { if (h.t > h.w) this.H.splice(i, 1); else F += h.a * Math.sin(Math.PI * h.t / h.w) * (0.75 + 0.5 * rnd()); } }
      for (j = 0; j < D.length; j++) { m = D[j]; var z = m.a * m.y1 + m.b * m.y2 + F * m.g; m.y2 = m.y1; m.y1 = z; y += z; } y = y * 0.048; y = y / (1 + Math.abs(y) * 0.5); }
    /* straight-cut teeth: a whine at teeth x revs of the input shaft, so every gear has its own note; louder with the load on it, slightly uneven once a turn */
    var rv = (this.rr || 0) / 60; this.w1 = (this.w1 || 0) + rv * dt; if (this.w1 > 1) this.w1 -= 1; this.w2 = (this.w2 || 0) + rv * (TEETH[this.gear] || 14) * dt; if (this.w2 > 1) this.w2 -= 1; var a = 0.020 * Math.pow(Math.min(1, rv / 150), 1.3) * (0.22 + 0.78 * this.tq) * (this.q && !this.q.in ? 0.15 : 1) * (1 + 0.25 * Math.sin(TAU * this.w1)); this.wA = (this.wA || 0) + (a - (this.wA || 0)) * dt / 0.004;
    return y + this.wA * (Math.sin(TAU * this.w2) + 0.45 * Math.sin(TAU * 2 * this.w2 + 0.7) + 0.2 * Math.sin(TAU * 3 * this.w2 + 1.9)); };
  Gearbox.prototype.tq = 0;
};
/** what the sound needs to know about the box each frame. GX: the game's own values at this moment */
window.TGKRallyBox = function (GX) {
  'use strict';
  /* (V1.1 GEARBOX) what the sound needs to know about the box this frame. A change of gear is sent once, with the time it has already been under way */
  var BXS = { n: 0, g: 0, v: '', acc: null };
  function boxSound() { var V = window.__v11 || {}, s = GX.sim, on = V.box === true && s.gEv && s.phase === 'racing' && s.dRpm > 0, voice = V.voice === true ? 'outrider' : ''; if (voice !== BXS.v) { BXS.v = voice; var a9 = BXS.acc; try { GX.aud.setEngine(voice || GX.ENGMAP[a9 && a9.engine] || null); } catch (e) { } }
    if (!on) { BXS.n = s.gSt || 0; return null; } var ev = []; if ((s.gSt || 0) < BXS.n) BXS.n = 0; s.gEv.forEach(function (e) { if (e.n > BXS.n && s.tick - e.tick < 24) ev.push({ up: e.up, r0: e.r0, r1: e.r1, d: e.done || (e.up ? 0.033 : Math.max(0.05, Math.ceil((e.r1 - e.r0 - 300) / 225 + 0.5) / 120)), t: (s.tick - e.tick) / 120, gas: e.gas, g: e.to }); }); BXS.n = s.gSt || 0; var fin = (s.gN || 0) > BXS.g && !ev.length; BXS.g = s.gN || 0; window.__gbLog && ev.forEach(function (e) { window.__gbLog.push([s.tick, e.g, e.t]); });
    return { rpm: s.dRpm, ev: ev, fin: fin, tq: Math.min(1, Math.abs(s.dTax || 0) / 4500), cut: s.gPh === 1 ? 1 : 0, blip: s.gPh === 2 ? s.gBl || 0 : s.dHb > 0.1 && Math.abs(s.u) > 4 ? 0.45 : 0, als: s.dThr < 0.05 && s.dAlsOn && s.dAls < 2 && s.dRpm > 3500 ? 1 : 0 }; }
  return { boxSound: boxSound, parts: function (acc) { BXS.acc = acc; BXS.v = ''; } };
};
/** stones thrown up against the floor of the car, and the note of loose ground */
window.TGKRallyStones = function (ctx, bp, g, tireL) {
    var stB = null; function stoneHit(a, now) { try { if (!stB) { stB = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.05), ctx.sampleRate); var d9 = stB.getChannelData(0); for (var i9 = 0; i9 < d9.length; i9++) d9[i9] = (Math.random() * 2 - 1) * Math.exp(-i9 / d9.length * 9); } var n9 = ctx.createBufferSource(), f9 = bp(700 + Math.random() * 2600, 3), g9 = g(a); n9.buffer = stB; n9.connect(f9); f9.connect(g9); g9.connect(tireL); n9.start(now); n9.onended = function () { n9.disconnect(); f9.disconnect(); g9.disconnect(); }; } catch (e) { } }
    return { road: function () { return window.__rlOn && window.__rlSnd; }, hit: stoneHit };
};
/** the box as the audio thread gets it: revs on this engine's own scale, each change of gear once, and its state */
window.TGKRallyFeed = {
  revs: function (sq9, red, clamp, model) { sq9.ev.forEach(function (e) { var to = function (r) { return 850 + clamp((r - 1500) / 7500, 0, 1.03) * (red - 850); }; model.post({ gear: { up: e.up, r0: to(e.r0), r1: to(e.r1), d: e.d, t: e.t, gas: e.gas, g: e.g } }); }); if (sq9.fin) model.post({ gin: 1 }); return 850 + clamp((sq9.rpm - 1500) / 7500, 0, 1.03) * (red - 850); },
  state: function (sq9) { return sq9 ? [1, sq9.rpm, sq9.tq, sq9.cut, sq9.blip, sq9.als] : [0, 0, 0, 0, 0, 0]; }
};
