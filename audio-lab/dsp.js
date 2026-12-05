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
    for (i = 0; i < n; i++) this.C.push({ off: cfg.off ? cfg.off[i] : i / n, cyl: new WG(10 * fs / 44100, 0.75, 0.75), inn: new WG(cfg.intake * k * (1 + 0.04 * (i % 3 - 1)), 0.01, 0.01), exh: new WG(cfg.runner * k * (1 + 0.06 * ((i * 7) % 5 - 2) / 2), 0.95, 0.01), ext: new WG(cfg.extractor * k, 0.01, 0.01), a: 1 + (rnd() - 0.5) * 0.12, mis: 1 });
    this.nb = cfg.bank ? 2 : 1; this.pipes = []; for (i = 0; i < this.nb; i++) this.pipes.push(new WG(cfg.collector * k * (i ? 1.07 : 1), cfg.pipeR || 0.05, cfg.pipeR || 0.05)); this.pin = [0, 0]; this.fl = new LP(3200); this.fl2 = new LP(700); this.muf = cfg.muffler.map(function (m) { return new WG(m * k, 0, cfg.mAction); }); this.tail = new WG(cfg.tail * k, 0.05, cfg.tailR === undefined ? 0.3 : cfg.tailR);
    this.mL = 0; this.mR = 0; this.nz = new LP(9000); this.jit = new LP(60); this.blk = new LP(cfg.blockLP || 180); this.blk2 = new LP(cfg.blockLP || 180); this.dc = 0; this.dcx = 0; this.out = 0; this.amp = new LP(25); this.tone = new LP(cfg.outLP || 6500); this.tone2 = new LP(cfg.outLP || 6500);
    this.iO = cfg.iOpen === undefined ? 0.01 : cfg.iOpen; this.iC = 0.95; this.eO = cfg.eOpen === undefined ? 0.01 : cfg.eOpen; this.eC = 0.95; this.cut = 0; this.pop = 0;
  }
  Engine.prototype.tick = function () {
    var cfg = this.cfg, n = this.n, C = this.C, rpm = this.rpm, load = this.load, i, c, ign = cfg.ign;
    var noise = this.nz.p(rnd() * 2 - 1), jit = this.jit.p(rnd() - 0.5) * (cfg.jit || 0.03), block = 0, intake = 0, pin = 0;
    var comb = (0.3 + 0.7 * load) * (this.cut > 0 ? 0.05 : 1), air = (0.25 + 0.75 * load) * Math.min(1, rpm / 2500 + 0.3);
    var mL = this.mL, P = this.pipes, nb = this.nb, pin = this.pin, per = n / nb, bk = cfg.bank; pin[0] = 0; pin[1] = 0;
    for (i = 0; i < n; i++) {
      c = C[i]; var x = this.x + c.off + jit; x -= Math.floor(x);
      var ev = x > 0.75 ? -Math.sin(2 * TAU * x) : 0, iv = x < 0.25 ? Math.sin(2 * TAU * x) : 0;
      if (x < 0.002 && c.arm !== 1) { c.arm = 1; c.mis = (rnd() < (cfg.misfire || 0.01) * (1.6 - load)) ? 0.25 : 1 + (rnd() - 0.5) * (cfg.cyc || 0.14); } else if (x > 0.5) c.arm = 0;       /* cycle-to-cycle variation: no two firings are the same */
      var fi = x < 0.5 * ign ? Math.sin(TAU * x / ign) : 0, drive = Math.cos(2 * TAU * x) * 1.5 * (0.5 + 0.5 * load) + fi * 5 * comb * c.a * c.mis;
      var rI = this.iO * iv + this.iC * (1 - iv), rE = this.eO * ev + this.eC * (1 - ev);
      c.inn.rr = rI; c.cyl.rl = rI; c.exh.rl = rE; c.cyl.rr = rE;
      var eoR = c.exh.oR, xoL = c.ext.oL, coL = c.cyl.oL, coR = c.cyl.oR, ioR = c.inn.oR;
      var b = bk ? bk[i] : 0; c.ext.add(eoR, P[b].oL * 2 / (per + 1)); c.exh.add(coR, xoL); c.cyl.add(drive + ioR * (1 - rI), xoL * (1 - rE)); c.inn.add(noise * iv * air * (cfg.air === undefined ? 0.3 : cfg.air), coL * (1 - rI));
      block += coL; intake += c.inn.oL; pin[b] += c.ext.oR;
    }
    this.x += rpm / 120 / fs; if (this.x >= 1) this.x -= 1;
    var pOut = 0; for (i = 0; i < nb; i++) { P[i].add(pin[i] / Math.sqrt(per), mL / nb); pOut += P[i].oR; } pOut /= Math.sqrt(nb); var m = this.muf, mn = m.length, sL = 0, sR = 0, inM = pOut / mn, inT = this.tail.oL / mn;
    this.tail.add(this.mR, 0); for (i = 0; i < mn; i++) { sL += m[i].oL; sR += m[i].oR; m[i].add(inM, inT); } this.mL = sL; this.mR = sR;
    var cal = this.cal, bl = this.blk2.p(this.blk.p(block)) / n; this.m0 = intake / n; this.m1 = bl; this.m2 = this.tail.oR; var tl = this.tail.oR / cal[2] * 0.25, nz2 = rnd() * 2 - 1, flow = (this.fl.p(nz2) - this.fl2.p(nz2)) * Math.abs(tl) * (cfg.flow === undefined ? 0.35 : cfg.flow) * (0.4 + 0.6 * load);       /* turbulent gas noise rides on each exhaust pulse */
    var lv = this.amp.p((0.42 + 0.58 * load) * (0.6 + 0.4 * Math.min(1, rpm / 7000))), mix = cfg.mix, y = (mix[2] * flow + mix[0] * intake / n / cal[0] * 0.25 * (0.4 + load) + mix[1] * bl / cal[1] * 0.25 + mix[2] * tl) * lv;
    var d = y - this.dcx + 0.995 * this.dc; this.dcx = y; this.dc = d;       /* DC blocker */
    d = this.tone2.p(this.tone.p(d)) * (cfg.gain || 1); return Math.tanh(d * 1.4) * 0.7;
  };
  /* Tire: rubber stick-slip. The tread blocks are a few resonant modes; the road drags them with a friction force that FALLS as sliding speed rises (that falling slope is what makes
     a tire sing, the same way a bow makes a string sing), and the road's own roughness shakes them all the time. slip = sliding speed of the contact patch (m/s), load 0..1.3, rough = surface texture. */
  function Tire(o) {
    o = o || {}; var f = o.modes || [[720, 22, 1], [1180, 16, 0.7], [1730, 12, 0.45], [2600, 9, 0.25]]; this.M = f.map(function (m) { return { f0: m[0], q: m[1], g: m[2], x: 0, v: 0 }; });
    this.slip = 0; this.load = 1; this.rough = 0.25; this.speed = 0; this.s = new LP(18); this.ld = new LP(12); this.wob = new LP(3); this.wob2 = new LP(0.7); this.hiss = new LP(5200); this.hiss2 = new LP(900); this.env = new LP(8); this.drift = 0; this.dt = 1 / fs; this.detune = o.detune || 1;
  }
  Tire.prototype.tick = function () {
    var M = this.M, dt = this.dt, i, m, vt = 0, slip = this.s.p(this.slip), load = this.ld.p(this.load), nz = rnd() * 2 - 1;
    for (i = 0; i < M.length; i++) vt += M[i].v * M[i].g;
    var vr = slip - vt * 2.2, av = Math.abs(vr), mu = (0.55 + 0.6 * Math.exp(-av / 1.4)) * Math.tanh(vr / 0.06);       /* friction: high when nearly stuck, lower once sliding */
    var wob = 1 + this.wob.p(nz) * 2.2 + this.wob2.p(nz) * 6, F = mu * load * 5200 * (0.25 + 0.75 * Math.min(1, slip / 2.5)) + nz * this.rough * (0.4 + slip) * 2600 * load;       /* a real contact patch is never steady */
    var pit = this.detune * (0.9 + 0.035 * Math.min(slip, 12) + 0.1 * (load - 1)) * (1 + (wob - 1) * 0.5), y = 0;
    for (i = 0; i < M.length; i++) { m = M[i]; var w = TAU * m.f0 * pit; m.v += (F * m.g - w / m.q * m.v - w * w * m.x) * dt; m.x += m.v * dt; y += m.v * m.g; }
    var h = this.hiss.p(nz) - this.hiss2.p(nz), lvl = this.env.p(Math.min(1, slip / 1.2) * Math.min(1.2, load));
    return Math.tanh((y * 0.55 + h * (0.5 + 0.25 * Math.min(slip, 8)) * this.rough * 0.9) * lvl * 0.9) * 0.6;
  };
  return { Engine: Engine, Tire: Tire, LP: LP, WG: WG, rnd: rnd };
}
if (typeof module !== 'undefined') module.exports = TGKDSP;
