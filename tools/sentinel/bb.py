import subprocess,re,sys
sys.path.insert(0,'/tmp/work/rs7/s');exec(open('/tmp/work/rs7/s/car.py').read())
R='/tmp/work/wt_wx/';s=subprocess.run(['git','-C',R,'show','origin/main:index.html'],capture_output=True).stdout.decode('utf-8')
def r(a,b,n=1):
    global s
    c=s.count(a);assert c==n,(c,a[:110]);s=s.replace(a,b)
def js(v):return '['+', '.join(obj(q) for q in v)+']' if isinstance(v,list) and v and isinstance(v[0],dict) else json.dumps(v)
def obj(d):return '{'+', '.join(k+': '+(obj(v) if isinstance(v,dict) else ("'%s'"%v if isinstance(v,str) else js(v))) for k,v in d.items())+'}'
def line(pre,new):
    global s
    i=s.index('\n'+pre)+1;e=s.index('\n',i);print(s[i:e][-14:]);s=s[:i]+new+s[e:]
i=s.index("\n    corvid: {z0: ")+1;s=s[:i]+'    sentinel: '+obj(RSXV)+',\n'+s[i:]
r("\n    sentinel: {\n      yb: 0.185","\n    sentinel0: {       /* the Sentinel's first body: the free Starter car keeps it */\n      yb: 0.185")
i=s.index("\n    bastion: {yb: ")+1;s=s[:i]+'    sentinel: '+obj(KV)+',\n'+s[i:]
s,n_=re.subn(r"([\w.]+) === 'drover' \|\| \1 === 'corvid'",r"\1 === 'drover' || \1 === 'corvid' || \1 === 'sentinel'",s);print('cond',n_)
r("UKF = { sentinel: [0.189, 0.91, -1.12, 1.8, -2.03, 0.72, 0.422]","UKF = { sentinel: [0.145, 0.88, -1.05, 1.78, -2.02, 0.55, 0.50]")
i=s.index("sentinel: { k: '",s.index("var TSTY = {"));e=s.index("}",i);print(s[i:e+1]);s=s[:i]+"sentinel: { k: 'blade', n: 2, bw: 0.017, fi: 0.24 }"+s[e+1:]
open(R+'index.html','w',encoding='utf-8',newline='').write(s)
# ---- the free Starter car keeps the Sentinel's first body: a hidden body, 'sentinel0', used only for the locked Starter slot and Starter runs
s=s.replace("sentinel: { k: 'blade', n: 2, bw: 0.017, fi: 0.24 }","sentinel: { k: 'blade', n: 2, bw: 0.017, fi: 0.24 }, sentinel0: { k: 'blade', n: 2, bw: 0.016 }",1)
r("0.55, 0.50], kestrel: [0.174","0.55, 0.50], sentinel0: [0.189, 0.91, -1.12, 1.8, -2.03, 0.72, 0.422], kestrel: [0.174")
r("sentinel: 1, bastion: 1, ember: 1, drover: 1, corvid: 1, kestrel: 1, phantom: 1, vanta: 1 };","sentinel: 1, sentinel0: 1, bastion: 1, ember: 1, drover: 1, corvid: 1, kestrel: 1, phantom: 1, vanta: 1 };")
r("  SCULPT.starter = SCULPT.sentinel;","  SCULPT.starter = SCULPT.sentinel; SCULPT.sentinel0 = SCULPT.sentinel;")
r("CFG.starter = CFG.sentinel;","CFG.starter = CFG.sentinel; CFG.sentinel0 = CFG.sentinel;")
r("GT3_STY[id] || GT3_STY.kestrel","GT3_STY[id === 'sentinel0' ? 'sentinel' : id] || GT3_STY.kestrel")
r("CABIN_STY[id] || CABIN_STY.kestrel","CABIN_STY[id === 'sentinel0' ? 'sentinel' : id] || CABIN_STY.kestrel")
r("var c = (FLEET2 && CARS2[id]) || CARS[id]; if (RSX[id])","var c = (FLEET2 && CARS2[id === 'sentinel0' ? 'sentinel' : id]) || CARS[id]; if (RSX[id])")
r("if (CARS[id] || (FLEET2 && CARS2[id])) return buildBody","if (CARS[id] || id === 'sentinel0' || (FLEET2 && CARS2[id])) return buildBody")
r("    var bodyId = carId || 'sentinel';\n","    var bodyId = carId || 'sentinel'; if (carId === 'sentinel0') carId = 'sentinel';       /* (the Starter's body: a Sentinel in every way but its shape) */\n")
n0=s.count("car.carId === 'corvid' || car.carId === 'sentinel'");s=s.replace("car.carId === 'corvid' || car.carId === 'sentinel'","car.carId === 'corvid' || car.bodyId === 'sentinel'");print('carId conds',n0)
s=s.replace("TGK_SURF[car.carId]","TGK_SURF[car.bodyId || car.carId]").replace("TGK_SURF[old.carId]","TGK_SURF[old.bodyId || old.carId]")
s,k=re.subn(r"bodyId === 'sentinel' \|\| bodyId === 'ember'","bodyId === 'sentinel' || bodyId === 'sentinel0' || bodyId === 'ember'",s);print('glass',k)
r("  function curCar() { return (typeof garage","""  /** which body to draw: the locked Starter car and runs driven in it keep the Sentinel's first body */
  function curBody() { var id = curCar(); return id === 'sentinel' && starterLocked() ? 'sentinel0' : id; }
  function bodyFor(id, g) { id = normCar(id); return id === 'sentinel' && STARTER_ON && g && isStarterSnap(g) ? 'sentinel0' : id; }
  function curCar() { return (typeof garage""")
