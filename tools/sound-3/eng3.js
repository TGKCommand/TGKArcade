  /* (engines 3, 2026-12-24) The engine as a set of exhaust pulses rather than one repeating wave. Each cylinder opens its exhaust valve at its own real crank angle and lets out a burst of gas:
     a steep pressure front (the blowdown), then the rest pushed out by the piston, with turbulence riding on it. No two bursts are the same size, quite evenly timed or carry the same turbulence.
     Each bank of cylinders goes to its own pipe (eA, eB); what the pipe and muffler do to it is a measured exhaust response, applied outside this class (see EXIR). tick() returns what is heard
     from the engine bay: the air rushing into the intake and the valve gear.
     cfg: fire[] (each firing's place in the 720-degree cycle, 0..1, in firing order), bank[], red, rise (s, how steep the front is), blow (s, how long the blowdown lasts), turb (gas noise),
          cyc (cycle-to-cycle size), jit (timing, as a share of the cycle), lpOn / lpOff (Hz, how open the exhaust sounds on and off the throttle), pipe (m), refl, intake [Hz, q, level], mech */
  function Engine(cfg) {
    var n = cfg.fire.length, i; this.cfg = cfg; this.n = n; this.x = 0; this.rpm = 900; this.load = 0; this.ld = new LP(35); this.C = []; this.eA = 0; this.eB = 0;
    for (i = 0; i < n; i++) this.C.push({ at: cfg.fire[i], b: cfg.bank ? cfg.bank[i] : 0, a: 1 + (rnd() - 0.5) * (cfg.uneven || 0.10), A: 1, j: 0, d: 0, t: 9, prev: 0, ti: 9, tu: 1 });
    var two = this.two = !!cfg.bank, D = Math.max(4, Math.round(2 * (cfg.pipe || 1.1) / 480 * fs)); this.P = [0, 1].map(function (b) { var len = Math.round(D * (b ? 1.06 : 1)); return { y: new Float32Array(len), n: len, i: 0, r: new LP(1500), f0: 0, l1: new LP(4000), l2: new LP(4000), dc: 0, dx: 0, nl: new LP(5200), nh: new LP(700), nh2: new LP(700), bd: new LP(420) }; });
    this.inR = new SVF(); this.inR2 = new SVF(); this.inN = new LP(2600); this.inH = new LP(260); this.mk = [[2350, 0.0016, 1], [3900, 0.0011, 0.9], [6100, 0.0007, 0.7]].map(function (m) { var r = Math.exp(-1 / (fs * m[1])), th = TAU * m[0] / fs; return { a: 2 * r * Math.cos(th), b: -r * r, g: m[2] * Math.sin(th), y1: 0, y2: 0 }; });
    this.wob = new LP(2.2); this.wob2 = new LP(9); this.popQ = 0; this.popN = 1; this.popA = 0; this.popB = 0; this.cutT = 0; this.bark = 0; this.burble = cfg.burble === undefined ? 1 : cfg.burble; this.lastBurn = 1; this.K = 0; this.kc = 0;
  }
  /** unburnt fuel lighting in the hot exhaust: a pressure spike in one of the pipes, so the crack is shaped by the same exhaust as the engine note */
  Engine.prototype.bang = function (a) { this.popA = Math.max(this.popA, a || 1); this.popN = Math.round(fs * (0.0009 + 0.0009 * rnd())); this.popQ = this.popN; this.popB = this.two && rnd() < 0.5 ? 1 : 0; };
  /** ignition cut for a gear change (seconds): the cylinders keep pumping air but nothing burns */
  Engine.prototype.cutFor = function (sec, popP) { this.cutT = Math.max(this.cutT, sec); this.cutPop = popP; };
  Engine.prototype.tick = function () {
    var cfg = this.cfg, C = this.C, n = this.n, dt = 1 / fs, i, c, P = this.P, rpm = this.rpm, load = this.ld.p(this.load), nz = rnd() * 2 - 1, nz2 = rnd() * 2 - 1, cutting = this.cutT > 0, ru = Math.min(1.1, rpm / cfg.red);
    if (cutting) { this.cutT -= dt; if (this.cutT <= 0 && rnd() < (this.cutPop !== undefined ? this.cutPop : (cfg.popOnShift === undefined ? 0.7 : cfg.popOnShift)) * (this.selfPop === 0 ? 0 : 1)) this.bang(0.7 + rnd() * 0.5); }
    var over = (!cutting && load < 0.12 && rpm > 2600) ? this.burble * clamp01((rpm - 2600) / 2500) : 0;
    this.x += rpm * (1 + this.wob2.p(nz) * 0.05) / 120 * dt; if (this.x >= 1) this.x -= 1;
    this.bark *= 1 - dt / 0.055; var burn = (cutting ? 0.10 : 0.30 + 0.70 * Math.pow(load, 0.85)) * (1 + 0.55 * this.bark), push = 0.10 + 0.22 * ru, cyc = 120 / Math.max(300, rpm), dur = 0.27 * cyc, blow = cfg.blow * (1 + 0.9 * this.bark), FA = 0, FB = 0, NA = 0, NB = 0, inF = 0, tick = 0, f;
    for (i = 0; i < n; i++) {
      c = C[i]; var p = this.x - c.at - c.j; p -= Math.floor(p);
      if (p < 0.5 && c.p > 0.5) {       /* this cylinder's exhaust valve opens: a new burst, never quite like the last */
        c.t = p * cyc; var g1 = rnd() + rnd() + rnd() - 1.5, mis = rnd() < (cfg.misfire || 0) * (1.6 - load) ? 0.2 : 1; c.A = Math.max(0.1, c.a * mis * (1 + g1 * (cfg.cyc || 0.07) * (1 + 1.6 * (1 - load)))); c.tu = 0.65 + 0.7 * rnd(); c.jn = (rnd() + rnd() - 1) * (cfg.jit || 0.001) * (0.6 + 1.6 * (1 - load)); tick += (rnd() - 0.5) * 2.2;
        if (over > 0 && this.selfPop !== 0 && rnd() < 0.035 * over) this.bang(0.25 + rnd() * 0.55); }
      if (p > 0.6 && c.jn !== undefined) { c.j = c.jn; c.jn = undefined; } c.p = p;
      if (c.t < dur) { var t = c.t, r = t / cfg.rise, fr = 1 - Math.exp(-r * r), bl = fr * Math.exp(-t / blow) * burn, pu = Math.sin(Math.PI * t / dur) * push * fr; f = (bl + pu) * c.A; c.t += dt; if (c.b) { FB += f; NB += f * c.tu; } else { FA += f; NA += f * c.tu; } }
      var q = p - 0.42; if (q > 0 && q < 0.25) inF += Math.sin(Math.PI * q / 0.25);       /* the same cylinder breathing in, later in its cycle */
    }
    if (--this.kc <= 0) { this.kc = 24; var lc = (cfg.lpOff + (cfg.lpOn - cfg.lpOff) * Math.pow(load, 0.7)) * (0.72 + 0.28 * ru), al = TAU * lc / fs / (TAU * lc / fs + 1); P[0].l1.a = P[0].l2.a = P[1].l1.a = P[1].l2.a = al; }
    var pop = 0; if (this.popQ > 0) { var u = 1 - this.popQ / this.popN; pop = Math.sin(Math.PI * u) * (0.55 + 0.9 * (rnd() - 0.5)) * this.popA * 3.2; if (--this.popQ === 0) this.popA = 0; }
    var lv = (0.60 + 0.40 * Math.pow(load, 1.15)) * (0.62 + 0.38 * ru) * (1 + this.wob.p(nz2) * 2.2) * (1 + 2.0 * Math.exp(-Math.max(0, rpm - 850) / 600)), der = cfg.edge === undefined ? 0.62 : cfg.edge, nb = this.two ? 2 : 1, oA = 0, oB = 0;
    for (i = 0; i < nb; i++) { var pp = P[i], F = i ? FB : FA, w = i ? nz2 : nz, tn = pp.nl.p(w); tn -= pp.nh.p(tn); tn -= pp.nh2.p(tn); if (pop && i === this.popB) F += pop;
      var v = (F - pp.f0) * fs * 0.00042 * der + F * (1 - der) * 0.5 + tn * (i ? NB : NA) * cfg.turb * (0.5 + 0.7 * load); pp.f0 = F;
      var back = pp.r.p(pp.y[pp.i]); v -= back * (cfg.refl === undefined ? 0.38 : cfg.refl); pp.y[pp.i] = v; if (++pp.i >= pp.n) pp.i = 0;       /* the wave that comes back up the pipe from its open end */
      v = pp.l2.p(pp.l1.p(v)) + pp.bd.p(F) * (cfg.body === undefined ? 0.5 : cfg.body); var y = v - pp.dx + 0.994 * pp.dc; pp.dx = v; pp.dc = y; if (i) oB = y; else oA = y; }
    if (nb === 1) oB = oA; this.eA = oA * lv * cfg.gain; this.eB = oB * lv * cfg.gain;
    var I = cfg.intake, air = this.inN.p(nz2); air -= this.inH.p(air); var ex = inF * (0.5 + 1.1 * air * (0.4 + load)) * (0.12 + 0.88 * load), inn = (this.inR.bp(ex, I[0], I[1]) * 0.8 + this.inR2.bp(ex, I[0] * 2.35, I[1]) * 0.5) * I[2] * 0.16 * (0.4 + 0.6 * ru);
    var me = 0, k; for (k = 0; k < 3; k++) { var m = this.mk[k], z = m.a * m.y1 + m.b * m.y2 + (tick + (tick ? 0 : nz * 0.012)) * m.g; m.y2 = m.y1; m.y1 = z; me += z; }
    return (inn + me * (cfg.mech === undefined ? 0.03 : cfg.mech) * (0.35 + 0.65 * ru)) * (0.5 + 0.5 * load) * cfg.gain;
  };
