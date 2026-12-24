import json,re,os
s=open('/tmp/work/wt_s3/base.html').read()
def rp(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a[:90]); s=s.replace(a,b)
i=s.index("  /** cfg: cyl (count), off[]");j=s.index("  /* Tire: rubber stick-slip");s=s[:i]+open('eng3.js').read()+s[j:]
i=s.index("/* one engine per car: cylinders, firing order, pipe lengths");k="  return R;\n})();\n";j=s.index(k,i)+len(k);s=s[:i]+open('cars.js').read()
S0=open('/tmp/work/wt_s3/base.html').read();tail=S0[S0.index(k,S0.index("/* one engine per car: cylinders, firing order"))+len(k):]
ir=json.load(open('ir2.json'));G=json.load(open('gains.json')) if os.path.exists('gains.json') else {}
s+="(function (G) { for (var k in G) TGKDSP.CARS[k].gain = G[k]; })(%s);       /* every engine at the same loudness flat out */\n"%json.dumps(G)
s+="""/* measured exhaust responses (24 kHz, 16 bit), one per engine family, made from the responses in engine-sim, Copyright (c) 2022 AngeTheGreat (Ange Yaghi), MIT License (https://github.com/ange-yaghi/engine-sim), with their ringing evened out (tools/sound-3/ird.py). See THIRD_PARTY_NOTICES.txt */
TGKDSP.IR = %s;
/** one car's exhaust as a stereo response, stretched to the length of its system; the two sides differ slightly, as two pipes do */
TGKDSP.exhaust = function (ctx, cfg) {
  var M = TGKDSP._ir || (TGKDSP._ir = {}), key = cfg.ir.k, a = M[key], i, v; if (!a) { var b = atob(TGKDSP.IR[key]), n = b.length >> 1; a = M[key] = new Float32Array(n); for (i = 0; i < n; i++) { v = b.charCodeAt(2 * i) | (b.charCodeAt(2 * i + 1) << 8); a[i] = (v > 32767 ? v - 65536 : v) / 32768; } }
  var sr = ctx.sampleRate, st = cfg.ir.s, N = Math.ceil(0.09 * sr), buf = ctx.createBuffer(2, N, sr), ch, e = 0, H = [];
  for (ch = 0; ch < 2; ch++) { var d = buf.getChannelData(ch), r = 24000 / sr / (st * (ch ? 1.03 : 1)); H.push(d); for (i = 0; i < N; i++) { var x = i * r, q = Math.floor(x); if (q + 1 >= a.length) break; d[i] = a[q] + (a[q + 1] - a[q]) * (x - q); } }
  for (i = 0; i < N; i++) e += H[0][i] * H[0][i] + H[1][i] * H[1][i]; e = Math.sqrt(2 / e); for (i = 0; i < N; i++) { H[0][i] *= e; H[1][i] *= e; } return buf;
};
"""%json.dumps(ir)+tail
rp("(eng.tick()+(tb?tb.tick()*wt:0)","(eng.tick()+(tb?tb.tick()*wt*0.5:0)",2)       # turbo and blow-off sit under the engine
# worklet: a stereo exhaust output
rp("var oe=o[0][0],","var oxl=o[6][0],oxr=o[6][1],oe=o[0][0],")
rp("okl[k]=0;okr[k]=0;}return true;}var t0","okl[k]=0;okr[k]=0;oxl[k]=0;oxr[k]=0;}return true;}var t0")
rp("pe=0,pf=0,pr=0,pg=0,eng","pe=0,pf=0,pr=0,pg=0,pxl=0,pxr=0,xa=0,xb=0,eng")
rp("*lv;b=tf.tick();c=tr.tick();","*lv;xa=(eng.eA*0.8+eng.eB*0.45)*lv;xb=(eng.eB*0.8+eng.eA*0.45)*lv;oxl[k]=(pxl+xa)*0.5;oxl[k+1]=xa;oxr[k]=(pxr+xb)*0.5;oxr[k+1]=xb;pxl=xa;pxr=xb;b=tf.tick();c=tr.tick();")
rp("*lv;of[k]=tf.tick();","*lv;oxl[k]=(eng.eA*0.8+eng.eB*0.45)*lv;oxr[k]=(eng.eB*0.8+eng.eA*0.45)*lv;of[k]=tf.tick();")
rp("okl[k]===okl[k]&&okr[k]===okr[k])","okl[k]===okl[k]&&okr[k]===okr[k]&&oxl[k]===oxl[k]&&oxr[k]===oxr[k])")
rp("okl[k]=0;okr[k]=0;}build(carId);","okl[k]=0;okr[k]=0;oxl[k]=0;oxr[k]=0;}build(carId);")
rp("cfg.red*(S[31]?1.205:0.992)","cfg.red*0.992")
rp("eng.cfg.misfire=0.01+0.3*S[4]","eng.cfg.misfire=0.3*S[4]")
# graph
rp("numberOfOutputs: 6, outputChannelCount: [1, 1, 1, 1, 1, 1]","numberOfOutputs: 7, outputChannelCount: [1, 1, 1, 1, 1, 1, 2]")
rp("model.g.connect(exLow);","model.g.connect(exLow); model.xg = g(1); model.cv = ctx.createConvolver(); model.cv.normalize = false; model.setIR(); nd.connect(model.cv, 6); model.cv.connect(model.xg); model.xg.connect(model.g);")
rp("model = { on: false,","model = { setIR: function () { if (!this.cv || this.irOf === curId) return; this.irOf = curId; var C = TGKDSP.CARS; this.cv.buffer = TGKDSP.exhaust(ctx, C[curId] || C.sentinel); }, on: false,")
rp("model.post({ car: curId }); } catch","model.setIR(); model.post({ car: curId }); } catch")
# --- gear changes
i=s.index("  Gearbox.prototype.ctl = function");j=s.index("  Gearbox.prototype.tick = function",i);s=s[:i]+open('gear.js').read()+s[j:]
rp("var TGKAudio = (function () {","""/* One gearbox for the whole car: the engine sound, the dash gauge, the gear readout and the shift flame all read this, so they change gear together. (engines 3)
   Revs are road speed times the gear's ratio, nothing else: V[g] is the road speed (mph) at the red line in each gear, so an upshift drops the revs by exactly the step between the two gears.
   It shifts up at the red line; down when the revs have fallen to about three quarters (coasting) or sooner with the throttle open. */
var TGKBox = { g: 1, at: 0, hold: false, V: [0, 35, 66, 96, 124, 148, 175],
  step: function (mph, thr) { var V = this.V, t = (typeof performance !== 'undefined' ? performance.now() : Date.now()) / 1000, g = this.g; if (t < this.at) this.at = t; if (mph < 6) return this.g = 1;
    if (this.hold) return g; if (t - this.at < 0.38) return g;
    if (g < 6 && mph >= V[g] * 0.985) { do g++; while (g < 6 && mph >= V[g]); } else if (g > 1 && mph < V[g - 1] * (thr > 0.6 ? 0.82 : 0.72)) { g--; while (g > 1 && mph < V[g - 1] * 0.5) g--; }
    if (g !== this.g) { this.g = g; this.at = t; } return g; },
  frac: function (mph, thr) { var f = mph / this.V[this.g]; return Math.min(1.02, this.g === 1 ? Math.max(f, 0.13 + 0.30 * thr) : f); } };       /* first gear: the clutch slips until the car has caught up */
var TGKAudio = (function () {""")
a=s.index("      if (model.on && !st.simGear) { var mg = model.gear || gear");b=s.index("      if (st.reverse) target = 950 + mph * 120;",a)
s=s[:a]+"""      if (!st.simGear) { TGKBox.hold = st.spin > 0.2 || !onGround || !!st.reverse || !!(st.tire && (st.tire.lock > 0.3 || st.tire.spin > 0.3)); gear = TGKBox.step(mph, thr); if (gear !== S.gear2) { if (S.gear2 && S.mph > 20 && !model.on) event(gear > S.gear2 ? 'shiftUp' : 'shiftDown', thr, now); if (gear > S.gear2 && thr > 0.3) S.shiftAt = now; S.gear2 = gear; } }
      var target = Math.max(850, 6500 * TGKBox.frac(mph, thr));
"""+s[b:]
rp("if (gear !== S.gear) { var up = gear > S.gear;","if (st.simGear && gear !== S.gear) { var up = gear > S.gear;")
rp("      if (thr < 0.1 && onGround && mph >= 6) target *= 0.93;                    // lifting: engine braking\n","")
rp("if (enabled && flames.length && tier > 0) {\n        var gear = 1; while (gear < 6 && mph >= GEARS[gear]) gear++;","if (enabled && flames.length && tier > 0) {\n        var gear = TGKBox.g;")
rp("mph) : mph), gi = 1; while (gi < 6 && mph >= GEARS[gi]) gi++; var PT = simPowertrain(), lo = gi > 1 ? GEARS[gi - 1] : 0, hi = GEARS[gi] || (lo + 40), fr = C.clamp((mph - lo * 0.72) / Math.max(1, hi - lo * 0.72), 0, 1),".replace("mph) : mph)","mph * 1.609344 : mph)"),"mph * 1.609344 : mph), wT = (lastBits & B.THR) ? 1 : 0, gi = TGKBox.step(mph, wT); var PT = simPowertrain(), fr = C.clamp((TGKBox.frac(mph, wT) - 0.13) / 0.87, 0, 1),")
rp("    var gi = 1; while (gi < 6 && mph >= GEARS[gi]) gi++;\n    var PT2","    var gT = (lastBits & B.THR) ? 1 : 0, gi = TGKBox.step(sim.speedMph(), gT);\n    var PT2")
rp("C.clamp((mph - GEARS[gi - 1]) / (GEARS[gi] - GEARS[gi - 1] > 500 ? 40 : GEARS[gi] - GEARS[gi - 1]), 0, 1));","C.clamp((TGKBox.frac(sim.speedMph(), gT) - 0.13) / 0.87, 0, 1));")
rp("if (st.simGear && gear !== model.gPrev) model.rpmW = target;","if (gear !== model.gPrev) model.rpmW = target;")
# --- the engine goes round the loudness limiter: it was squeezing every single pulse
rp("bus.connect(master);  ","bus.connect(master); var ebus = ctx.createGain(); ebus.gain.value = 0; var soft = ctx.createWaveShaper(), sIn = ctx.createGain(); sIn.gain.value = 0.5; soft.curve = (function () { var n = 2049, c = new Float32Array(n), i, x, a; for (i = 0; i < n; i++) { x = (i * 2 / (n - 1) - 1) * 2; a = Math.abs(x); c[i] = a < 0.9 ? x : (x < 0 ? -1 : 1) * (0.9 + 0.4 * Math.tanh((a - 0.9) / 0.4)); } return c; })(); ebus.connect(sIn); sIn.connect(soft); soft.connect(master2);       /* clean up to well above normal running; only a freak peak is rounded off */  ")
rp("function cabin(layer, lpHz, boomHz, boomDb, wetGain) {","function cabin(layer, lpHz, boomHz, boomDb, wetGain, to) { to = to || bus;")
rp("layer.connect(d); d.connect(bus);","layer.connect(d); d.connect(to);");rp("bm.connect(wg); wg.connect(bus);","bm.connect(wg); wg.connect(to);")
rp("cabin(engL, 1100, 95, 4, 0.6);","cabin(engL, 1100, 95, 4, 0.6, ebus);")
rp("set(bus.gain, on, now, 0.12);","set(bus.gain, on, now, 0.12); set(ebus.gain, on, now, 0.12);")
rp("if (!on) set(bus.gain, 0, T(), 0.08);","if (!on) { set(bus.gain, 0, T(), 0.08); set(ebus.gain, 0, T(), 0.08); }")
rp("S.gear = 1; S.mph = 0; model.gear = 1;","S.gear = 1; S.gear2 = 1; S.mph = 0; TGKBox.g = 1;")
rp("if (!demoWas) { set(bus.gain, 0, T(), 0.25);","if (!demoWas) { set(bus.gain, 0, T(), 0.25); set(ebus.gain, 0, T(), 0.25);")
# --- the recorded engines
SND=json.load(open('snd.json'));PG=json.load(open('pgain.json')) if os.path.exists('pgain.json') else {}
rp("return { Report: Report, Crash: Crash, Engine: Engine,","return { Report: Report, Sweep: Sweep, Crash: Crash, Engine: Engine,")
rp("numberOfOutputs: 7, outputChannelCount: [1, 1, 1, 1, 1, 1, 2]","numberOfOutputs: 8, outputChannelCount: [1, 1, 1, 1, 1, 1, 2, 2]")
rp("var oxl=o[6][0],oxr=o[6][1],","var oxl=o[6][0],oxr=o[6][1],pl=o[7][0],pr2=o[7][1],")
rp("oxl[k]=0;oxr[k]=0;}return true;}var t0","oxl[k]=0;oxr[k]=0;pl[k]=0;pr2[k]=0;}return true;}var t0")
rp("var bad=false;","if(sw){for(k=0;k<n;k++){sw.tick(eng.rpm,eng.ld.y,eng.cutT>0,eng.bark,S[4],sampleRate);pl[k]=sw.oL*lv;pr2[k]=sw.oR*lv;}}else for(k=0;k<n;k++){pl[k]=0;pr2[k]=0;}var bad=false;")
rp("okr[k]===okr[k]&&oxl[k]===oxl[k]","okr[k]===okr[k]&&pl[k]===pl[k]&&oxl[k]===oxl[k]")
rp("pxl=0,pxr=0,xa=0,xb=0,eng","pxl=0,pxr=0,xa=0,xb=0,sw=null,sd=null,eng")
rp("gb=new D.Gearbox(c.box||{},eng,tb);}","gb=new D.Gearbox(c.box||{},eng,tb);if(sd&&sd.k===c.snd){eng.pcm=1;sw=new D.Sweep(sd,c.size);}else sw=null;}")
rp("if(m.car){carId=m.car;build(carId);}","if(m.pcm){sd=m.pcm;build(carId);}if(m.car){carId=m.car;build(carId);}")
rp("model.cv.connect(model.xg);","model.cv.connect(model.xg); model.pg = g(0); model.lo = ctx.createBiquadFilter(); model.lo.type = 'lowshelf'; model.lo.frequency.value = 150; model.hi = ctx.createBiquadFilter(); model.hi.type = 'highshelf'; model.hi.frequency.value = 2600; nd.connect(model.pg, 7); model.pg.connect(model.lo); model.lo.connect(model.hi); model.hi.connect(model.g);")
rp("model.node = nd; model.on = true;","model.node = nd; model.on = true; model.pcm();")
rp("model = { setIR: function () {","""model = { pcm: function () { var c = TGKDSP.CARS[curId] || TGKDSP.CARS.sentinel, k = c.snd, d = TGKDSP.SND[k], me = this; if (!this.node || !this.pg) return; if (d) { this.pg.gain.value = c.pg || 0.6; this.lo.gain.value = (c.tone || [0, 0])[0]; this.hi.gain.value = (c.tone || [0, 0])[1]; }
        if (!d || this.pk === k || typeof fetch !== 'function') return; this.pk = k;       /* fetched once per kind of engine; until it is here, or if it cannot be had, the modeled engine plays */
        fetch('assets/engines/' + k + '.mp3').then(function (r) { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(function (b) { return new Promise(function (ok, no) { var q = ctx.decodeAudioData(b, ok, no); if (q && q.catch) q.catch(no); }); }).then(function (a) {
          if (me.pk !== k) return; var sr = a.sampleRate, L = a.getChannelData(0), R = a.numberOfChannels > 1 ? a.getChannelData(1) : L, i, m = 0, at = 0, N = Math.floor(0.13 * sr); for (i = 0; i < N; i++) if (Math.abs(L[i]) > m) { m = Math.abs(L[i]); at = i; }       /* the click at the start shows how much silence this browser's decoder added */
          var part = function (s) { var t0 = at / sr - 0.05 + s[0], T = s[1], l = Math.log(s[3] / s[2]), a0 = Math.floor(t0 * sr), len = Math.floor(T * sr), p = [], r = [], n, t; for (n = 0; ; n++) { t = T / l * Math.log(1 + 120 * n * l / (s[2] * T)); if (!(t < T)) break; p.push(t * sr + t0 * sr - a0); r.push(s[2] * Math.exp(l * t / T)); } return { L: L.slice(a0, a0 + len + 8), R: R.slice(a0, a0 + len + 8), p: new Float32Array(p), r: new Float32Array(r) }; };
          var on = part(d.on), off = part(d.off); me.node.port.postMessage({ pcm: { k: k, on: on, off: off } }, [on.L.buffer, on.R.buffer, off.L.buffer, off.R.buffer]); me.ready = k; }).catch(function () { if (me.pk === k) me.pk = null; }); }, setIR: function () {""")
