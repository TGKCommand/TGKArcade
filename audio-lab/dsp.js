/* TGK physically modeled sound. Engine: a waveguide model of intake, cylinders, exhaust runners, collector, muffler and tailpipe, after Baldan et al. 2015
   ("Physically informed car engine sound synthesis") and based on engine-sound-generator, Copyright (c) 2021-2022 Antonio-R1, MIT License
   (https://github.com/Antonio-R1/engine-sound-generator). Plain functions so the same code runs in an AudioWorklet and in an offline renderer. */
function TGKDSP(fs) {
  var TAU = 6.283185307179586;
  function WG(len, rl, rr) { len = Math.max(2, Math.round(len)); this.u = new Float32Array(len); this.l = new Float32Array(len); this.n = len; this.iu = 0; this.il = 0; this.rl = rl; this.rr = rr; this.oL = 0; this.oR = 0; }
  WG.prototype.add = function (vL, vR) { var lo = this.l[this.il], up = this.u[this.iu]; this.oL = lo * (1 - this.rl); this.oR = up * (1 - this.rr); this.u[this.iu] = vL + lo * this.rl; if (--this.iu < 0) this.iu = this.n - 1; this.l[this.il] = vR + up * this.rr; if (++this.il >= this.n) this.il = 0; };
  function LP(f) { this.a = TAU * f / fs / (TAU * f / fs + 1); this.y = 0; } LP.prototype.p = function (x) { return this.y += this.a * (x - this.y); };
  var seed = 22222; function rnd() { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; }
  /** cfg: cyl (count), off[] (each cylinder's place in the 720-degree cycle, 0..1), intake, runner, extractor, collector (pipe lengths in metres), muffler[] (chamber lengths, m), mAction, tail (m),
      ign (ignition time as a fraction of the cycle), mix [intake, block, tailpipe] */
  function Engine(cfg, cal) {
    if (!cal) { var t = new Engine(cfg, [1, 1, 1]), q, a0 = 0, a1 = 0, a2 = 0, N = Math.round(fs * 0.35), N0 = Math.round(fs * 0.15); t.rpm = 4000; t.load = 1; for (q = 0; q < N; q++) { t.tick(); if (q >= N0) { a0 += t.m0 * t.m0; a1 += t.m1 * t.m1; a2 += t.m2 * t.m2; } } cal = [Math.sqrt(a0 / (N - N0)) || 1, Math.sqrt(a1 / (N - N0)) || 1, Math.sqrt(a2 / (N - N0)) || 1]; }       /* each engine is levelled once: a short run at 4000 rpm, full load, measures its intake, block and tailpipe */
    this.cal = cal;
    var k = fs / 343, n = cfg.cyl, i; this.cfg = cfg; this.n = n; this.x = 0; this.rpm = 900; this.load = 0; this.C = [];
    for (i = 0; i < n; i++) this.C.push({ off: cfg.off ? cfg.off[i] : i / n, cyl: new WG(10 * fs / 44100, 0.75, 0.75), inn: new WG(cfg.intake * k * (1 + 0.04 * (i % 3 - 1)), 0.01, 0.01), exh: new WG((cfg.runners ? cfg.runners[i] : cfg.runner * (1 + 0.06 * ((i * 7) % 5 - 2) / 2)) * k, 0.95, 0.01), ext: new WG(cfg.extractor * k, 0.01, 0.01), a: 1 + (rnd() - 0.5) * 0.12, mis: 1 });
    this.nb = cfg.bank ? 2 : 1; this.pipes = []; for (i = 0; i < this.nb; i++) this.pipes.push(new WG(cfg.collector * k * (i ? 1.07 : 1), cfg.pipeR || 0.05, cfg.pipeR || 0.05)); this.pin = [0, 0]; this.fl = new LP(3200); this.fl2 = new LP(700); this.muf = cfg.muffler.map(function (m) { return new WG(m * k, 0, cfg.mAction); }); this.tail = new WG(cfg.tail * k, 0.05, cfg.tailR === undefined ? 0.3 : cfg.tailR);
    this.mL = 0; this.mR = 0; this.nz = new LP(4200); this.fl3 = new LP(3200); this.jit = new LP(60); this.blk = new LP(cfg.blockLP || 180); this.blk2 = new LP(cfg.blockLP || 180); this.dc = 0; this.dcx = 0; this.out = 0; this.amp = new LP(25); this.tone = new LP(cfg.outLP || 6500); this.tone2 = new LP(cfg.outLP || 6500);
    this.popQ = 0; this.popN = 0; this.popA = 0; this.cutT = 0; this.burble = cfg.burble === undefined ? 1 : cfg.burble; this.iLP = new LP(cfg.intakeLP || 1300); this.iLP2 = new LP(cfg.intakeLP || 1300); this.iO = cfg.iOpen === undefined ? 0.01 : cfg.iOpen; this.iC = 0.95; this.eO = cfg.eOpen === undefined ? 0.01 : cfg.eOpen; this.eC = 0.95; this.cut = 0; this.pop = 0;
  }
  /** unburnt fuel lighting in the hot exhaust: a pressure spike INSIDE the collector pipe, so the crack is shaped by the same pipes and muffler as the engine note */
  Engine.prototype.bang = function (a) { this.popA = Math.max(this.popA, a || 1); this.popN = Math.round(fs * 0.0011); this.popQ = this.popN; };
  /** ignition cut for a gear change (seconds): the cylinders keep pumping air but nothing burns */
  Engine.prototype.cutFor = function (sec, popP) { this.cutT = Math.max(this.cutT, sec); this.cutPop = popP; };
  Engine.prototype.tick = function () {
    var cfg = this.cfg, n = this.n, C = this.C, rpm = this.rpm, load = this.load, i, c, ign = cfg.ign;
    var noise = this.nz.p(rnd() * 2 - 1), jit = this.jit.p(rnd() - 0.5) * (cfg.jit || 0.03), block = 0, intake = 0, pin = 0;
    var cutting = this.cutT > 0; if (cutting) { this.cutT -= 1 / fs; if (this.cutT <= 0 && rnd() < (this.cutPop !== undefined ? this.cutPop : (cfg.popOnShift === undefined ? 0.7 : cfg.popOnShift)) * (this.selfPop === 0 ? 0 : 1)) this.bang(0.7 + rnd() * 0.5); }       /* the fuel that went through during the cut lights off as the spark comes back */
    var over = (!cutting && load < 0.12 && rpm > 2600) ? this.burble * clamp01((rpm - 2600) / 2500) : 0;
    var comb = (0.3 + 0.7 * load) * (cutting ? 0.0 : 1) * (over > 0 ? 0.55 : 1), air = (0.25 + 0.75 * load) * Math.min(1, rpm / 2500 + 0.3);
    var mL = this.mL, P = this.pipes, nb = this.nb, pin = this.pin, per = n / nb, bk = cfg.bank; pin[0] = 0; pin[1] = 0;
    for (i = 0; i < n; i++) {
      c = C[i]; var x = this.x + c.off + jit; x -= Math.floor(x);
      var ev = x > 0.75 ? -Math.sin(2 * TAU * x) : 0, iv = x < 0.25 ? Math.sin(2 * TAU * x) : 0;
      if (x < 0.002 && c.arm !== 1) { if (over > 0 && this.selfPop !== 0 && rnd() < 0.045 * over) this.bang(0.25 + rnd() * 0.55);       /* overrun: now and then a charge burns late, in the pipe */
        c.arm = 1; c.mis = (rnd() < (cfg.misfire || 0.01) * (1.6 - load)) ? 0.25 : 1 + (rnd() - 0.5) * (cfg.cyc || 0.14); } else if (x > 0.5) c.arm = 0;       /* cycle-to-cycle variation: no two firings are the same */
      var fi = x < 0.5 * ign ? Math.sin(TAU * x / ign) : 0, drive = Math.cos(2 * TAU * x) * 1.5 * (0.5 + 0.5 * load) + fi * 5 * comb * c.a * c.mis;
      var rI = this.iO * iv + this.iC * (1 - iv), rE = this.eO * ev + this.eC * (1 - ev);
      c.inn.rr = rI; c.cyl.rl = rI; c.exh.rl = rE; c.cyl.rr = rE;
      var eoR = c.exh.oR, xoL = c.ext.oL, coL = c.cyl.oL, coR = c.cyl.oR, ioR = c.inn.oR;
      var b = bk ? bk[i] : 0; c.ext.add(eoR, P[b].oL * 2 / (per + 1)); c.exh.add(coR, xoL); c.cyl.add(drive + ioR * (1 - rI), xoL * (1 - rE)); c.inn.add(noise * iv * air * (cfg.air === undefined ? 0.15 : cfg.air), coL * (1 - rI));
      block += coL; intake += c.inn.oL; pin[b] += c.ext.oR;
    }
    this.x += rpm / 120 / fs; if (this.x >= 1) this.x -= 1;
    var pp = 0; if (this.popQ > 0) { var u = 1 - this.popQ / this.popN; pp = Math.sin(Math.PI * u) * (0.6 + 0.4 * (rnd() * 2 - 1)) * this.popA * this.cal[2] * 7; if (--this.popQ === 0) this.popA = 0; }
    var pOut = 0; for (i = 0; i < nb; i++) { P[i].add(pin[i] / Math.sqrt(per) + pp, mL / nb); pOut += P[i].oR; } pOut /= Math.sqrt(nb); var m = this.muf, mn = m.length, sL = 0, sR = 0, inM = pOut / mn, inT = this.tail.oL / mn;
    this.tail.add(this.mR, 0); for (i = 0; i < mn; i++) { sL += m[i].oL; sR += m[i].oR; m[i].add(inM, inT); } this.mL = sL; this.mR = sR;
    var cal = this.cal, bl = this.blk2.p(this.blk.p(block)) / n; intake = this.iLP2.p(this.iLP.p(intake)); this.m0 = intake / n;       /* the intake is heard through the airbox: its ringing top end stays inside */ this.m1 = bl; this.m2 = this.tail.oR; var tl = this.tail.oR / cal[2] * 0.25, nz2 = rnd() * 2 - 1, flow = (this.fl3.p(this.fl.p(nz2)) - this.fl2.p(nz2)) * Math.abs(tl) * (cfg.flow === undefined ? 0.16 : cfg.flow) * (0.4 + 0.6 * load);       /* turbulent gas noise rides on each exhaust pulse */
    var lv = this.amp.p((0.3 + 0.7 * Math.pow(load, 1.25)) * (0.55 + 0.45 * Math.min(1, rpm / 7000))),       /* off the throttle the engine drops well back: it should not sit on top of everything at a steady cruise */ mix = cfg.mix, y = (mix[2] * flow + mix[0] * intake / n / cal[0] * 0.25 * (0.4 + load) + mix[1] * bl / cal[1] * 0.25 + mix[2] * tl) * lv;
    var d = y - this.dcx + 0.995 * this.dc; this.dcx = y; this.dc = d;       /* DC blocker */
    d = this.tone2.p(this.tone.p(d)) * (cfg.gain || 1) * 1.4; return d / (1 + Math.abs(d) * 0.55) * 0.74;
  };
  /* Tire: rubber stick-slip. The tread blocks are a few resonant modes; the road drags them with a friction force that FALLS as sliding speed rises (that falling slope is what makes
     a tire sing, the same way a bow makes a string sing), and the road's own roughness shakes them all the time. slip = sliding speed of the contact patch (m/s), load 0..1.3, rough = surface texture. */
  function Tire(o) {
    o = o || {}; var f = o.modes || [[560, 22, 1], [920, 16, 0.7], [1350, 12, 0.45], [2050, 9, 0.25]]; this.M = f.map(function (m) { return { f0: m[0], q: m[1], g: m[2], x: 0, v: 0 }; });
    this.spin = 0; this.sp = new LP(14); this.tph = 0; this.tamp = 1; this.tlp = new LP(2400); this.tear = new LP(3400); this.tear3 = new LP(3400); this.tear2 = new LP(750); this.tph2 = new LP(55); this.o1 = new LP(5200); this.o2 = new LP(5200); this.fn = new LP(4200); this.slip = 0; this.load = 1; this.rough = 0.25; this.speed = 0; this.s = new LP(18); this.ld = new LP(12); this.wob = new LP(3); this.wob2 = new LP(0.7); this.hiss = new LP(5200); this.hiss2 = new LP(900); this.env = new LP(8); this.drift = 0; this.dt = 1 / fs; this.detune = o.detune || 1;
  }
  Tire.prototype.tick = function () {
    var M = this.M, dt = this.dt, i, m, vt = 0, lat = this.s.p(this.slip), spin = this.sp.p(this.spin), slip = Math.sqrt(lat * lat + spin * spin), load = this.ld.p(this.load), nz = rnd() * 2 - 1;
    /* A SPINNING tire (a power slide, a burnout) is the same stick-slip as a squeal, driven much harder. The rubber never gets the chance to settle into one clean note: the contact patch
       is torn across the road, so the tire SCREAMS: the squeal is still there but louder, a little higher, and broken up by a fast, rough flutter, with a wide band of tearing noise
       around it (rubber being ground off and smeared). No low buzz: nothing in a spinning tire makes a pitched low note. */
    var sk = Math.min(1, spin / 6), tearN = 0, rough2 = 1;
    if (spin > 0.4) { var tn = this.tear3.p(this.tear.p(nz)); tearN = (tn - this.tear2.p(tn)) * sk; rough2 = 1 + this.tph2.p(nz) * 5.5 * sk; if (rough2 < 0.25) rough2 = 0.25; }
    for (i = 0; i < M.length; i++) vt += M[i].v * M[i].g;
    var vr = slip - vt * 2.2, av = Math.abs(vr), mu = (0.55 + 0.6 * Math.exp(-av / 1.4)) * Math.tanh(vr / 0.14) * (1 + 0.35 * sk);       /* friction: high when nearly stuck, lower once sliding */
    var wob = 1 + this.wob.p(nz) * 2.2 + this.wob2.p(nz) * 6, F = mu * load * 5200 * (0.25 + 0.75 * Math.min(1, slip / 2.5)) + this.fn.p(nz) * 1.6 * this.rough * (0.4 + Math.min(slip, 9)) * 1500 * load * (1 + 0.9 * sk);       /* a real contact patch is never steady */
    var pit = this.detune * (0.9 + 0.035 * Math.min(slip, 12) + 0.1 * (load - 1) + 0.1 * sk) * (1 + (wob - 1) * (0.5 + 0.5 * sk)), y = 0;
    for (i = 0; i < M.length; i++) { m = M[i]; var w = TAU * m.f0 * pit; m.v += (F * m.g - w / m.q * m.v - w * w * m.x) * dt; m.x += m.v * dt; y += m.v * m.g; }
    var h = this.hiss.p(nz) - this.hiss2.p(nz), lvl = this.env.p(Math.min(1, slip / 1.2) * Math.min(1.2, load));
    var yo = (y * 0.55 + h * (0.5 + 0.25 * Math.min(slip, 8)) * this.rough * 0.45 * (1 - 0.7 * sk) + tearN * 0.75) * lvl * rough2 * 0.9; yo = this.o2.p(this.o1.p(yo)); return yo / (1 + Math.abs(yo) * 0.6) * 0.62;       /* band-limited and only gently rounded off: hard clipping and stray top end are what make a generated sound hiss */
  };
  /* Loose ground. Gravel, sand and grass are not a hiss: they are thousands of separate grains being struck. Each one is a tiny impact, at random, more of them the faster the car goes
     (the particle model used for shakers and footsteps in physical sound synthesis). Gravel is few, hard stones: a crunch with distinct clicks, and now and then one is thrown up into the
     wheel arch and rings the bodywork. Sand is very many soft grains: a dense low rush. Grass is blades whipping the tire and floor: soft, low, swishing.
     Kerbs: the tire climbs and drops off each painted block, so there is one thump per block at speed / block length. Each thump rings the air inside the tire (about 220 Hz),
     the suspension and floor (about 70 Hz), and slaps the tread. inputs: gravel, sand, grass 0..1, speed m/s, kerb 0..1, kerbHz */
  function Ground() { this.gravel = 0; this.sand = 0; this.grass = 0; this.speed = 0; this.kerb = 0; this.kerbHz = 20; this.eg = 0; this.es = 0; this.egr = 0; this.g1 = new SVF(); this.g2 = new SVF(); this.s1 = new SVF(); this.grl = new LP(1100); this.grl2 = new LP(140); this.sw = new LP(5); this.kph = 0; this.kimp = 0; this.kq = 0; this.kslap = 0; this.ks = new SVF(); this.dt = 1 / fs;
    var mk = function (f, tau, g) { return { w: TAU * f, d: 1 / tau, g: g, x: 0, v: 0 }; }; this.A = [mk(760, 0.012, 1), mk(1850, 0.007, 0.7), mk(3100, 0.004, 0.4)]; this.K = [mk(68, 0.05, 1), mk(218, 0.03, 0.8), mk(470, 0.012, 0.4)]; this.lg = new LP(10); this.ls = new LP(10); this.lr = new LP(10); this.lk = new LP(20); this.o1 = new LP(5600); this.o2 = new LP(5600); }
  Ground.prototype.tick = function () {
    var dt = this.dt, nz = rnd() * 2 - 1, v = Math.min(this.speed, 45), k = v / 18, gv = this.lg.p(this.gravel), sd = this.ls.p(this.sand), gr = this.lr.p(this.grass), kb = this.lk.p(this.kerb), y = 0, i, m, F;
    if (gv > 0.003) { if (rnd() < 150 * gv * k * dt) this.eg += 0.3 + rnd() * 1.4; this.eg *= 1 - dt / 0.0035; y += (this.g1.bp(nz, 1700, 1.3) + this.g2.bp(nz, 3800, 1.6) * 0.8) * this.eg * 0.16;       /* stones: each strike rings briefly, so the crunch is made of clicks */
      F = (rnd() < 7 * gv * k * dt) ? (0.4 + rnd()) * 3.0e6 : 0; var a = 0; for (i = 0; i < 3; i++) { m = this.A[i]; m.v += (F * m.g - 2 * m.d * m.v - m.w * m.w * m.x) * dt; m.x += m.v * dt; a += m.v * m.g; } y += a * 0.00011; }       /* a stone thrown into the wheel arch */
    if (sd > 0.003) { if (rnd() < 4200 * sd * k * dt) this.es += 0.12 + rnd() * 0.2; this.es *= 1 - dt / 0.002; y += this.s1.bp(nz, 1250, 0.6) * this.es * 0.3; }       /* sand: far more grains, far softer */
    if (gr > 0.003) { if (rnd() < 240 * gr * k * dt) this.egr += 0.3 + rnd() * 0.6; this.egr *= 1 - dt / 0.011; var gn = this.grl.p(nz); y += (gn - this.grl2.p(gn)) * (this.egr * 0.9 + 0.25 * gr * Math.min(1, k)) * (1 + this.sw.p(nz) * 5) * 0.45; }       /* grass: blades whipping past, in soft swishes */
    if (kb > 0.003) { this.kph += Math.max(3, this.kerbHz) * dt; F = 0; if (this.kph >= 1) { this.kph -= 1; this.kq = Math.round(fs * 0.003); this.kimp = (0.7 + rnd() * 0.6) * kb; this.kslap = this.kimp; } if (this.kq > 0) { this.kq--; F = this.kimp * 2.6e5; }
      var c = 0; for (i = 0; i < 3; i++) { m = this.K[i]; m.v += (F * m.g - 2 * m.d * m.v - m.w * m.w * m.x) * dt; m.x += m.v * dt; c += m.v * m.g; } this.kslap *= 1 - dt / 0.008; y += c * 0.0011 + this.ks.bp(nz, 950, 1.1) * this.kslap * 0.22; }
    else if (this.K[0].x !== 0) { for (i = 0; i < 3; i++) { m = this.K[i]; m.v += (-2 * m.d * m.v - m.w * m.w * m.x) * dt; m.x += m.v * dt; } }
    y = this.o2.p(this.o1.p(y)); return y / (1 + Math.abs(y) * 0.6) * 0.85;
  };
  /* Kerbs, wheel by wheel. Each of the four tires has its own counter of DISTANCE travelled along the kerb: every time it has covered one block (or tooth) it lands one thump, as hard as
     that tire's speed, load and the kerb's height make it. A tire that is not moving covers no distance, so a parked car is silent; a slow one lands a soft thump now and then; a fast one
     a hard, rapid beat. Mounting a kerb is one extra knock (the edge), dropping off it a smaller one. The thumps ring the air inside that tire (about 220 Hz), the suspension and floor
     (about 70 Hz) and slap the tread. Left-side and right-side tires go to separate outputs so the sound sits on the side that is on the kerb.
     set w[i] = [blocks per second, strength 0..1.5] for tires FR, FL, RR, RL. */
  function Kerb() { var mk = function (f, tau, g) { return { w: TAU * f, d: 1 / tau, g: g, x: 0, v: 0 }; }, side = function () { return { K: [mk(68, 0.045, 1), mk(218, 0.028, 0.8), mk(470, 0.011, 0.4), mk(820, 0.006, 0.22)], q: 0, imp: 0, slap: 0, f: new SVF(), o1: new LP(4200), o2: new LP(4200) }; };
    this.S = [side(), side()]; this.w = [[0, 0], [0, 0], [0, 0], [0, 0]]; this.ph = [0, 0, 0, 0]; this.on = [0, 0, 0, 0]; this.dt = 1 / fs; this.out = [0, 0]; }
  Kerb.prototype.hit = function (sd, a) { var s = this.S[sd]; if (a > s.imp || s.q <= 0) s.imp = a; s.q = Math.round(fs * 0.0028); s.slap = Math.max(s.slap, a); };
  Kerb.prototype.tick = function () {
    var dt = this.dt, i, k, m;
    for (i = 0; i < 4; i++) { var w = this.w[i], a = w[1], sd = (i === 0 || i === 2) ? 1 : 0;       /* FR and RR are the right side */
      if (a > 0.004 && w[0] > 0.05) { if (!this.on[i]) { this.on[i] = 1; this.hit(sd, a * 1.25); this.ph[i] = rnd() * 0.5; }       /* the tire meets the kerb's edge */
        this.ph[i] += w[0] * dt * (0.94 + 0.12 * rnd()); if (this.ph[i] >= 1) { this.ph[i] -= 1; this.hit(sd, a * (0.75 + 0.5 * rnd())); } }
      else if (this.on[i]) { this.on[i] = 0; if (w[0] > 0.05 || a > 0.004) this.hit(sd, Math.max(a, 0.25) * 0.6); } }       /* and drops off it */
    for (k = 0; k < 2; k++) { var s = this.S[k], F = 0, c = 0; if (s.q > 0) { s.q--; F = s.imp * 2.6e5; } else s.imp = 0;
      for (i = 0; i < 4; i++) { m = s.K[i]; m.v += (F * m.g - 2 * m.d * m.v - m.w * m.w * m.x) * dt; m.x += m.v * dt; c += m.v * m.g; }
      s.slap *= 1 - dt / 0.007; var y = c * 0.0011 + s.f.bp(rnd() * 2 - 1, 950, 1.1) * s.slap * 0.2; y = s.o2.p(s.o1.p(y)); this.out[k] = y / (1 + Math.abs(y) * 0.6) * 0.85; }
    return this.out;
  };
  /* Turbo: a shaft with inertia, spun up by exhaust flow (revs x load). The compressor sings at a pitch that follows shaft speed and the plenum holds pressure.
     Lift off with boost on board and one of two things happens, depending on the car (o.vent):
       'atmo'    a blow-off valve opens. The plenum empties through a small port as a jet: loud wide-band hiss whose loudness follows the jet speed. While the pressure is high the flow is choked
                 (sonic) so the tone holds, then it drops away quickly as the plenum empties, and the valve piston chatters shut on its spring at the very end.
       'flutter' no valve: the throttle is shut and the compressor cannot hold the pressure, so it SURGES. This is the Greitzer compressor-surge model: plenum pressure P and compressor flow phi
                 push against each other, the flow collapses and reverses, the plenum drains back through the compressor wheel, the flow recovers, and it repeats. Every reversal is a chop of
                 air bursting back out through the intake. The shaft loses speed with each cycle so the chops get weaker and die away. */
  function SVF() { this.lo = 0; this.bd = 0; } SVF.prototype.bp = function (x, f, q) { var k = 2 * Math.sin(Math.PI * Math.min(f, fs * 0.22) / fs); this.lo += k * this.bd; var hi = x - this.lo - this.bd / q; this.bd += k * hi; this.hi = hi; return this.bd; };
  function Turbo(o) { o = o || {}; this.o = o; this.size = o.size || 1; this.w = 0; this.p = 0; this.rpm = 900; this.load = 0; this.arm = 0; this.ph = 0; this.ph2 = 0; this.f1 = new SVF(); this.f2 = new SVF(); this.f3 = new SVF(); this.f4 = new SVF(); this.f5 = new SVF(); this.f6 = new SVF(); this.jit = new LP(6); this.ld = new LP(30); this.dt = 1 / fs;
    this.P = 0; this.phi = 0; this.surge = 0; this.vx = 0; this.vv = 0; this.bp = 0; this.ventOn = 0; this.jet = new LP(140); this.rev = new LP(260); this.hp = new LP(900); this.thump = new LP(90); this.thump2 = new LP(25); }
  Turbo.prototype.tick = function () {
    var o = this.o, dt = this.dt, load = this.ld.p(this.load), nz = rnd() * 2 - 1, nz2 = rnd() * 2 - 1, sz = this.size, y = 0, vent = o.vent || 'atmo';
    var drive = load * Math.pow(clamp01((this.rpm - 1300) / ((o.red || 6900) * 0.96 - 1300)), 1.2), tau = (drive > this.w ? 0.3 : (this.surge ? 0.38 : 1.5)) * sz;       /* the exhaust flow that spins the turbo grows with revs all the way to the red line, so in every gear the whistle starts low and climbs with the engine */ this.w += (drive - this.w) * dt / tau;
    var pt = this.w * (load > 0.2 ? 1 : 0); this.p += (pt - this.p) * dt / (pt > this.p ? 0.12 : 0.03);
    if (load > 0.45) { this.arm = 1; this.surge = 0; this.ventOn = 0; this.bp *= 1 - dt * 40; }
    else if (load < 0.2 && this.arm === 1) { this.arm = 0; if (this.w > 0.3) { if (vent === 'flutter') { this.surge = 1; this.phi = 0.5; this.P = this.w * this.w * 0.66; } else { this.ventOn = 1; this.bp = this.w; this.bp0 = this.w; this.vx = 0; this.vv = 0; } } }
    var wmod = 1;
    /* ---- compressor surge (flutter) ----
       Throttle shut, no valve: the plenum is a tank of pressurised air with one way out, backwards through the compressor wheel. It cannot flow back steadily: the wheel stalls, a slug of air
       bursts back out through the intake (one chop), the wheel recovers and holds the rest for a moment, then stalls again. Each chop lets out a share of what is left, so each is
       quieter than the last, and the weaker pressure takes longer to stall the slowing wheel, so the gaps stretch. The burst itself is the same jet noise as the blow-off, heard through the intake. */
    if (this.surge) {
      if (this.surge === 1) { this.surge = 2; this.sP = this.w; this.sP0 = this.w; this.sPh = 0.9; this.sGap = (o.surgeGap || 0.075) * sz; this.sA = 1; this.sEnv = 0; this.sLvl = 0; this.sEx = 0; }
      var rel = this.sP / this.sP0; this.sPh += dt / this.sGap;
      if (this.sPh >= 1) { this.sPh -= 1; this.sGap = (o.surgeGap || 0.075) * sz / Math.pow(Math.max(rel, 0.1), 0.22) * (1 + (rnd() - 0.5) * 0.08); this.sA = 0.88 + rnd() * 0.24; this.sP *= 0.7; this.w *= 0.94; if (rel < 0.07) this.surge = 0; }
      /* Each surge cycle sends a slug of air back up the intake pipe. The pipe is a resonant tube, so what you hear is the PIPE speaking each time, a rounded 'wo', not the hiss of the air
         itself: the slug swells smoothly (no hard edge), the pipe's two lowest resonances ring, and they slide upward as the slug opens out, the way a mouth goes from 'w' to 'o'. */
      var ph = this.sPh, puff = ph < 0.3 ? 0.5 - 0.5 * Math.cos(Math.PI * ph / 0.3) : 0.5 + 0.5 * Math.cos(Math.PI * (ph - 0.3) / 0.7);
      this.sEnv = puff; this.sLvl += (Math.pow(rel, 0.4) - this.sLvl) * dt / 0.03; var pk = 1 / Math.sqrt(sz), F1 = (290 + 250 * puff) * pk, F2 = (560 + 420 * puff) * pk;
      var ex = nz2 * 0.55 + (puff - this.sEx) * fs * 0.02; this.sEx = puff;       /* turbulence in the slug, plus the push of the slug itself */
      var hs = this.f4.bp(ex, F1, 6) * 1.0 + this.f5.bp(ex, F2, 7) * 0.7 + this.f6.bp(nz2, 2100 * pk, 1.5) * 0.05;
      y += hs * (0.04 + 0.96 * puff * this.sA) * this.sLvl * 0.38 * (o.bov === undefined ? 1 : o.bov);
      wmod = 0.3 + 0.7 * (1 - this.sEnv);
    }
    /* ---- blow-off valve to atmosphere ---- */
    if (this.ventOn) {
      var Pb = this.bp, force = Pb * 9 - 1.2 - this.vx * 3.2; this.vv += (force * 900 - this.vv * 55) * dt; this.vx += this.vv * dt; if (this.vx < 0) { this.vx = 0; if (this.vv < 0) this.vv *= -0.45; } if (this.vx > 1) { this.vx = 1; this.vv = 0; }       /* the piston: pushed open by pressure, shut by its spring, bouncing on its seat */
      var choke = clamp01(Pb / 0.22), vj = Math.sqrt(choke), flow = this.vx * vj; this.bp -= flow * Pb * dt / ((o.valve === 1 ? 0.09 : (o.valve === 2 ? (Pb > 0.5 * (this.bp0 || 1) ? 0.34 : 0.13) : (o.valve === 3 ? 0.13 : 0.16))) * sz) + Pb * dt * 0.4;
      var vt = o.valve || 0, jl = this.jet.p(this.vx * vj * vj * vj), fc = (2100 + 2600 * vj) / Math.sqrt(sz), hiss;       /* jet noise: loudness climbs steeply with jet speed, pitch scales with it */
      /* The valve decides the voice. 0: a mid-size piston valve. 1: a 50 mm big-bore race valve: a huge port, so the plenum empties in a tenth of a second as one deep, heavy WHOOSH.
         2: a sequential valve: a small first stage cracks open and sings a high, clean whistle through its fins, then the main stage opens and dumps the rest (the chirp-then-hiss).
         3: a trumpet valve: a short flared horn on the outlet gives a bright, hard-edged 'pssht' with the horn's own ring in it. */
      if (vt === 1) { fc = (1050 + 1500 * vj) / Math.sqrt(sz); hiss = this.f3.bp(nz2, fc, 0.7) * 1.2 + this.f4.bp(nz2, fc * 0.4, 1.2) * 1.1 + (nz2 - this.hp.p(nz2)) * 0.2; }
      else if (vt === 2) { var st1 = clamp01((Pb / (this.bp0 || 1) - 0.45) / 0.25), fw = 6400 * (0.5 + 0.5 * vj) / Math.sqrt(sz); this.sqp = (this.sqp || 0) + fw * dt; if (this.sqp > 1) this.sqp -= 1;       /* the whole event is HIGH: a piercing whistle that starts near 6 kHz and slides down as the pressure drains, with only a thin bright hiss under it */
        hiss = (this.f6.bp(nz2, fw, 16) * 0.5 + Math.sin(TAU * this.sqp) * 0.3 + this.f4.bp(nz2, fw * 1.5, 10) * 0.16) * (0.65 + 0.35 * st1) + (nz2 - this.hp.p(nz2)) * 0.32 + this.f3.bp(nz2, fc * 1.7, 1.0) * 0.22 * (1 - 0.6 * st1); }
      else if (vt === 3) { fc = (3000 + 2600 * vj) / Math.sqrt(sz); hiss = this.f3.bp(nz2, fc, 0.9) + (nz2 - this.hp.p(nz2)) * 0.6 + this.f6.bp(nz2, 2900 / Math.sqrt(sz), 5) * 0.3; }
      else hiss = this.f3.bp(nz2, fc, 0.75) + (nz2 - this.hp.p(nz2)) * 0.45 + this.f4.bp(nz2, fc * 0.42, 1.6) * 0.5;
      y += hiss * jl * 0.24 * (o.bov === undefined ? 1 : o.bov); if (Pb < 0.01 && this.vx <= 0.001) this.ventOn = 0;
    }
    var jit = 1 + this.jit.p(nz) * 0.6, f = (1200 + 2900 * Math.pow(this.w, 1.2)) / Math.sqrt(sz) * jit;
    this.ph += f * dt; if (this.ph > 1) this.ph -= 1; this.ph2 += f * 1.5 * dt; if (this.ph2 > 1) this.ph2 -= 1;
    var whs = Math.sin(TAU * this.ph) + 0.35 * Math.sin(TAU * this.ph2) + this.f1.bp(nz, f, 14) * 0.5;
    y += whs * this.w * this.w * (0.25 + 0.75 * load) * wmod * 0.010 * (o.whistle === undefined ? 1 : o.whistle);
    y += this.f2.bp(nz, 700 + 900 * this.w, 2.5) * this.p * 0.02 * (o.rush === undefined ? 1 : o.rush);
    return y;
  };
  /* Gearbox: what the engine actually does through a gear change, instead of the revs simply jumping.
     style 'cut' (paddle-shift race box): throttle stays open, the spark is cut for a few hundredths of a second, the revs fall to the next gear, the dogs engage with a clunk, the drive
       comes back with a crack from the exhaust and the driveline shudders for a moment.
     style 'lift' (road car): the driver lifts and dips the clutch (on a turbo car that is when the blow-off or flutter happens), the revs fall, the clutch bites and the drive returns more softly.
     Downshifts: a throttle blip spins the engine up to the lower gear's revs, the gear goes in, then the engine is on the overrun.
     ctl(dt, wheelRpm, throttle, gear) is called a few hundred times a second with the revs the wheels are asking for in the current gear; it sets the engine (and turbo) rpm and load. */
  function Gearbox(o, eng, turbo) { o = o || {}; this.o = o; this.eng = eng; this.tb = turbo; this.gear = 0; this.ph = 0; this.t = 0; this.rpm = 900; this.from = 900; this.sh = 0; this.shT = 9; this.K = [[150, 0.035, 1], [390, 0.02, 0.8], [940, 0.01, 0.55], [2250, 0.005, 0.35]].map(function (m) { return { w: TAU * m[0], d: 1 / m[1], g: m[2], x: 0, v: 0 }; }); this.kq = 0; this.ka = 0; this.dt = 1 / fs; }
  Gearbox.prototype.clunk = function (a) { this.ka = a; this.kq = Math.round(fs * 0.0016); };
  Gearbox.prototype.ctl = function (dt, wheelRpm, thr, gear) {
    var o = this.o, e = this.eng, lift = o.style === 'lift', load = thr, rpm;
    if (this.gear && gear !== this.gear && this.ph === 0) { this.ph = gear > this.gear ? 1 : 2; this.t = 0; this.from = this.rpm; this.dur = this.ph === 1 ? (lift ? (o.liftTime || 0.2) : (o.cutTime || 0.065)) : (o.blipTime || 0.13); if (this.ph === 1 && !lift) e.cutFor(this.dur); }
    this.gear = gear;
    if (this.ph === 1) {                                                   /* upshift: nothing is driving the engine, so the revs fall toward the next gear */
      this.t += dt; var u = Math.min(1, this.t / this.dur), f = 1 - Math.pow(1 - u, 2.2); rpm = this.from + (wheelRpm - this.from) * f; load = lift ? 0 : thr * 0.15;
      if (u >= 1) { this.ph = 0; this.clunk(lift ? 0.45 : 1); this.shT = 0; this.sh = (lift ? 0.012 : 0.028) * (0.4 + 0.6 * thr); if (lift && thr > 0.5 && e.selfPop !== 0 && rnd() < 0.35) e.bang(0.4 + rnd() * 0.3); }
    } else if (this.ph === 2) {                                            /* downshift: blip up to the lower gear's revs */
      this.t += dt; var u2 = Math.min(1, this.t / this.dur), f2 = u2 * u2 * (3 - 2 * u2); rpm = this.from + (wheelRpm - this.from) * f2; load = u2 < 0.75 ? 0.7 : thr;
      if (u2 >= 1) { this.ph = 0; this.clunk(0.6); this.shT = 0; this.sh = -0.014; }
    } else rpm = this.rpm + (wheelRpm - this.rpm) * Math.min(1, dt / 0.02);
    this.shT += dt; var shunt = this.sh * Math.exp(-this.shT / 0.16) * Math.sin(TAU * 7.5 * this.shT);       /* the driveline winds up and rings for a moment when the drive comes back */
    this.rpm = rpm; e.rpm = Math.max(600, rpm * (1 + shunt)); e.load = load; if (this.tb) { this.tb.rpm = e.rpm; this.tb.load = (this.ph === 1 && !lift) ? thr : load; }       /* a flat shift keeps the throttle open: the turbo stays on boost and nothing vents */
  };
  Gearbox.prototype.tick = function () { var K = this.K, dt = this.dt, i, m, F = 0, y = 0; if (this.kq > 0) { this.kq--; F = this.ka * (0.7 + 0.6 * (rnd() - 0.5)) * 2.4e6; } for (i = 0; i < K.length; i++) { m = K[i]; m.v += (F * m.g - 2 * m.d * m.v - m.w * m.w * m.x) * dt; m.x += m.v * dt; y += m.v * m.g; } return y * 0.000066 * (this.o.clunk === undefined ? 1 : this.o.clunk); };       /* the gear going in: a short knock of the casing's own resonances */
  /** the garage's blow-off part and its preview button: vent now as if lifting off full boost */
  Turbo.prototype.fire = function (w) { this.w = Math.max(this.w, w || 0.8); this.arm = 0; if ((this.o.vent || 'atmo') === 'flutter') this.surge = 1; else { this.ventOn = 1; this.bp = this.w; this.bp0 = this.w; this.vx = 0; this.vv = 0; } };
  function clamp01(x) { return x < 0 ? 0 : (x > 1 ? 1 : x); }
  return { Engine: Engine, Tire: Tire, Ground: Ground, Kerb: Kerb, Turbo: Turbo, Gearbox: Gearbox, LP: LP, WG: WG, rnd: rnd };
}
if (typeof module !== 'undefined') module.exports = TGKDSP;
