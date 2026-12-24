s=open('base.html').read()
def rp(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a[:90]); s=s.replace(a,b)
i=s.index('/* the audio-thread half:'); s=s[:i]+open('bov.js').read()+s[i:]
# car stock valves and spool characters
rp("whistle: 0.55, rush: 1.3, vent: 'atmo', bov: 0.8 }","whistle: 0.8, rush: 1.3, vent: 'atmo', bov: 0.8, twin: 1.045 }",2)
rp("size: 1.2, whistle: 0.6, vent: 'flutter' }","size: 1.2, whistle: 0.8, vent: 'flutter', twin: 1.045 }")
rp("whistle: 0.75, rush: 1.2, vent: 'atmo', bov: 0.7 }","whistle: 0.9, rush: 1.2, vent: 'atmo', bov: 0.7, twin: 1.06 }")
rp("  var v8t = { ","  var v8t = { bv: { p: 0.74, air: 0.5, twin: 16, d: 1.25 }, ")
rp("  var i5 = { ","  var i5 = { bv: { p: 1.55, air: 4, twin: 0, d: 0.8 }, ")
rp("  var v6t = { ","  var v6t = { bv: { p: 1.05, air: 1.6, twin: 9, d: 0.95 }, ")
rp("KITS={small:{size:0.75,whistle:1.1,rush:1,vent:'atmo'},big:{size:1.35,whistle:0.9,rush:1.2,vent:'atmo'}}","KITS={small:{size:0.75,whistle:1.25,rush:0.8,vent:'atmo',f0:2700,f1:5600,lag:0.55},big:{size:1.35,whistle:3.7,rush:2.4,vent:'atmo',f0:1350,f1:4700,lag:1.5,howl:1}}")
# turbo: hand the vent to the drawn valve, new whistle
rp("this.ventOn = 1; this.bp = this.w; this.bp0 = this.w; this.vx = 0; this.vv = 0; } } }","this.hit = this.w; if (!o.air) { this.ventOn = 1; this.bp = this.w; this.bp0 = this.w; this.vx = 0; this.vv = 0; } } } }")
rp("else { this.ventOn = 1; this.bp = this.w; this.bp0 = this.w; this.vx = 0; this.vv = 0; } };","else { this.hit = this.w; if (!this.o.air) { this.ventOn = 1; this.bp = this.w; this.bp0 = this.w; this.vx = 0; this.vv = 0; } } };")
rp("(this.surge ? 0.38 : 1.5)) * sz;","(this.surge ? 0.38 : 1.5)) * sz * (drive > this.w ? o.lag || 1 : 1);")
a=s.index("    var jit = 1 + this.jit.p(nz) * 0.6, f = (1500"); b=s.index("    y += this.f2.bp(nz, 800 + 1500 * this.w",a)
s=s[:a]+"""    /* (turbo 2) the compressor's whistle. Its pitch is the shaft's speed. A twin-turbo engine has two shafts that never quite agree, so the note beats; a quick-spool kit is small and shrill; the big single is a truck-size turbo: its
       blades sing loud and nearly pure from idle up, with the shaft's own note seven times lower under it, and it keeps singing as it winds down after a lift. Mostly air singing in a narrow band around a wandering tone, never a clean whistle */
    var jit = 1 + this.jit.p(nz) * (o.howl ? 0.16 : 0.6), f = ((o.f0 || 1700) + (o.f1 || 4100) * Math.pow(this.w, o.howl ? 0.85 : 1.25)) / (o.f0 ? 1 : Math.sqrt(sz)) * jit, hw = o.howl || 0;
    this.ph += f * dt; if (this.ph > 1) this.ph -= 1; this.ph2 += f * (o.twin || (hw ? 1 / 7 : 1.5)) * dt; if (this.ph2 > 1) this.ph2 -= 1;
    this.wa = (this.wa || 0) + ((0.75 + 0.5 * rnd()) - (this.wa || 0)) * dt / 0.012; var whs = hw ? (Math.sin(TAU * this.ph) * (hw === 1 ? 0.75 : 0.42) + Math.sin(TAU * this.ph2) * 0.16) * (0.6 + 0.4 * this.wa) + this.f1.bp(nz, f, 14) * (hw === 1 ? 0.9 : 1.3) + this.f7.bp(nz2, f / 1.9, 1.1) * (hw === 1 ? 0.10 : 0.42) * this.w : Math.sin(TAU * this.ph) * 0.5 * this.wa + (o.twin ? 0.42 : 0.10) * Math.sin(TAU * this.ph2) + this.f1.bp(nz, f, 20) * 1.7;
    y += whs * (hw ? (0.07 + 0.93 * Math.pow(this.w, 1.15)) * (0.42 + 0.58 * load) : Math.pow(this.w, 1.7) * (0.25 + 0.75 * load)) * wmod * TWG * (o.whistle === undefined ? 1 : o.whistle);
"""+s[b:]
rp("  Turbo.prototype.tick = function () {","  var TWG = 0.045;\n  Turbo.prototype.tick = function () {")
# worklet: player
rp("vent=null,limT=0,","vent=null,air=null,AV=[],aT=0,aN=0,upG=0,limT=0,")
rp("t.red=c.red;}cfg=c;","t.red=c.red;t.air=air?1:0;}cfg=c;")
rp("if(m.vent!==undefined){vent=m.vent;build(carId);}","if(m.air!==undefined)air=m.air;if(m.vent!==undefined){vent=m.vent;build(carId);}")
rp("var bad=false;for(k=0;k<n;k++){var e0","""if(tb&&air){aT+=dt;if(vent&&gb.ph>0&&!upG&&S[1]>0.5&&S[2]>gb0&&tb.w>0.35)tb.hit=tb.w*0.6;upG=gb.ph>0?1:0;gb0=S[2];if(tb.hit){if(aT>0.12){var hq=tb.hit>0.62?0:2;aN^=1;AV.push({a:air[hq+aN],i:0,g:Math.min(1.1,(hq?0.62:0.4)+0.62*tb.hit)*(vent==='x'?0:1)});if(AV.length>3)AV.shift();aT=0;}tb.hit=0;}}for(var q9=0;q9<AV.length;q9++){var V9=AV[q9],A9=V9.a,g9=V9.g*lv*wt*AIRG;for(k=0;k<n&&V9.i<A9.length;k++)oe[k]+=A9[V9.i++]*g9;}while(AV.length&&AV[0].i>=AV[0].a.length)AV.shift();var bad=false;for(k=0;k<n;k++){var e0""".replace("*(vent==='x'?0:1)",""))
rp("AV=[],aT=0,","AV=[],AIRG=0.9,gb0=1,aT=0,")
rp('this.f6 = new SVF();','this.f6 = new SVF(); this.f7 = new SVF();')
# main thread
rp("model.post({ car: curId }); if (boWant !== 'stock') model.post({ vent: boWant }); if (tbWant) model.post({ turbo: tbWant });","model.post({ car: curId }); if (tbWant) model.post({ turbo: tbWant }); valve();")
rp("model.post({ vent: boWant === 'stock' ? null : boWant }); }","valve(); }")
rp("model.post({ turbo: tbWant || 0 }); }","model.post({ turbo: tbWant || 0 }); valve(); }")
rp("    var MODEL_KERB = 0.45,","""    var vaT = null; function valve() {       /* the blow-off valve fitted, drawn for this car and turbo a piece at a time, then handed to the audio thread (turbo 2). Until then, or if it fails, the modeled valve plays */
      if (!model.node) return; var v = boWant === 'stock' ? null : boWant, d = null; if (vaT) clearTimeout(vaT); vaT = null; try { d = TGKDSP.air(curId, v, tbWant, ctx.sampleRate); } catch (e) { }
      var full = d && d.a.length > 3; model.post({ air: full ? d.a : null, vent: v }); model.air = full ? 1 : 0; if (!d || full) { model.air = 1; return; } (function more() { vaT = setTimeout(function () { vaT = null; try { if (d.go()) { model.post({ air: d.a, vent: v }); model.air = 1; } else more(); } catch (e) { } }, 12); })(); }
    var MODEL_KERB = 0.45,""")
rp("model.pcm(); model.post({ car: curId }); } catch (e) { }","model.pcm(); model.post({ car: curId }); valve(); } catch (e) { }")
import sys
if len(sys.argv)>1:
  rp("whistle:3.7,rush:2.4,vent:'atmo',f0:1350,f1:4700,lag:1.5,howl:1}","whistle:3.9,rush:4,vent:'atmo',f0:900,f1:3700,lag:1.9,howl:2}")
  s=s.replace('TGKDSP.VAR','"b"')
open(sys.argv[1] if len(sys.argv)>1 else '../wt_s3/index.html','w').write(s); print('ok')
