s=open('/tmp/mg/dsp.js').read()
def rp(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a[:90]); s=s.replace(a,b)
# --- backfire: a layered report on its own path, not muffled with the engine note
rp("  function Crash() {","""  /* Report (sound 2): fuel going off in the open end of the pipe. The crack (a hard-edged shock, a few ms), the bark of the pipe, a chest thump that drops in pitch, and for a big one the whoomph of the flame. a: how hard, big 0..1 */
  function Report() { this.V = []; for (var i = 0; i < 5; i++) this.V.push({ a: 0, t: 9, big: 0, ph: 0, l1: new LP(2300), l2: new LP(430), l3: new LP(430), b1: new SVF(), b2: new SVF(), pit: 1 }); this.i = 0; }
  Report.prototype.hit = function (a, big) { var v = this.V[this.i]; this.i = (this.i + 1) % this.V.length; v.a = a; v.big = big; v.t = 0; v.ph = 0; v.pit = 0.86 + 0.3 * rnd(); };
  Report.prototype.tick = function () { var y = 0, i, v, t, dt = 1 / fs, n; for (i = 0; i < this.V.length; i++) { v = this.V[i]; if (v.t > 0.9) continue; t = v.t; v.t += dt; n = rnd() * 2 - 1; var big = v.big, at = Math.min(1, t / 0.0004);
      var crack = (n - v.l1.p(n)) * Math.exp(-t / (0.0030 + 0.003 * big)) * 1.15, bark = v.b1.bp(n, (420 + 1150 * Math.exp(-t / 0.018)) * v.pit, 1.1) * Math.exp(-t / (0.020 + 0.045 * big)) * 1.5 + v.b2.bp(n, 2300 * v.pit, 1.4) * Math.exp(-t / 0.011) * 0.7;
      v.ph += (46 + 165 * Math.exp(-t / 0.020)) * v.pit * dt; var th = Math.sin(TAU * v.ph) * Math.exp(-t / (0.040 + 0.085 * big)) * (0.62 + 0.55 * big), wh = big > 0.45 ? v.l3.p(v.l2.p(n)) * Math.min(1, t / 0.012) * Math.exp(-t / (0.09 + 0.10 * big)) * 3.4 * big : 0;
      var q = (crack + bark + th + wh) * at * v.a; y += q; } return y / (1 + Math.abs(y) * 0.45); };
  function Crash() {""")
rp("return { Crash: Crash,","return { Report: Report, Crash: Crash,")
# --- turbo voice
rp("f = (1200 + 2900 * Math.pow(this.w, 1.2)) / Math.sqrt(sz) * jit;","f = (1500 + 4300 * Math.pow(this.w, 1.25)) / Math.sqrt(sz) * jit;")
rp("var whs = Math.sin(TAU * this.ph) + 0.35 * Math.sin(TAU * this.ph2) + this.f1.bp(nz, f, 14) * 0.5;","this.wa = (this.wa || 0) + ((0.75 + 0.5 * rnd()) - (this.wa || 0)) * dt / 0.012; var whs = Math.sin(TAU * this.ph) * 0.42 * this.wa + 0.10 * Math.sin(TAU * this.ph2) + this.f1.bp(nz, f, 20) * 1.7;       /* (sound 2) mostly air singing through the wheel, only a little pure tone */")
rp("this.w * this.w * (0.25 + 0.75 * load) * wmod * 0.010","this.w * this.w * (0.25 + 0.75 * load) * wmod * 0.013")
rp("y += this.f2.bp(nz, 700 + 900 * this.w, 2.5) * this.p * 0.02","y += this.f2.bp(nz, 800 + 1500 * this.w, 1.3) * this.p * 0.026")
# --- flutter: hard chops that slow down
i=s.index("      var ph = this.sPh, puff = ph < 0.3"); j=s.index("      wmod = 0.3 + 0.7 * (1 - this.sEnv);",i)
s=s[:i]+"""      var ph = this.sPh, tms = ph * this.sGap, puff = tms < 0.0035 ? tms / 0.0035 : Math.exp(-(tms - 0.0035) / (0.017 * sz)), pk = 1 / Math.sqrt(sz);       /* (sound 2) 'stu-tu-tu': the wheel stalls all at once (a hard edge), and the slug of air is gone in about 20 ms */
      this.sEnv = puff; this.sLvl += (Math.pow(rel, 0.38) - this.sLvl) * dt / 0.02;
      var hs = this.f4.bp(nz2, (620 + 700 * puff) * pk, 1.5) * 1.25 + this.f5.bp(nz2, (1700 + 1500 * puff) * pk, 1.4) * 1.0 + this.f6.bp(nz2, 4300 * pk, 1.2) * 0.42 * puff + Math.sin(TAU * 165 * pk * tms) * Math.exp(-tms / 0.014) * 0.55;
      y += hs * puff * this.sA * this.sLvl * 0.46 * (o.bov === undefined ? 1 : o.bov);
"""+s[j:]
rp("(o.surgeGap || 0.075) * sz / Math.pow(Math.max(rel, 0.1), 0.22)","(o.surgeGap || 0.052) * sz / Math.pow(Math.max(rel, 0.05), 0.24)")
rp("this.sGap = (o.surgeGap || 0.075) * sz; this.sA = 1;","this.sGap = (o.surgeGap || 0.052) * sz; this.sA = 1;"); rp("this.sP *= 0.7; this.w *= 0.94; if (rel < 0.07)","this.sP *= 0.78; this.w *= 0.955; if (rel < 0.06)")
# --- blow-off: a snap as the valve opens, more bite, and the piston stuttering shut
rp("      y += hiss * jl * 0.24 *","      this.vAge = this.bp0 !== this.vB0 || this.vx < 0.02 && Pb > 0.9 * this.bp0 ? 0 : (this.vAge || 0) + dt; this.vB0 = this.bp0; var pr = Pb / (this.bp0 || 1), stut = pr < 0.34 ? 1 - 0.72 * clamp01((0.34 - pr) / 0.12) * (0.5 + 0.5 * Math.sin(TAU * (this.stP = (this.stP || 0) + (17 + 40 * pr) * dt))) : (this.stP = 0, 1), snap = Math.exp(-this.vAge / 0.010); hiss = hiss * stut * (1 + 0.45 * snap) + this.f5.bp(nz2, 5200 / Math.sqrt(sz), 1.1) * 0.45 * stut * vj + Math.sin(TAU * 130 * this.vAge) * snap * 0.45;       /* (sound 2) */\n      y += hiss * jl * 0.25 *")
open('/tmp/snd/dsp2.js','w').write(s)
