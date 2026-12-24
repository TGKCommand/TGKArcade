  /* (engines 4) The engine from a recording. Two long sweeps per engine, one with the throttle open and one shut, are cut at every engine cycle. The player lays whole cycles end to end, taken from
     the part of the sweep where the engine was turning at (nearly) these revs, and drives them from the crank's own phase: the pitch follows the revs exactly, through a gear change too, and the
     sound of each moment is a real moment of the sweep. No stretch is repeated straight after itself. d: { on: { L, R, p: Float32Array of cycle starts (samples), r: rpm of each cycle }, off: same } */
  function Sweep(d, size) { this.d = d; this.size = size || 1; this.v = [[null, null], [null, null]]; this.ph = 0; this.oL = 0; this.oR = 0; this.go = 0; this.gf = 0; this.mis = 1; this.last = [-99, -99]; }
  Sweep.prototype.pick = function (s, rpm, len) { var r = s.r, n = r.length, up = r[n - 1] > r[0], t = rpm * this.size, a = 0, b = n - 1, m; while (b - a > 1) { m = (a + b) >> 1; if ((r[m] < t) === up) a = m; else b = m; }
    var w = Math.max(3, Math.min(14, n * 0.02)), i = s === this.d.on ? 0 : 1, k, tr = 0; do { k = Math.round(a - len / 2 + (rnd() - 0.5) * 2 * w); k = Math.max(0, Math.min(n - len - 3, k)); } while (Math.abs(k - this.last[i]) < 2 && ++tr < 4); this.last[i] = k; return k; };
  function herm(a, x) { var i = x | 0, f = x - i, y0 = a[i - 1] || 0, y1 = a[i] || 0, y2 = a[i + 1] || 0, y3 = a[i + 2] || 0, c1 = 0.5 * (y2 - y0), c2 = y0 - 2.5 * y1 + 2 * y2 - 0.5 * y3, c3 = 0.5 * (y3 - y0) + 1.5 * (y1 - y2); return ((c3 * f + c2) * f + c1) * f + y1; }
  /** rpm, load 0..1, sr = output rate */
  Sweep.prototype.tick = function (rpm, load, cut, bark, miss, sr) {
    var d = this.d, dp = rpm / 120 / sr, wOn = cut ? 0.10 : Math.pow(load, 0.75) * (1 + 0.22 * bark), wOff = 1 - 0.85 * Math.min(1, wOn), k = 1 - Math.exp(-1 / (sr * (cut ? 0.004 : 0.012))), L = 0, R = 0, s, i, j, v, S, V, g; this.go += (wOn - this.go) * k; this.gf += (wOff - this.gf) * k; this.ph += dp;
    if (miss > 0) { if (rnd() < miss * dp * 1.5) this.mis = 0.25; this.mis += (1 - this.mis) / (sr * 0.02); }
    for (s = 0; s < 2; s++) { S = s ? d.off : d.on; V = this.v[s]; g = s ? this.gf : this.go; if (g < 0.004 && !V[0]) continue; var need = true, x;
      for (j = 0; j < 2; j++) { v = V[j]; if (!v) continue; v.q += dp; if (v.q >= v.n) { V[j] = null; continue; } if (v.q < v.n - v.x) need = false;
        i = v.q | 0; var a = S.p[v.k + i], b = S.p[v.k + i + 1], pos = a + (b - a) * (v.q - i), w = v.q < v.x ? v.q / v.x : (v.q > v.n - v.x ? (v.n - v.q) / v.x : 1); w = w * w * (3 - 2 * w); if (v.first && v.q < v.x) w = 1; L += herm(S.L, pos) * w * g; R += herm(S.R, pos) * w * g; }
      if (need) { var h = Math.max(2, Math.round(rpm / 120 * 0.075)), X = Math.max(1, Math.round(h * 0.4)); j = V[0] ? 1 : 0; if (!V[j]) { var old = V[1 - j], q0 = old ? old.q - Math.floor(old.q) : this.ph - Math.floor(this.ph); V[j] = { k: this.pick(S, rpm, h + X), q: q0, n: h + X, x: X, first: !old }; } } }
    if (this.ph > 1e6) this.ph -= 1e6; this.oL = L * this.mis; this.oR = R * this.mis; };
