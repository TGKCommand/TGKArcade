import re
s=open('/tmp/mg/cur.html').read(); src=open('/tmp/snd/patch.py').read()
def rp(a,b,n=1):
    global s
    c=s.count(a); assert c==n,(c,a[:110]); s=s.replace(a,b)
surge0=s[s.index("    if (this.surge) {\n"):s.index("    /* ---- blow-off valve to atmosphere ---- */")]
body=src.split("# --- flutter",1)[0].split("# --- backfire",1)[1]; exec("# "+body)
bov=src.split("# --- blow-off",1)[1].split("open('/tmp/snd/dsp2.js'",1)[0]; exec("# "+bov)
assert s[s.index("    if (this.surge) {\n"):s.index("    /* ---- blow-off valve to atmosphere ---- */")]==surge0; print('flutter code unchanged')
# audio thread
rp("cr=new D.Crash(),cx=0,S=","cr=new D.Crash(),rep=new D.Report(),tsT=0,cx=0,S=")
rp("if(m.bang)eng.bang(m.bang);","if(m.spk)eng.bang(m.spk);if(m.bang){eng.bang(m.bang*0.5);rep.hit(m.bang,m.big||0);}")
rp("gb.ctl(dt,S[0],thr,S[2]);limT-=dt;","gb.ctl(dt,S[0],thr,S[2]);if(S[30]){tsT+=dt;if(tb){tb.load=Math.min(1,0.45+tsT*0.25);tb.rpm=5600;}}else tsT=0;limT-=dt;")
rp("(eng.tick()+(tb?tb.tick()*wt:0)+gb.tick()*wg)*lv","(eng.tick()+(tb?tb.tick()*wt:0)+gb.tick()*wg+rep.tick()*0.95)*lv",2)
rp("kb=new D.Kerb();cr=new D.Crash();pe=","kb=new D.Kerb();cr=new D.Crash();rep=new D.Report();pe=")
# the game's side
rp(".concat(st.kerbW && og ? st.kerbW : [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]) });",".concat(st.kerbW && og ? st.kerbW : [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]).concat([st.twoStep ? 1 : 0]) });")
rp("lerp(850, 4300, thr) + ((st.twoStep || st.stand) ? 170 * Math.sin(now * 37) : 0)","lerp(850, st.twoStep ? 4700 : 4300, thr) + (st.twoStep ? 260 * Math.sin(now * 37) : st.stand ? 170 * Math.sin(now * 37) : 0)")
rp("model.post({ cut: 0.04, bang: popsOn && P.pop > 0 ? 0.4 : 0 });","model.post({ cut: 0.04, spk: popsOn && P.pop > 0 ? 0.4 : 0 });")
rp("if (name === 'pop') { model.post({ bang: clamp(mag, 0.3, 1) }); return; } if (name === 'pulse') { model.post({ cut: 0.045, bang: 0.6 + 0.4 * clamp(mag, 0, 1) }); return; } if (name === 'bang' || name === 'shiftBang') { model.post({ bang: clamp(mag, 0.4, 1) }); return; }",
"var bg = !!(extra && extra.big), rq0 = Math.random(); if (name === 'pop') { model.post({ bang: (bg ? 0.95 : 0.22 + 0.4 * rq0) * (0.75 + 0.25 * clamp(mag, 0, 1)), big: bg ? 0.7 : 0.05 + 0.2 * Math.random() }); return; } if (name === 'pulse') { model.post({ cut: bg ? 0.06 : 0.034, bang: bg ? 1.05 : 0.42 + 0.38 * rq0, big: bg ? 0.75 : 0.12 + 0.2 * Math.random() }); return; } if (name === 'bang' || name === 'shiftBang') { model.post({ bang: clamp(mag, 0.4, 1) * 0.9, big: 0.4 }); return; }       /* (sound 2) a flame that is big to the eye is big to the ear */")
rp("model.post({ cut: 0.09, bang: 1.5 }); tone(now, { f: 75, f2: 34, peak: 0.45, atk: 0.004, dec: 0.32, dest: punch }); return;","model.post({ cut: 0.09, bang: 1.35, big: 1 }); return;")
rp("bang(0.35, 'pulse'); }","bang(0.35, 'pulse', big > 0.78); st.nextPulse = T + (big > 0.78 ? 0.095 : 0.048 + 0.045 * rnd()); }")
rp("{ fire('pulse'); st.nextPulse = T + 0.07 + rnd() * 0.09; }","fire('pulse');")
rp("else if (kind === 'pop') { var p = Math.floor(rnd() * n); burst(p, 0.16 + 0.30 * mag * rnd(), 0.05 + 0.03 * rnd(), 0.17, 0.95); if (rnd() < 0.25) puff(p, 0.3); bang(mag, 'pop'); }","else if (kind === 'pop') { var p = Math.floor(rnd() * n), bp = rnd() < (T - (st.lift || -9) < 1.6 ? 0.2 : 0.05); burst(p, bp ? 0.45 + 0.3 * mag * rnd() : 0.16 + 0.30 * mag * rnd(), bp ? 0.10 : 0.05 + 0.03 * rnd(), bp ? 0.26 : 0.17, 0.95); if (rnd() < 0.25) puff(p, 0.3); bang(mag, 'pop', bp); }")
rp("function bang(mag, kind) { if (opts.onBang) { try { opts.onBang(mag, kind); }","function bang(mag, kind, big) { if (opts.onBang) { try { opts.onBang(mag, kind, big); }")
rp("st.nextPop = T + (0.4 + rnd() * 0.9) / rate; }","st.nextPop = T + (since < 2.3 ? (rnd() < 0.45 ? 0.028 + 0.03 * rnd() : (0.07 + 0.2 * rnd()) * (1 + since * 0.7)) : (0.4 + rnd() * 0.9) / rate); }")
rp("onBang: function (mag, kind) {","onBang: function (mag, kind, big) {")
i=s.index("onBang: function (mag, kind, big) {"); seg=s[i:i+420]; print(seg); assert seg.count("|| 'pop', mag);")==1; s=s[:i]+seg.replace("|| 'pop', mag);","|| 'pop', mag, undefined, { big: big });")+s[i+420:]
open('/tmp/snd/game.html','w').write(s); print('ok',len(s))
