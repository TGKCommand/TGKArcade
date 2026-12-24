/* (turbo 2) Blow-off valves. Each valve is a different machine, so each has its own sound from the first millisecond to the last, drawn once at the full sound quality and played by the audio thread
   when the throttle shuts on boost. kind, pr = boost 0..1, p = pitch (a bigger turbo is deeper), car = { air, twin }, seed. */
TGKDSP.bov = function (kind, pr, p, car, sr, seed) {
  var L = { stock: 0.42, sharp: 0.24, trumpet: 0.62, sequential: 0.60, big50: 0.85 }[kind] * (0.62 + 0.38 * pr), N = Math.floor(L * sr) + 64, o = new Float32Array(N), s = seed * 7919 + 13, i, t, e = 0, n;
  function rnd() { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 2147483648 - 1; }
  function F() { this.a = 0; this.b = 0; this.n = 0; }       /* (the filter's setting is refreshed every 16 samples: the ear cannot tell and a phone draws it several times faster) */
  F.prototype.p = function (x, f, q) { if (!(this.n++ & 15)) { this.g = Math.tan(Math.PI * Math.min(f / sr, 0.45)); this.k = 1 / q; this.c = 1 / (1 + this.g * (this.g + this.k)); } var v3 = x - this.b, v1 = this.c * (this.a + this.g * v3), v2 = this.b + this.g * v1; this.a = 2 * v1 - this.a; this.b = 2 * v2 - this.b; this.l = v2; this.h = x - this.k * v1 - v2; return v1 * this.k; };
  var f = []; for (i = 0; i < 12; i++) f.push(new F()); var X = Math.exp, S = function (a) { return a <= 0 ? 0 : a >= 1 ? 1 : a * a * (3 - 2 * a); }, T = 2 * Math.PI, ph = 0, ph2 = 0, ph3 = 0, jt = 0, wob = 0, w2 = 0;
  for (i = 0; i < N; i++) { t = i / sr; n = rnd(); var y = 0, u = t / L; wob += (rnd() - wob) * 0.004; w2 += (rnd() - w2) * 0.0007;
    if (kind === 'stock') {          /* a factory diverter valve: the air goes back into the intake, so it is heard through the pipe and the airbox. A soft, round 'fwoosh', nothing sharp */
      var k, m = car.twin ? 2 : 1; for (k = 0; k < m; k++) { var tk = t - k * car.twin / 1000; if (tk < 0) continue; var en = S(tk / 0.022) * X(-tk / (0.085 * (car.d || 1) * (0.7 + 0.3 * pr))), c = p * (k ? 1.09 : 1) * (0.72 + 0.28 * X(-tk / 0.1)), q = k * 4; y += (f[q].p(n, 390 * c, 2.6) * 1.5 + f[q + 1].p(n, 930 * c, 3) * 1.25 + f[q + 2].p(n, 1720 * c, 2) * 0.7 + f[q + 3].p(n, 3600 * c, 0.8) * 0.16 * car.air) * en; }
      y += Math.sin(T * 210 * p * t) * X(-t / 0.012) * 0.10; }
    else if (kind === 'sharp') {     /* a small, stiff piston valve: snaps open, all high air, snaps shut with a click of metal */
      var tc = L * 0.62, g1 = S(t / 0.0012) * (t < tc ? 0.55 + 0.45 * X(-t / 0.03) : X(-(t - tc) / 0.007)); f[0].p(n, 4300 * p, 0.8); y = (f[0].h * 0.75 + f[1].p(n, 7600 * p, 1.6) * 1.1) * g1 + rnd() * X(-t / 0.0014) * 0.9;
      if (t > tc) y += (Math.sin(T * 3350 * p * (t - tc)) * 0.22 + Math.sin(T * 5210 * p * (t - tc)) * 0.15) * X(-(t - tc) / 0.006); }
    else if (kind === 'trumpet') {   /* a flared horn on the outlet: the air blows the horn like a bugle, a hollow honk with a real note that sags as the pressure goes */
      var hf = p * 455 * (0.80 + 0.24 * X(-t / 0.13)) * (1 + w2 * 0.6), en3 = S(t / 0.007) * X(-t / (0.17 * (0.7 + 0.3 * pr))) * S((L - t) / 0.08); ph += hf / sr; var z = Math.sin(T * ph), ed = Math.tanh((z + 0.35 * Math.sin(T * 2 * ph + 0.6)) * (1.2 + 2.6 * en3));
      y = (f[0].p(n, hf, 16) * 2.6 + f[1].p(n, hf * 2.02, 15) * 2.4 + f[2].p(n, hf * 3.05, 13) * 2.0 + f[3].p(n, hf * 4.1, 10) * 1.2 + ed * 0.34 * (0.75 + wob * 3) + f[4].p(n, 3300 * p, 0.8) * 0.22) * en3; }
    else if (kind === 'sequential') { /* two pistons: the little one opens first and sings through its fins, a bright chirp that jumps up and slides away, then the big one lets the air go */
      /* the scream is the air tearing over three fins in the outlet: three edge tones, close together but not in tune, rough and unsteady, with the jet's own hiss around them. The small first valve chirps the
         instant the throttle shuts; on real boost the second, bigger one opens a moment later and the scream swells, then falls in pitch as the pressure runs out, and the piston chatters at the end */
      var de = 0.7 + 0.3 * pr, t2 = t - 0.045, fl = p * (t2 < 0 ? 4700 + 1500 * S(t / 0.012) - 900 * S((t - 0.02) / 0.025) : 2900 + 2700 * X(-t2 / 0.13)), c1 = S(t / 0.0015) * (t2 < 0 ? 1 - 0.8 * S((t - 0.024) / 0.02) : 0.2 * X(-t2 / 0.02)), c2 = t2 < 0 ? 0 : S(t2 / 0.007) * X(-t2 / (0.155 * de)) * pr, tail = t - 0.045 - 0.15 * de, ch = TGKDSP.VAR === 'b' ? 0.9 : 0.35;
      if (pr < 0.6) { var td = t % 0.052, nd = Math.floor(t / 0.052); c1 = nd > 4 ? 0 : S(td / 0.002) * X(-td / 0.016) * Math.pow(0.78, nd); fl = p * (5300 - 260 * nd - 14000 * td); }       /* light boost: only the little valve, chirping */
      if (tail > 0) c2 *= 1 - ch * (0.5 - 0.5 * Math.cos(T * 24 * tail));
      if (!(i & 3)) jt = jt * 0.86 + rnd() * 0.02; var fj = fl * (1 + jt + w2 * 0.4), en6 = c1 + c2 * 1.15; ph += fj / sr; ph2 += fj * 1.267 / sr; ph3 += fj * 0.792 / sr;
      f[1].p(n, 5000 * p, 0.7); var sc = Math.sin(T * ph) + 0.62 * Math.sin(T * ph2 + 1) + 0.42 * Math.sin(T * ph3 + 2) + f[0].p(n, fl, 8) * 4.6 + f[2].p(rnd(), fl * 1.267, 8) * 3.2; y = Math.tanh(sc * 0.9) * 0.62 * en6 * (1 + wob * 6) + f[1].h * 0.42 * (c1 * 0.6 + c2) + f[3].p(n, 1500 * p, 1) * 0.35 * c2; }
    else {                           /* a 50 mm race valve: a huge hole. A thump as it drops open, then one deep, heavy, tearing rush that falls away */
      var e5 = S(t / 0.010) * X(-t / (0.24 * (0.65 + 0.35 * pr))) * S((L - t) / 0.12), fl = p * (240 + 1350 * X(-t / 0.12)), tear = 1 + wob * 7; f[0].p(n, fl * 1.5, 0.75); y = (f[0].l * 1.5 + f[1].p(n, fl * 0.55, 1.5) * 1.6 + f[2].p(n, 640 * p, 3) * 0.9 + f[3].p(n, 2600 * p, 0.7) * 0.22 * X(-t / 0.05)) * e5 * tear; y += Math.sin(T * (62 * t + 5.5 * (1 - X(-t / 0.05)))) * X(-t / 0.075) * 0.85; }
    y *= 1 + 0.06 * rnd(); o[i] = y; }
  /* every valve comes out equally loud to the ear (low sound counts for less); the big one is allowed a little more */
  var a = new F(), b = 0, W = Math.floor(0.03 * sr), mx = 0; for (i = 0; i < N; i++) { a.p(o[i], 700, 0.6); var h = a.h + 0.45 * a.l; b += (h * h - b) / W; if (b > mx) mx = b; }
  var G = 0.21 * { stock: 0.62, sharp: 1.1, trumpet: 1, sequential: 1.0, big50: 1.15 }[kind] * (0.45 + 0.55 * pr) / Math.sqrt(mx + 1e-12), end = Math.floor(0.004 * sr); for (i = 0; i < N; i++) { var v = o[i] * G * Math.min(1, (N - i) / end); o[i] = v / (1 + Math.abs(v) * 0.35); } return o;
};
/** the valve fitted to this car, at two pressures and two takes each: [hard, hard, soft, soft]; one take per call of go(), so nothing hitches. null = nothing to draw (no turbo, flutter, silent) */
TGKDSP.air = function (car, vent, kit, sr) {
  var c = TGKDSP.CARS[car] || TGKDSP.CARS.sentinel, t = kit === 'none' ? null : c.turbo; if (!t && kit !== 'small' && kit !== 'big') return null; var sz = kit === 'small' ? 0.75 : kit === 'big' ? 1.35 : t.size || 1, k = vent || (t && t.vent === 'flutter' ? 'flutter' : 'stock'); if (k === 'flutter' || k === 'silent') return null;
  var bv = c.bv || { p: 1, air: 1, twin: 0 }, key = [k, sz, k === 'stock' ? JSON.stringify(bv) : 0, sr, TGKDSP.VAR].join('|'), M = TGKDSP._air || (TGKDSP._air = {}), A = M[key] || (M[key] = []), p = Math.pow(sz, k === 'stock' ? -0.6 : -0.35) * (k === 'stock' ? bv.p : 1);
  return { a: A, go: function () { var q = [[1, 1], [1, 2], [0.45, 3], [0.45, 4]][A.length]; if (q) A.push(TGKDSP.bov(k, q[0], p, bv, sr, q[1])); return A.length > 3; } };
};
