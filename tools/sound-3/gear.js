  /* (engines 3) The revs change DURING the shift, and the engine never goes silent. Up: the drive is pulled back while the revs fall to the next gear, then the first pulses as it returns burn late and
     deep, the short bark a dual-clutch or a quick automatic makes. A lift-style (manual) box closes the throttle and takes longer. Down: a rounded blip of throttle carries the revs up, a touch past the
     lower gear's speed, and the engine settles on the overrun. The blip does not work the turbo, so nothing vents on a downshift. */
  Gearbox.prototype.ctl = function (dt, wheelRpm, thr, gear) {
    var o = this.o, e = this.eng, lift = o.style === 'lift' && !this.race, load = thr, rpm, u, f;
    if (this.gear && gear !== this.gear && this.ph === 0) { this.ph = gear > this.gear ? 1 : 2; this.t = 0; this.from = this.rpm; this.dur = this.ph === 1 ? (lift ? (o.liftTime || 0.3) : (o.cutTime || 0.16)) : (o.blipTime || 0.24); }
    this.gear = gear;
    if (this.ph === 1) {
      this.t += dt; u = Math.min(1, this.t / this.dur); f = 1 - Math.pow(1 - u, 1.7); rpm = this.from + (wheelRpm - this.from) * f; load = lift ? thr * 0.06 : thr * (u < 0.75 ? 0.16 : 0.16 + 1.6 * (u - 0.75));
      if (u >= 1) { this.ph = 0; this.clunk(lift ? 0.22 : 0.3); this.shT = 0; this.sh = -(lift ? 0.006 : 0.009) * (0.4 + 0.6 * thr); if (thr > 0.3) e.bark = (lift ? 0.35 : 0.8) * thr * (o.bark === undefined ? 1 : o.bark); }
    } else if (this.ph === 2) {
      this.t += dt; u = Math.min(1, this.t / this.dur); f = u * u * (3 - 2 * u); rpm = this.from + (wheelRpm * 1.02 - this.from) * f; load = Math.max(thr, 0.5 * Math.pow(Math.sin(Math.PI * Math.min(1, u * 1.05)), 1.5));
      if (u >= 1) { this.ph = 0; this.clunk(0.2); this.shT = 0; this.sh = -0.005; }
    } else rpm = this.rpm + (wheelRpm - this.rpm) * Math.min(1, dt / 0.02);
    this.shT += dt; var shunt = this.sh * Math.exp(-this.shT / 0.09) * Math.cos(TAU * 8 * this.shT);       /* the driveline takes up: a small dip in the revs that settles at once */
    this.rpm = rpm; e.rpm = Math.max(600, rpm * (1 + shunt)); e.load = load; if (this.tb) { this.tb.rpm = e.rpm; this.tb.load = lift && this.ph === 1 ? 0 : thr; }       /* a flat shift keeps the throttle open, so the turbo stays on boost; only a real lift vents */
  };
