import subprocess,re
exec(open('/tmp/work/ttrs/s/car.py').read())
R='/tmp/work/wt_wx/';s=subprocess.run(['git','-C',R,'show','origin/main:index.html'],capture_output=True).stdout.decode('utf-8')
def r(a,b,n=1):
    global s
    c=s.count(a);assert c==n,(c,a[:110]);s=s.replace(a,b)
def obj(d):return '{'+', '.join(k+': '+(obj(v) if isinstance(v,dict) else ("'%s'"%v if isinstance(v,str) else json.dumps(v))) for k,v in d.items())+'}'
def line(pre,new):
    global s
    i=s.index('\n'+pre)+1;e=s.index('\n',i);old=s[i:e];print(old[-14:]);s=s[:i]+new+s[e:]
line('    kestrel: {z0: -2.0','    kestrel: '+obj(RSXV)+',')
line('    kestrel: {yb: 0.17','    kestrel: '+obj(KV)+',')
r("if (K.seamR && u === 2) {","if (K.seamR && u === sz.length - 1) {")
r("szE = sz[2] === undefined ? sz[1] : sz[2]; if (KT.hatch)","szE = sz[2] === undefined ? sz[1] : sz[2], sE9 = K.seamR && sz.length === 2 ? K.seamR[0][0] : null; if (KT.hatch)")
r("szE = Math.max(szE, -wz + AR + 0.02);","szE = sE9 !== null ? sE9 : Math.max(szE, -wz + AR + 0.02);")
r("kestrel: [0.174, 0.76, -1.36, 1.605, -1.505, 0.72, 0.6]","kestrel: [0.174, 0.76, -1.36, 1.695, -1.605, 0.72, 0.6]")
r("(bodyId === 'vanta' || bodyId === 'starter') { var gS9","(bodyId === 'vanta' || bodyId === 'starter' || bodyId === 'kestrel') { var gS9")
r("(id === 'vanta' || id === 'starter' ? 0.225 : 0.08)","(id === 'vanta' || id === 'starter' || id === 'kestrel' ? 0.225 : 0.08)")
r("P.push([id === 'vanta' || id === 'starter' ? [x, e[0] - 0.004","P.push([id === 'vanta' || id === 'starter' || id === 'kestrel' ? [x, e[0] - 0.004")
r("NOL ? 0.72 : pz1","NOL ? K.cg || 0.72 : pz1")
r("(car.carId === 'vanta' || car.carId === 'starter') && a.skirts","(car.carId === 'vanta' || car.carId === 'starter' || car.carId === 'kestrel') && a.skirts")
r("fol = car.carId === 'starter', nT","fol = car.carId === 'starter' || car.carId === 'kestrel', nT")
r("[0.012, 0.024, 'paint', WHT]], 2); lay('paint', pI, 0.024, WHT);","[0.012, 0.024, 'paint', WHT]], 2); lay(KT.pB ? 'trim' : 'paint', pI, 0.024, KT.pB ? GLB : WHT);")
r("at(aS, yb + h, -0.003) : atS","at(aS, yb + h, 0.0022) : atS")
r("kestrel: { k: 'tile', tw: 0.021, sl: 0.18, bar: 0.944 }","kestrel: { k: 'blade', n: 3, bw: 0.017, fi: 0.33 }")
r("    (K.fins || []).forEach(function (v) { blade(","    if (KT.lipB) blade(rv(KT.lipB), 0.046, -0.003, 0.012, GLB);       /* the black underside of the trunk lip */\n    (K.fins || []).forEach(function (v) { blade(")
r("(z > 0 ? 0.036 : 0.004)","(z > 0 ? KT.ty || 0.036 : 0.004)")
r("[[true, 0.40], [false, -0.40]].forEach(function (e) { var fr = e[0], hx = e[1],","[[true, 0.40], [false, car.carId === 'starter' || car.carId === 'kestrel' ? (a.exhaust === 'center' || a.exhaust === 'cannon' ? -0.36 : car.carId === 'starter' ? -0.205 : -0.225) : -0.40]].forEach(function (e) { var fr = e[0], hx = e[1],")       # the rear hook sits between the strakes, clear of every tip
r(".filter(function (x, i9, A9) { return A9.indexOf(x) === i9 && x < dW + 0.01; })",".filter(function (x, i9, A9) { return A9.indexOf(x) === i9 && x < dW + 0.01 && !(car.carId === 'kestrel' && x > 0.55) && !((car.carId === 'starter' || car.carId === 'kestrel') && !cEx && a.exhaust !== 'side' && Math.abs(x - U.pipes[0][0]) < 0.155); })")
r("kestrel:  { gt3: 1, rec: 0.29, hip: 0.675, wd: 0.392, elb: 0.92,","kestrel:  { gt3: 1, rec: 0.29, hip: 0.675, wd: 0.380, elb: 0.55,")
r("Math.max(0.0035, q[0] * e) :","Math.max(0.0035, q[0] * (0.40 + 0.60 * e)) :")
r("(zB - zA) / (kt9 ? 0.10 : 0.15))","(zB - zA) / (kt9 ? (fol ? 0.24 : 0.10) : 0.15))")
r("if (KT.osty === 'mesh') lay('gmesh', oI, 0.036, [0.12, 0.123, 0.132]);","if (KT.osty === 'mesh' && !KT.hon) lay('gmesh', oI, 0.036, [0.12, 0.123, 0.132]);")
r("honey(IN, 0.0235, 1.35, 0.026); }","honey(IN, 0.0235, 1.35, 0.026); if (KT.hon) { lay('trim', oI, 0.074, [0.008, 0.008, 0.009]); honey(KT.out, 0.0205, 1.2, 0.034, function (p, d) { return dn(LN - p[0], p[1], d); }); KT.vanes.forEach(function (v, i) { blade(rv(v), i ? 0.022 : 0.026, i ? 0.006 : -0.001, 0.060, i ? GLB : WHT, i ? undefined : 'paint'); }); } }       /* (the corner vents: honeycomb, a body-coloured crossbar and two dark uprights) */")
#r('bar: 0.944','bar: 0.898')
open(R+'index.html','w',encoding='utf-8',newline='').write(s)