for a,b in [("if (carObj && carObj.carId !== curCar()) { try { TGKGarage.remove","if (carObj && carObj.bodyId !== curBody()) { try { TGKGarage.remove"),
 ("carObj = W.buildCar(THREE, qName, curCar()); applyPaint(); }","carObj = W.buildCar(THREE, qName, curBody()); applyPaint(); }"),
 ("if (pick14 && carObj && world && carObj.carId !== curCar())","if (pick14 && carObj && world && carObj.bodyId !== curBody())"),
 ("if (pick14 && carObj && carObj.carId !== curCar()) return;","if (pick14 && carObj && carObj.bodyId !== curBody()) return;"),
 ("var id = curCar(); if (carObj.carId === id) return;","var id = curBody(); if (carObj.bodyId === id) return;"),
 ("if (old.carId) { delete CAR_CACHE[old.carId + '|' + qName]; CAR_CACHE[old.carId + '|' + qName] = old; }","if (old.carId) { delete CAR_CACHE[old.bodyId + '|' + qName]; CAR_CACHE[old.bodyId + '|' + qName] = old; }"),
 ("pk9.indexOf(cx.carId + '@')","pk9.indexOf(cx.bodyId + '@')"),
 ("enforceLocks(); if (carObj && carObj.carId !== curCar()) swapCar();","enforceLocks(); if (carObj && carObj.bodyId !== curBody()) swapCar();"),
 ("if (carObj && world && carObj.carId !== curCar()) { slotBusy = true;","if (carObj && world && carObj.bodyId !== curBody()) { slotBusy = true;"),
 ("function ensureCar() { if (carObj && world && carObj.carId !== curCar()) swapCar(); }","function ensureCar() { if (carObj && world && carObj.bodyId !== curBody()) swapCar(); }"),
 ("var sig = curCar() + '|' + curHex()","var sig = curBody() + '|' + curHex()"),
 ("var t = thumbInit(); if (!t) return null; var id = curCar(),","var t = thumbInit(); if (!t) return null; var id = curBody(),"),
 ("var s13 = t.sig, id13 = curCar();","var s13 = t.sig, id13 = curBody();"),
 ("if (id !== carObj.carId && !CAR_CACHE[id + '|' + qName]","if (id !== carObj.bodyId && !CAR_CACHE[id + '|' + qName]"),
 ("carObj && carObj.carId !== next) return true;","carObj && carObj.bodyId !== next) return true;"),
 ("c = W.buildCar(THREE, qName, normCar(r.car)); W.setPaint(c, r.hex","c = W.buildCar(THREE, qName, bodyFor(r.car, r.garage)); W.setPaint(c, r.hex"),
 ("var id = normCar(cc.car), pool = ov.heroPool[id]","var id = bodyFor(cc.car, cc.garage), pool = ov.heroPool[id]"),
 ("c = W.buildCar(THREE, qName, normCar(run.car));","c = W.buildCar(THREE, qName, bodyFor(run.car, run.garage));"),
 ]:r(a,b)
for a,b,n in [("{ slotBusy = false; renderSlotBar(); } }, !CAR_CACHE[curCar() + '|' + qName], curCar(), true); }","{ slotBusy = false; renderSlotBar(); } }, !CAR_CACHE[curBody() + '|' + qName], curBody(), true); }",1),
 ("nm.textContent = carNameOf(id || curCar());","nm.textContent = carNameOf(normCar(id || curCar()));",1),
 ("var want = id || curCar(), q14 = qName;","var want = id || curBody(), q14 = qName;",1),
 ("carObj.carId !== want","carObj.bodyId !== want",2),
 ("if (garage.car !== carObj.carId) swapCar();","if (curBody() !== carObj.bodyId) swapCar();",1),
 ("carObj.beamInfo && carObj.beamInfo.id === carObj.carId","carObj.beamInfo && carObj.beamInfo.id === carObj.bodyId",1),("carObj.beamInfo = { id: carObj.carId","carObj.beamInfo = { id: carObj.bodyId",1),
 ("Math.round(heroH), carObj && carObj.carId,","Math.round(heroH), carObj && carObj.bodyId,",1),("var key = carObj ? (carObj.carId + '|'","var key = carObj ? (carObj.bodyId + '|'",1),
 ("carObj.garage.parts.uuid : '') + '|' + carObj.carId","carObj.garage.parts.uuid : '') + '|' + carObj.bodyId",1),
 ("var gid = normCar(run.car); if (ghostCar && ghostCar.carId === gid) return;","var gid = bodyFor(run.car, run.garage); if (ghostCar && ghostCar.bodyId === gid) return;",1),
 ("var gid = normCar(run.car); if (ghostCar && ghostCar.carId !== gid)","var gid = bodyFor(run.car, run.garage); if (ghostCar && ghostCar.bodyId !== gid)",1),
 ("c = W.buildCar(THREE, qName, normCar(id)); } finally { window.__extCar = ex0;","c = W.buildCar(THREE, qName, id === 'sentinel0' ? id : normCar(id)); } finally { window.__extCar = ex0;",1),
 ("    id = normCar(id); if (midGeos[id])","    id = id === 'sentinel0' ? id : normCar(id); if (midGeos[id])",1),
 ("var id = normCar(m.run.car); m.ik = id;","var id = bodyFor(m.run.car, m.run.garage); m.ik = id;",1),
 ("var c = W.buildCar(THREE, qName, id); W.setPaint(c, run.hex, presetForHex(run.hex)); dressCar(c, run.garage, run.hex);","var c = W.buildCar(THREE, qName, bodyFor(run.car, run.garage)); W.setPaint(c, run.hex, presetForHex(run.hex)); dressCar(c, run.garage, run.hex);",1)]:r(a,b,n)
open(R+'index.html','w',encoding='utf-8',newline='').write(s)
