import re
p='index.html';s=open(p,newline='').read();T='tools/watch-full/'
def r(x,y,n=1):
    global s
    assert s.count(x)==n,(s.count(x),x[:110]); s=s.replace(x,y)
def cut(a,b,new):
    global s
    assert s.count(a)==1,(s.count(a),a[:80]); i=s.index(a); j=s.index(b,i); s=s[:i]+new+s[j:]
# packer + drawing in place of the merged shells, the low-poly field and the per-car detail picker
cut("  /* the whole field as instanced low-poly cars: one draw call per car model","  /* tyre smoke, dust and a wounded car's steam",open(T+'bake.js').read()+open(T+'draw.js').read())
r("    var tq0 = performance.now(); try { waDetail(); } catch (eD) { } crowd.pDet = (crowd.pDet || 0) * 0.95 + (performance.now() - tq0) * 0.05;\n","")
r("      if (m.p && !(m.car && m.want)) { if (m.car) m.car.group.visible = false; if (gs0.phase !== 'finished') m.celDone = false; continue; }       // (a car on a path that is not near the camera: drawn by the instanced field below)\n      if (m.p) try { gs0.prep(); } catch (eP) { }\n","")
r("if (!m.p || m.car) try { var cg = m.run.garage","if (m.vis) try { var cg = m.run.garage")
i=s.index("      if (!m.car) continue; var gs = m.g.sim;\n      m.car.group.scale.setScalar(1);"); j=s.index("    ghost = sg; ghostCar = sc; ghostExh = se;",i)
s=s[:i]+"      if (m.near && i !== crowd.focus) { if (m.p) try { gs0.prep(); } catch (eP) { } try { crowdFx(m, gs0, dt); } catch (e) { } } else m.tk = -1; }       /* (tire smoke, dust and damage smoke for the nearest few) */\n"+s[j:]
r("try { waInst(alpha); } catch (eI) { }","try { waPackDraw(dt, alpha); } catch (eI) { window.__waDErr = String(eI && eI.stack || eI); }")
r("if (!FX || !m.car || !m.car.group.visible || window.__noSmoke","if (!FX || !m.near || window.__noSmoke")
# end + dispose
i=s.index("try { if (c.inst) Object.keys(c.inst).forEach(function (k) { var im = c.inst[k]; if (world && world.root) world.root.remove(im);"); j=s.index("c.mid = null; } catch (eI) { } }",i)
s=s[:i]+"try { waPackEnd(c); } catch (eI) { } }"+s[j+len("c.mid = null; } catch (eI) { } }"):]
r("  function waDispose(groups) {\n    var kg = new Set(), km = new Set(), kt = new Set(),","  function waDispose(groups, keepT) {\n    var kg = new Set(), km = new Set(), kt = new Set(keepT || []),")
r("var om = crowd.m[crowd.focus]; if (om && om.p) { om.want = false; } crowd.sel = null;","")
s=re.sub(r"  window\.__midTris = .*\n","",s,count=1)
i=s.index("  window.__waDbg = function"); j=s.index("\n",i)
s=s[:i]+"  window.__waDbg = function () { var c = crowd; if (!c) return null; var L = [0, 0, 0], tri = 0, dc = 0; (c.packs || []).forEach(function (p) { if (p.lod) p.lod.forEach(function (l, i) { L[i] += l.n; if (l.n) { dc += l.ms.length; tri += l.n * p.b.tri[i]; } }); }); return { n: c.m.length, np: c.np, ns: c.ns, packs: (c.packs || []).length, made: (c.packs || []).filter(function (p) { return p.b; }).length, vis: c.vis, lod: L, tris: Math.round(tri), calls: dc, tags: c.m.filter(function (m) { return m.tag && m.tag.visible; }).length, ms: +(c.pInst || 0).toFixed(3), t: c.t, focus: c.focus, err: [window.__waBErr, window.__waDErr, window.__waSErr].filter(Boolean) }; };"+s[j:]
s=re.sub(r"  window\.__waInfo = .*\n","  window.__waInfo = function () { return crowd ? { n: crowd.m.length, focus: crowd.focus, t: crowd.t, simTick: sim.tick, shown: crowd.vis, p: crowd.m.map(function (m) { return [m.g.sim.x, m.g.sim.z]; }) } : null; };\n",s,count=1)
s=re.sub(r"    window\.__waFxProbe = .*\n","",s,count=1)
# limits
i=s.index("    /* cars with a server path cost almost nothing"); j=s.index("    var waMaxSi",i)
s=s[:i]+"    /* cars with a server path cost almost nothing to move: up to WA_PCAP of them */\n    var WA_PCAP = (function () { var dm = navigator.deviceMemory; return coarse ? ((dm && dm <= 4) ? 1000 : 2000) : 20000; })(), WA_FULL = (function () { var dm = navigator.deviceMemory; return coarse ? ((dm && dm <= 4) ? 1 : 2) : 10; })();       /* WA_FULL: how many of the nearest cars use the fullest copy (every bolt and the whole cabin); the others use the reduced copies, which look the same at their size */\n"+s[j:]
r("((crowd.ns | 0) + (crowd.np ? WA_FULL : 0)) > (coarse ? 8 : 24)","(crowd.ns | 0) > (coarse ? 8 : 24)")
r("full: WA_FULL, cache: coarse ? 2 : 6, inst: null, loading: true","nFull: WA_FULL, packs: null, loading: true")
i=s.index("      if (cw.np) { var byCar = {};"); j=s.index("      waBuildUi();\n",i)
s=s[:i]+"      waPackPlan(cw);\n"+s[j:]
r("var nMid = cw.mq ? cw.mq.length : 0, dMid = 0, all0 = nMid + toBuild.length;","var dMid = 0, all0 = cw.mq.length;")
i=s.index("        if (cw.mq && cw.mq.length) { cw.mkMid("); j=s.index("        else { cw.loading = false;",i)
s=s[:i]+"        if (cw.mq.length) { try { waPackMake(cw, cw.mq.shift()); } catch (e) { window.__waBErr = String(e && e.stack || e); } dMid++; say('Loading cars ' + dMid + ' of ' + all0); setBar(dMid / all0); var go = false, nx = function () { if (go) return; go = true; step(); }; requestAnimationFrame(nx); setTimeout(nx, 120); }       /* one car, then a frame is painted (progress, Cancel and taps answer between cars); the timer keeps it going in a background tab */\n"+s[j:]
r("      var n = 0, barI = loadEl","      var barI = loadEl")
# meshoptimizer
m=open('tools/watch-full/meshopt_simplifier_1.1.1.js').read(); m=m[:m.index('export {')]
r('  return { probeAccel: probeAccel, refitDecal','  return { wrapInject: wrapInject, probeAccel: probeAccel, refitDecal')
mo="<script>/* meshoptimizer 1.1.1 simplifier, MIT License, Copyright (c) 2016-2026 Arseny Kapoulkine, https://github.com/zeux/meshoptimizer */\n"+m+"window.MeshoptSimplifier = MeshoptSimplifier; try { MeshoptSimplifier.ready.then(function () { MeshoptSimplifier.ready9 = true; }).catch(function () { }); } catch (e) { }\n</script>\n"
k=s.index("<script>setTimeout(function(){var l=document.getElementById('loading')"); s=s[:k]+mo+s[k:]
open(p,'w',newline='').write(s)
s=open(p,newline='').read()
r("    if (mWant && car.cutMirror && MIRROR_BOX[mKey] === undefined) { car.cutMirror(null);","    if (mWant && MIRROR_BOX[mKey] === undefined && MBOX4[mKey]) window.TGKGarage.mirrorSpot(THREE, car);       /* (the stored measurement: searching for the mirror took about a tenth of a second per car model) */\n    if (mWant && car.cutMirror && MIRROR_BOX[mKey] === undefined) { car.cutMirror(null);")
open(p,'w',newline='').write(s)
s=open(p,newline='').read()
i=s.index("  function waPick(i) {\n"); j=s.index("  /* ===================== STAFF DEMO",i)
s=s[:i]+r"""  function waPick(i) {
    if (!crowd) return; var m = crowd.m[i]; if (!m || i === crowd.focus) return; var run = m.run; if (run.log && run.log.length) { waPrep(i); return; } if (!run.rid || !window.__waFetchRun) { toast('That replay is not available'); return; }
    var cw = crowd; toast('Getting that run…'); window.__waFetchRun(run, function (ok) { if (crowd !== cw) return; if (ok && run.log && run.log.length) waPrep(i); else toast('That replay is not available'); });
  }
  /* The picked run is driven up to this moment in small slices while the replay goes on, and only then followed. (It used to be driven twice from the start, and its car built from nothing, inside one frame: seconds of standing still on a phone.) */
  function waPrep(i) { var c = crowd, m = c.m[i]; if (!m.job) { var s = wxJoin(cleanResets(new C.Sim(track))); s.cdTicks = C.COUNTDOWN_TICKS; s.reset(); m.job = { s: s, log: shiftLog(m.run, C.COUNTDOWN_TICKS), li: 0, bits: 0, gates: [], go: 0, snaps: {}, K: [], done: false }; } c.want = i; toast('Following ' + (m.run.name || 'that driver') + '…'); }
  function waJobRun(J, until, ms) { var s = J.s, L = J.log, t0 = performance.now(), n = 0, end = Math.round(420 / DT); while (!J.done && s.tick < until) { var k = s.tick + 1; while (J.li < L.length && L[J.li][0] <= k) { J.bits = L[J.li][1]; J.li++; } var ev = s.step(J.bits); if (ev.go) J.go = s.tick; if (ev.ckpt && !ev.finished) J.gates.push(s.tick); if (ev.finished || s.tick >= end) J.done = true; else if (s.tick % SNAP_EVERY === 0) try { J.snaps[s.tick] = { s: simSnap(s), li: J.li, bits: J.bits }; J.K.push(s.tick); } catch (e) { J.bad = true; } if ((++n & 15) === 0 && performance.now() - t0 > ms) break; } }
  function waPump() { var c = crowd; if (!c || !rv || rv.seek) return; var J;
    if (c.want !== undefined && c.want !== null) { J = c.m[c.want].job; if (J.s.tick < sim.tick || J.done) waJobRun(J, sim.tick, 9); if (J.s.tick >= sim.tick || J.done) { var w = c.want; c.want = null; waFocus(w); } return; }
    J = c.m[c.focus].job; if (J && !J.told) { waJobRun(J, 1e9, 3); if (J.done) { J.told = true; rv.gates = J.gates; try { buildCkBar(); paintCkBar(); } catch (e) { } } } }       /* (the rest of the run, for the checkpoint marks, a little every frame) */
  function waFocus(i) {
    if (!crowd || !rv || i === crowd.focus) return; var c = crowd, t = sim.tick, m = c.m[i], run = m.run, J = m.job, was = rv.paused, old = c.m[c.focus]; if (c.real === undefined) { c.real = c.focus; }
    if (!old.job && !rv.snapBad && rv.snaps) old.job = { kept: true, snaps: rv.snaps, K: rv.snapK, gates: rv.gates, go: rv.goTick, log: rv.log, told: true, done: false };
    rv.run = run; rv.log = J.log; rv.goTick = J.go || C.COUNTDOWN_TICKS; rv.gates = J.gates; rv.endTick = c.end; rv.ended = false; rv.snaps = J.bad ? null : J.snaps; rv.snapK = J.bad ? null : J.K; rv.snapBad = false; runGates = []; c.focus = i;
    if (J.s && J.s.tick === t && !J.bad) { try { simRestore(sim, simSnap(J.s)); rv.li = J.li; rv.bits = J.bits; } catch (e) { sim.cdTicks = C.COUNTDOWN_TICKS; sim.reset(); rv.li = 0; rv.bits = 0; } } else { sim.cdTicks = C.COUNTDOWN_TICKS; sim.reset(); rv.li = 0; rv.bits = 0; }
    while (sim.tick < t) { var sn = rvSnapAt(t); if (sn && sn.s.tick > sim.tick) { simRestore(sim, sn.s); rv.li = sn.li; rv.bits = sn.bits; continue; } sim.step(rvBits()); }
    c.pf = i !== c.real; carObj.group.visible = !c.pf; try { if (aud && aud.setCar) aud.setCar(normCar(run.car)); } catch (e) { } rvGoFinish(); rv.paused = was;       /* (the driver you opened with is the full car; the others are followed in their packed car, which is already here) */
    $('rvName').textContent = run.name || 'Replay'; $('rvTime').textContent = run.drift ? fmtPts(run.score) + ' pts' : C.fmtTime(run.ms); try { buildCkBar(); paintCkBar(); } catch (e) { }
    [].forEach.call(c.bar.querySelectorAll('.rw'), function (b, k) { b.classList.toggle('on', k === i); }); rvSync(); rvUi(true);
  }
"""+s[j:]
r("function waPrep(i) { var c = crowd, m = c.m[i]; if (!m.job) {","function waPrep(i) { var c = crowd, m = c.m[i]; if (!m.job || m.job.kept) {")
r("try { waPackDraw(dt, alpha); }","try { waPump(); waPackDraw(dt, alpha); }")
r("function waEnd() { if (!crowd) return; waFog(false); var c = crowd; crowd = null;","function waEnd() { if (!crowd) return; waFog(false); var c = crowd; crowd = null; carObj.group.visible = true;")
open(p,'w',newline='').write(s)
s=open(p,newline='').read()
r("return !!(h && h.o && car.glass && h.o.material === car.glass); }, bT = null","return !!(h && h.o && car.glass && (h.o.material === car.glass || (car.glass.userData.tintA && h.o.material && h.o.material.userData.tintA))); }, bT = null")
open(p,'w',newline='').write(s)
s=open(p,newline='').read()
r("ay = st.ly + ob.a; ly = C.terrainH(track, st.lx, st.lz) + 1.1;","ay = st.ly + ob.a; ly = C.terrainH(track, -st.lx, st.lz) + 1.1;")       # scene x is mirrored: the height was read on the wrong side of the course
r("ly = C.terrainH(track, ccx, ccz);","ly = C.terrainH(track, -ccx, ccz);")
r("gy = C.terrainH(track, B.cx, B.cz);","gy = C.terrainH(track, -B.cx, B.cz);")
r("    waFog(dist > 260);","    if (crowd.view !== 'top') py = Math.max(py, C.terrainH(track, -px, pz) + 1.2);       /* (never under a hillside) */\n    waFog(dist > 260);")
open(p,'w',newline='').write(s)
