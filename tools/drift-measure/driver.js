'use strict';
// Deterministic, human-limited drift test driver. MEASUREMENT ONLY.
//  * Sees only what a player sees: speed, the slide angle (nose vs travel direction), yaw rate, the gear/rpm
//    readout, and (course mode) where the car is on the road and what the road does ahead.
//  * Sees them through a reaction delay, and acts through a rate-limited wheel/pedal (analog bit 64 inputs,
//    quantized to what the Sim accepts: steering 31 steps, pedals 16 steps) or through keys.
//  * Never writes to the Sim. It returns an input word each tick, nothing else.
const PROFILES = {
  pro:     { delay: 0.12, steerRate: 4.0, pedalRate: 8, noise: 0 },   // fast hands, short reaction
  average: { delay: 0.20, steerRate: 2.5, pedalRate: 5, noise: 0 },
  novice:  { delay: 0.30, steerRate: 1.6, pedalRate: 3, noise: 0 },
};
const HZ = 120, clamp = (x, a, b) => x < a ? a : x > b ? b : x;

class Driver {
  // C: the core module; opt: {profile, dir, aT (rad), vT (m/s), init: 'power'|'handbrake'|'lift'|'feint'|'none',
  //      t0 (s of initiation), gains, keys:boolean}
  constructor(C, opt) {
    this.C = C; this.K = C.BITS; this.o = Object.assign({ profile: 'pro', dir: 1, aT: 0.6, vT: 24, init: 'power', t0: 0.3, keys: false }, opt || {});
    this.P = PROFILES[this.o.profile] || PROFILES.pro;
    this.g = Object.assign({ ff: 1.0, kp: 0.9, kd: 0.10, kt: 1.4, ks: 0.08, thBase: 0.62, rrRef: 0 }, this.o.gains || {});
    this.buf = []; this.nDelay = Math.round(this.P.delay * HZ);
    this.steerOut = 0; this.thrOut = 0; this.brkOut = 0; this.hb = false;
    this.dir = this.o.dir; this.aT = this.o.aT; this.t = 0; this.mode = 'approach'; this.events = [];
    this.recoverT = 0; this.rampFrom = null;
  }
  // what a player sees this instant
  perceive(s) {
    const u = s.u, v = s.v, sp = Math.hypot(u, v);
    return { sp, alpha: Math.atan2(-v, Math.max(Math.abs(u), 1)), r: s.r, gear: s.dGear || 1, rpm: s.dRpm || 0, lat: s.lat || 0 };
  }
  switchDir(d, aT) { if (d !== this.dir) { this.events.push({ t: this.t, ev: 'transition', to: d }); this.trT0 = this.t; } this.dir = d; if (aT !== undefined) this.aT = aT; }
  setTarget(aT, vT) { if (aT !== undefined) this.aT = aT; if (vT !== undefined) this.o.vT = vT; }
  // one controller tick -> input word
  step(s) {
    this.t += 1 / HZ; const K = this.K;
    this.buf.push(this.perceive(s)); if (this.buf.length > this.nDelay + 1) this.buf.shift();
    const p = this.buf[0];                       // the delayed picture
    const d = this.dir, a = d * p.alpha, rr = d * p.r;   // a>0: nose is turned into the corner relative to travel (a drift in the intended direction)
    let st = 0, th = 0, br = 0, hb = false;
    const o = this.o, g = this.g, tn = this.t - o.t0;
    if (o.init === 'none' || (tn < 0 && o.init !== 'power')) { /* approach: straight, accelerate to entry speed */ th = p.sp < o.vEntry ? 1 : 0.35; }
    if (o.init !== 'none' && tn < 0) { th = (o.vEntry && p.sp < o.vEntry) ? 1 : (o.vEntry ? 0.4 : 1); st = 0; this.mode = 'approach'; }
    else if (o.init !== 'none' && tn < (o.initLen || 0.45) && !this._done) {
      this.mode = 'initiate';
      if (o.init === 'power') { th = 1; st = tn < (o.steerIn || 0.3) ? 1 : 0.1; /* turn in hard, power over */ }
      else if (o.init === 'handbrake') { st = tn < 0.35 ? 0.9 : 0; th = tn < 0.3 ? 0.3 : 1; hb = tn < (o.hbTime || 0.22); }
      else if (o.init === 'lift') { st = tn < 0.30 ? 0.9 : 0; th = tn < 0.28 ? 0 : 1; }               // lift-off oversteer: stands in for a clutch-kick (the Sim has no clutch input)
      else if (o.init === 'feint') { st = tn < 0.25 ? -0.9 : (tn < 0.5 ? 0.9 : 0); th = tn < 0.45 ? 0.5 : 1; }   // scandinavian flick
    } else {
      this._done = true; this.mode = 'hold';
      const aErr = this.aT - a;
      // steering (normalized, + = turn into the corner): countersteer follows the slide angle, plus an angle loop and yaw-rate damping
      st = -g.ff * a + g.kp * aErr - g.kd * (rr - g.rrRef);
      // spin / over-rotation recovery: the player sees the nose swinging past the travel direction
      if (a > 1.15 || (a > 0.85 && rr > 1.2)) { st = -1; th = 0.0; this.mode = 'recover'; }
      else {
        // throttle: speed hold, and angle via throttle (more power = more rear slip = more angle)
        th = clamp(g.thBase + g.kt * aErr + g.ks * (o.vT - p.sp), g.thMin || 0, 1);
        if (p.sp < 8) { th = 1; }
        if (a < -0.25) { th = 0.2; st = clamp(st, -1, 1); this.mode = 'grip-recover'; }   // car pointing the wrong way: lift, align, regrip
      }
      if (o.brakeOn && p.sp > o.vT + 4) { br = clamp((p.sp - o.vT - 4) * 0.12, 0, 1); th = 0; }
    }
    st = clamp(st, -1, 1) * d;                    // back to world sign: + = steer right
    // actuators: rate-limited, quantized, optional hold time for keys
    const dt = 1 / HZ, sr = this.P.steerRate * dt, pr = this.P.pedalRate * dt;
    this.steerOut += clamp(st - this.steerOut, -sr, sr);
    this.thrOut += clamp(th - this.thrOut, -pr, pr);
    this.brkOut += clamp(br - this.brkOut, -pr, pr);
    this.hb = hb;
    this.last = { st: this.steerOut, th: this.thrOut, br: this.brkOut, hb, mode: this.mode };
    if (o.keys) {   // digital: steering key with a 5% dead-zone, throttle PWM at 12 Hz
      const sK = this.steerOut > 0.12 ? K.RIGHT : this.steerOut < -0.12 ? K.LEFT : 0;
      const ph = (this.t * 12) % 1, tK = this.thrOut > ph ? K.THR : 0, bK = this.brkOut > 0.5 ? K.BRK : 0;
      return tK | bK | sK | (hb ? K.HB : 0);
    }
    const aq = clamp(Math.round((this.steerOut + 1) * 15), 0, 30), tq = clamp(Math.round(this.thrOut * 15), 0, 15), bq = clamp(Math.round(this.brkOut * 15), 0, 15);
    return 64 | (aq << 7) | (tq << 12) | (bq << 16) | (hb ? K.HB : 0);
  }
}
module.exports = { Driver, PROFILES, HZ };
