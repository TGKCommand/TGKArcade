"""Puts the real engines (assets/engines/real.js) into index.html and rally.html. Run again after real.js changes: only its stamp is renewed."""
import re,hashlib
v=hashlib.sha1(open('assets/engines/real.js','rb').read()).hexdigest()[:8]
for f in ('index.html','rally.html'):
    b=open(f).read()
    if 'assets/engines/real.js' in b: b=re.sub(r'assets/engines/real\.js\?v=\w+','assets/engines/real.js?v='+v,b);open(f,'w').write(b);print(f,'stamp',v);continue
    def R(a,c,n=1):
        global b
        assert b.count(a)==n,(f,b.count(a),a[:90]);b=b.replace(a,c)
    i=b.index('function TGKDSP(fs)');j=b.rindex('<script',0,i);b=b[:j]+'<script src="assets/engines/real.js?v=%s"></script>\n'%v+b[j:]
    # the audio thread: with the recording playing, the made engine, turbo whistle, valve and box are silent; what was bought (turbo kit, valve, flames) still sounds
    R("gb0=1,aT=0","gb0=1,rl=0,aT=0")
    R("t.red=c.red;t.air=air?1:0;}","t.red=c.red;t.air=air?1:0;if(rl){if(!KITS[kit]){t.whistle=0;t.rush=0;}if(!v){t.vent='atmo';if(!air)t.bov=0;}}}")
    R("if(sd&&sd.k===c.snd){","if(rl){eng.pcm=1;sw=null;}else if(sd&&sd.k===c.snd){")
    R("if(m.air!==undefined)air=m.air;","if(m.real!==undefined&&m.real!==rl){rl=m.real;build(carId);}if(m.air!==undefined)air=m.air;")
    R("eng.selfPop=S[9]?1:0;","eng.selfPop=S[9]&&!rl?1:0;")
    R("gb.tick())*wg" if f[0]=='r' else "gb.tick()*wg","(rl?0:gb.tick()))*wg" if f[0]=='r' else "(rl?0:gb.tick())*wg",2)
    # the page's side
    R("try { model.setIR(); model.pcm(); model.post({ car: curId }); valve(); } catch (e) { }","try { model.setIR(); if (model.real) model.real.car(window.TGKReal.engine(curId, engOver)); if (!(model.real && model.real.key())) model.pcm(); model.post({ car: curId }); valve(); } catch (e) { }")
    R("model.node = nd; model.on = true; model.pcm(); model.post({ car: curId });","""model.node = nd; model.on = true; model.post({ car: curId });
          try { if (window.TGKReal && window.TGKReal.on()) { model.real = window.TGKReal.create(ctx, model.g, function (on, failed) { model.rl = on; model.post({ real: on }); if (failed) model.pcm(); valve(); }); model.real.car(window.TGKReal.engine(curId, engOver)); } } catch (e) { model.real = null; }       /* (real engines) a real car, recorded: assets/engines/real.js */
          if (!(model.real && model.real.key())) model.pcm();""")
    R("model.slow = e.data.slow;","model.slow = e.data.slow; if (model.real) model.real.stop();")
    R("if (!model.node) return; var v = boWant","if (!model.node) return; if (model.rl && boWant === 'stock') { if (vaT) clearTimeout(vaT); vaT = null; model.air = 1; model.post({ vent: null }); model.real.valve().then(function (a) { if (model.rl && boWant === 'stock') model.post({ air: a, vent: null }); }).catch(function () { }); return; } var v = boWant")
    R("        model.post({ s: [rpmM, thr","        if (model.rl) { if (on) model.real.drive((rpmM - 850) / (red - 850), thr, gear, mph < 6, (1 - 0.12 * damage) * ((EXMOD[curEx] || {}).level || 1)); else model.real.sleep(); }\n        model.post({ s: [rpmM, thr")
    R("S.tsAt = now; model.post({ cut: 0.04,","S.tsAt = now; if (model.rl) model.real.cut(0.04); model.post({ cut: 0.04,")
    R("if (name === 'pulse') { model.post(","if (name === 'pulse') { if (model.rl) model.real.cut(bg ? 0.06 : 0.034); model.post(")
    R("if (name === 'launchBang') { model.post(","if (name === 'launchBang') { if (model.rl) model.real.cut(0.09); model.post(")
    R("if (!on) { set(bus.gain, 0, T(), 0.08); set(ebus.gain, 0, T(), 0.08); }","if (!on) { if (model.rl) model.real.sleep(); set(bus.gain, 0, T(), 0.08); set(ebus.gain, 0, T(), 0.08); }")
    R("model.post({ s: [900, 0, 1, 0, 0, 0, 1, 0, 1, 0, 1, 0, 0, 0, 0, 0, 0, 20] }); }","model.post({ s: [900, 0, 1, 0, 0, 0, 1, 0, 1, 0, 1, 0, 0, 0, 0, 0, 0, 20] }); if (model.rl) setTimeout(function () { if (!demoTimer && !active) model.real.sleep(); }, 900); }")
    R("return { pcm: model.ready || null,","return { real: model.real && model.real.ready() || null, pcm: model.ready || null,")
    open(f,'w').write(b);print(f,'done',v)