rp("model.setIR(); model.post({ car: curId }); } catch","model.setIR(); model.pcm(); model.post({ car: curId }); } catch")
rp("model: function () { return { on: model.on,","model: function () { return { pcm: model.ready || null, on: model.on,")
s=s.replace("/** one car's exhaust as a stereo","/* the recorded sweeps in assets/engines/: [start (s), length (s), first rpm, last rpm]; the revs change at a steady rate per second */\nTGKDSP.SND = %s;\n(function (G) { for (var k in G) TGKDSP.CARS[k].pg = G[k]; })(%s);\n/** one car's exhaust as a stereo"%(json.dumps(SND),json.dumps(PG)),1)
# real red lines: the top of each gear is the engine's own red line, not 22%% past it
rp("var red = (MRED[curId] || 6900) * 1.22,","var red = MRED[curId] || 6900,")
rp("rpmM = Math.min(850 + (model.rpmW / P.rs - 850) * (red - 850) / (st.simGear ? 5950 : 5650),","rpmM = Math.min(850 + (model.rpmW / P.rs - 850) * (red * (st.simGear ? 1 : 0.985) - 850) / (st.simGear ? 5950 : 5650),")
rp("red * (0.93 + 0.035 * Math.sin(now * 5.3)","red * (0.94 + 0.03 * Math.sin(now * 5.3)")
# sound packs keep the engine they are named after
rp("four: 'ember', v10: 'phantom', v12: 'corvid'","four: 'four', v10: 'phantom', v12: 'v12'")
# the older fallback voices follow the corrected engines too
def ent(txt,key):
    m=re.search(r'(?<![\w])'+key+r': \{',txt);a=m.end()-1;d=0
    for q in range(a,len(txt)):
        d+=(txt[q]=='{')-(txt[q]=='}')
        if d==0:return m.start(),a,q+1
for name in('PROFILES','ENG'):
    a=s.index("    var %s = {\n"%name);b=s.index("\n    };",a);T=s[a:b];K={k:T[ent(T,k)[1]:ent(T,k)[2]] for k in('kestrel','corvid','ember','starter')}
    x,y,z=ent(T,'corvid');T=T[:y]+K['starter']+T[z:];x,y,z=ent(T,'ember');T=T[:y]+K['starter']+T[z:];x,y,z=ent(T,'starter');T=T[:y]+K['kestrel']+T[z:]
    h="    var %s = {\n"%name;T=T.replace(h,h+"      four: %s, v12: %s,\n"%(K['ember'],K['corvid']),1);s=s[:a]+T+s[b:]
rp("blurb: 'Long hood, cab set back, twin-turbo six. A four-door that drives like a coupe.'","blurb: 'Long hood, cab set back, turbo five. A four-door that drives like a coupe.'")
open('/tmp/work/wt_s3/index.html','w').write(s);print('ok',len(s)-len(S0))
