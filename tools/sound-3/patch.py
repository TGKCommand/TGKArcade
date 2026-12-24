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
rp("if (mg < 6 && mph >= GEARS[mg] + 1.5) { mg++; model.gearAt = now; }","if (mg < 6 && mph >= GEARS[mg]) { mg++; model.gearAt = now; }")       # in step with the exhaust flame and its bang
rp("if (st.simGear && gear !== model.gPrev) model.rpmW = target;","if (gear !== model.gPrev) model.rpmW = target;")
# --- the engine goes round the loudness limiter: it was squeezing every single pulse
rp("bus.connect(master);  ","bus.connect(master); var ebus = ctx.createGain(); ebus.gain.value = 0; var soft = ctx.createWaveShaper(), sIn = ctx.createGain(); sIn.gain.value = 0.5; soft.curve = (function () { var n = 2049, c = new Float32Array(n), i, x, a; for (i = 0; i < n; i++) { x = (i * 2 / (n - 1) - 1) * 2; a = Math.abs(x); c[i] = a < 0.9 ? x : (x < 0 ? -1 : 1) * (0.9 + 0.4 * Math.tanh((a - 0.9) / 0.4)); } return c; })(); ebus.connect(sIn); sIn.connect(soft); soft.connect(master2);       /* clean up to well above normal running; only a freak peak is rounded off */  ")
rp("function cabin(layer, lpHz, boomHz, boomDb, wetGain) {","function cabin(layer, lpHz, boomHz, boomDb, wetGain, to) { to = to || bus;")
rp("layer.connect(d); d.connect(bus);","layer.connect(d); d.connect(to);");rp("bm.connect(wg); wg.connect(bus);","bm.connect(wg); wg.connect(to);")
rp("cabin(engL, 1100, 95, 4, 0.6);","cabin(engL, 1100, 95, 4, 0.6, ebus);")
rp("set(bus.gain, on, now, 0.12);","set(bus.gain, on, now, 0.12); set(ebus.gain, on, now, 0.12);")
rp("if (!on) set(bus.gain, 0, T(), 0.08);","if (!on) { set(bus.gain, 0, T(), 0.08); set(ebus.gain, 0, T(), 0.08); }")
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
