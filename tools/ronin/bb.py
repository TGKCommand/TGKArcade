import subprocess,re,sys,json
sys.path.insert(0,'/tmp/work/r4/s');exec(open('/tmp/work/r4/s/car.py').read())
R='/tmp/work/wt_wx/';s=subprocess.run(['git','-C',R,'show',(__import__('os').environ.get('RB','claude/wash-and-parts'))+':index.html'],capture_output=True).stdout.decode('utf-8')
def r(a,b,n=1):
    global s
    c=s.count(a);assert c==n,(c,a[:110]);s=s.replace(a,b)
def js(v):return '['+', '.join(obj(q) for q in v)+']' if isinstance(v,list) and v and isinstance(v[0],dict) else json.dumps(v)
def obj(d):return '{'+', '.join(k+': '+(obj(v) if isinstance(v,dict) else ("'%s'"%v if isinstance(v,str) else js(v))) for k,v in d.items() if v is not None)+'}'
def bal(s,i):
    d=0;q=None;st=i
    while True:
        c=s[i]
        if q:
            if c=='\\': i+=1
            elif c==q: q=None
        elif s.startswith('/*',i): i=s.index('*/',i)+1
        elif c in "'\"": q=c
        elif c in '{[(': d+=1
        elif c in '}])':
            if d==0: return s[st:i].rstrip()
            d-=1
        elif c==',' and d==0: return s[st:i].rstrip()
        i+=1

PAT=re.compile(r"(?<![\w.'\"])outrider:(\s*)");out=[];p=0;n=0;snd=[]
for m in list(PAT.finditer(s)):
    v=bal(s,m.end());ln=s.count('\n',0,m.start())+1;w=v
    if v=='3200':continue
    if v.startswith('{z0:'):w=obj(RSXV)
    if v.startswith('{yb:'):w=obj(KV)
    if v.startswith('X({ gain: 1.7'):w="X({ gain: 1.9, cyl: 8, bank: [0, 1, 1, 0, 1, 0, 0, 1], runner: 0.5, extractor: 0.35, collector: 0.8, outLP: 6200, red: 8250, cyc: 0.09, jit: 0.018, box: { cutTime: 0.06 } })";snd.append(1)
    if v.startswith('{ oscMix'):w="{ oscMix: 0.42, pf: 4, rs: 1.22, g: [0.46, 0.22, 0.38, 0.22], k: 2.2, lope: 0.7, lopeRatio: 0.5, bright: 1.2, roar: 1.1, turbo: 0, turboPitch: 1.0, pop: 0.9 }";snd.append(2)
    if v.startswith('{ amps'):w="{ amps: [1, 0.86, 0.96, 0.82, 1, 0.88, 0.94, 0.84], off: [0, 0.007, 0, -0.007, 0, 0.007, 0, -0.007], jit: 0.35, ampJit: 0.04, thump: 88, tau1: 0.018, tau2: 0.0016, snapHz: 5000, noise: 2.9, res: [[230, 6, 0.95], [520, 7, 0.85], [1350, 6, 0.55]], dry: 0.45, loopLP: 1.2 }";snd.append(3)
    e=m.end()+len(v);out.append(s[p:e]);out.append(', ronin: '+w);p=e;n+=1
s=''.join(out)+s[p:];print('tables',n,'sound',snd)
r("(R.outrider, {","(R.ronin, { runners: [0.50, 0.66, 0.58, 0.74, 0.54, 0.70, 0.52, 0.64], collector: 0.95, tail: 0.5, outLP: 6600, grit: 2.0, mix: [0.36, 0.46, 1.0], cyc: 0.10, burble: 1.3, gain: 1.7 });\n  (function (o, n) { for (var k in n) o[k] = n[k]; })(R.outrider, {")
r("  CARS.outrider = deriveCar(","  CARS.ronin = deriveCar(CARS.corvid, function (c) { c.name = 'Ronin'; }); CARS2.ronin = Object.assign({}, CARS2.corvid, { name: 'Ronin', rw: 0.365, archR: 0.41, wz: 1.34, wx: 0.822, z0: -2.3, z1: 2.3 });       /* the eleventh car (Jon, 2026-12-24): a compact V8 sport sedan; its body is drawn by rsBody */\n  CARS.outrider = deriveCar(")
i=s.index("    { id: 'corvid', name: 'Corvid'");j=s.index("\n",i);s=s[:j]+"\n    { id: 'ronin', name: 'Ronin', kind: 'Sport sedan', blurb: 'Compact four-door with a high-revving V8 and no master.' },"+s[j:]
r("LIST.findIndex(function (c) { return c.id === 'corvid'; }) + 1","LIST.findIndex(function (c) { return c.id === 'ronin'; }) + 1")
print('ids',s.count("'corvid', 'outrider']"));s=s.replace("'corvid', 'outrider']","'corvid', 'outrider', 'ronin']")
r("'corvid', 'bastion', 'outrider', 'phantom', 'vanta']","'corvid', 'ronin', 'bastion', 'outrider', 'phantom', 'vanta']")
r("corvid: 2000, starter: 2400,","corvid: 2000, ronin: 2200, starter: 2400,")
r('    "car:outrider": "Car: Outrider','    "car:ronin": "Car: Ronin (Sport sedan)",\n    "car:outrider": "Car: Outrider')
s,k=re.subn(r"([\w.]+) === 'outrider'(?=\)| \|\||;| \?)",r"\1 === 'outrider' || \1 === 'ronin'",s);print('cond',k)
r("CFG.outrider = derive(","CFG.ronin = derive(0.365, 0.822, { spring: 0xc0392b, fTopY: 0.95, rTopY: 0.9 });\n    CFG.outrider = derive(")
r("({ outrider: 'mm', ronin: 'mm',","({ outrider: 'mm', ronin: 'pp',") if "({ outrider: 'mm', ronin: 'mm'," in s else r("({ outrider: 'mm',","({ outrider: 'mm', ronin: 'pp',")
def tab(name,new,after=0):
    global s
    i=s.index('ronin: ',s.index(name,after))+7;v=bal(s,i);print(name,v[:90]);s=s[:i]+new+s[i+len(v):]
tab("UKF = {","[0.15, 0.78, -0.92, 1.76, -1.85, 0.55, 0.50]")
tab("TSTY = {","{ k: 'blade', n: 3, bw: 0.019, fi: 0.20 }")
tab("var WCAR = {","[0.18, 0.98, 1.34, [1.56, 1.20, 1.36], [-0.42, 1.12, 0.98], [-1.93, 0.20, 1.12], [0.590, 0.40, 1.66]]")
i=s.index("    corvid: { body: [0.97, 0.27");tab("ronin: { body","{ body: [0.94, 0.26, 0.90, -2.2, 2.2], cab: [0.79, 0.90, 1.35, -1.35, 0.92], roof: [0.75, 1.35, 1.42, -1.0, 0.3], wz: 1.34, wz2: -1.34, wing: null, blade: null }",i-9000) if 0 else None
i=s.index("ronin: { body:")+7;v=bal(s,i);s=s[:i]+"{ body: [0.94, 0.26, 0.90, -2.2, 2.2], cab: [0.79, 0.90, 1.35, -1.35, 0.92], roof: [0.75, 1.35, 1.42, -1.0, 0.3], wz: 1.34, wz2: -1.34, wing: null, blade: null }"+s[i+len(v):]
i=s.index("ronin: '<svg")+7;v=bal(s,i);import re as _r
s=s[:i]+_r.sub(r'd="M3 20 L3 13[^"]*"','d="M3 20 L4 13 Q6 11.5 13 11 L22 6 Q25 5 31 5 L41 5 Q46 5 50 8 L55 11 L66 13 Q69 14 69 18 L69 20 Z"',v)+s[i+len(v):]
s=s.replace("'gt3-out2': 240 })","'gt3-out2': 240, 'gt3-ron1': 240, 'gt3-ron2': 240 })")
r('    "livery:gt3-out1"','    "livery:gt3-ron1": "Livery: Ronin GT3 Rising Edge",\n    "livery:gt3-ron2": "Livery: Ronin GT3 Steel Blade",\n    "livery:gt3-out1"')
i=s.index("    out2: { car: 'outrider'");j=s.index("\n",i);s=s[:j]+",\n    ron1: { car: 'ronin', name: 'Ronin GT3 Rising Edge', geo: { tx: 0.36, nx: 0.55 }, c1: '#f4f4f2', c2: '#c8161d', c3: '#17181b', ink: '#17181b', s1: 'KATSURO', s2: 'BRAKE LAB', num: '47', style: 'blades' },\n    ron2: { car: 'ronin', name: 'Ronin GT3 Steel Blade', geo: { tx: 0.36, nx: 0.55 }, c1: '#23272e', c2: '#9fb4c7', c3: '#ff4b2b', ink: '#ffffff', s1: 'NORTHLINE', s2: 'TORQUE WORKS', num: '13', style: 'hex' }"+s[j:]
r("fits all nine cars","fits every car")
r("honey(IN, 0.0235, 1.35, 0.026);","honey(IN, 0.0235, 1.35, 0.026); if (K.slotM) { var hS = K.slot.filter(function (p) { return p[0] > 0; }).sort(function (a, b) { return b[1] - a[1]; }); honey([[0, hS[0][1]]].concat(hS).concat([[0, hS[hS.length - 1][1]]]), 0.0275, 1.42, 0.022); }       /* (Ronin: the lower opening carries the same honeycomb) */")
r("return at9(LY.length - 1, y); };","return at9(LY.length - 1, y) + (M.ct ? CRS(M.ct, A, y) : 0); };       /* (ct: folds laid over the flat zones too) */")
r("(K.mold.fz || []).concat(K.mold.ch ? [K.mold.ch] : []).forEach(function (Z) { Z.k.slice(0, -1)","(K.mold.ct || []).forEach(function (c) { var P = c.p.map(function (p) { return [p[1], p[0]]; }).sort(function (u, v) { return u[0] - v[0]; }); L = meshCut(L, function (v) { return v[0] - RWA(P, v[1])[0]; }, [-0.0022, 0.0022], function (T) { return T[0][1] > P[0][0] - 0.05 && T[0][1] < P[P.length - 1][0] + 0.05 && Math.abs(T[0][0] - RWA(P, T[0][1])[0]) < 0.12; }); }); (K.mold.fz || []).concat(K.mold.ch ? [K.mold.ch] : []).forEach(function (Z) { Z.k.slice(0, -1)")
i=s.index("window.TGK_SURF[id].hoodL = hoodL; gap(HL, 0.0075)");e=s.index("\n",i);seg=s[i:e];assert seg.count("gap(HL, ")==2
s=s[:i]+seg.replace("hoodL = hoodL;","hoodL = hoodL; if (K.hoodC && K.hoodC[3]) { HL = HL.slice(K.hoodC[3]); var e4 = SF(K.hoodC[4], Yt(K.hoodC[4])); HL.unshift([e4[0], e4[2]]); }       /* (Ronin: no shut line across the nose, the hood runs down to the lamps and the grille) */\n      ",1)+s[e:]
r("[0.012, 0.024, 'paint', WHT]], 2); lay(KT.pB ? 'trim' : 'paint', pI, 0.024,","[0.012, KT.pD || 0.024, 'paint', WHT]], 2); if (KT.pD) pz = [pz[0], pz[1], pz[2] + KT.pD - 0.024]; lay(KT.pB ? 'trim' : 'paint', pI, KT.pD || 0.024,")
r("    /* ---- tail lamps (rebuilt 2026-12-22)","    if (!lite) (K.fog || []).forEach(function (f) { projector(f[0], f[1], f[2], f[3]); });       /* (Ronin: round fog lamps in the lower openings) */\n    /* ---- tail lamps (rebuilt 2026-12-22)")
r("Math.min(hh * 0.98, 0.0235)","Math.min(hh * 0.98, K.pr || 0.0235)")
r("quad('trim', w[0], w[1], w[2], w[3], [0.010, 0.010, 0.011]); }); }","quad('trim', w[0], w[1], w[2], w[3], [0.010, 0.010, 0.011]); if (K.hl[4]) [[0, 1], [1, 0], [2, 3], [3, 2]].forEach(function (e) { var A = w[e[0]], B = w[e[1]]; quad('trim', A, B, [B[0], B[1] + 0.011, B[2]], [A[0], A[1] + 0.011, A[2]], [0.010, 0.010, 0.011]); }); }); }       /* (Ronin: low upright walls under the hood's edge, or a low camera sees the driver through the gap) */")
i=s.index("K.mold.hc.forEach(function (c) { var P = c.p.map");q="Math.abs(T[0][0] - RWA(P, T[0][1])[0]) < 0.12; });";j=s.index(q,i);assert j-i<700
s=s[:j]+q.replace("0.12; });","0.12; });")+s[j+len(q):]
i=s.index("    TD.forEach(function (T) { tri('paint', T.map(function (v) { return [v[0], HT(v[0], v[1]), v[1]]; })")
s=s[:i]+"    if (K.mold && K.mold.ct) [1].forEach(function (sd) { var pv = null; for (var af = 0.20; af < 0.99; af += 0.012) { var pf = SF(af, Yt(af)), nf = nrmP(af), rw = [[0.0012, -0.012], [0.0012, -0.0002], [0.030, 0.002]].map(function (q) { return [sd * (pf[0] - nf[0] * q[0]), pf[1] + q[1], pf[2] - nf[1] * q[0]]; }), nn = [sd * nf[0] * 0.5, 0.75, nf[1] * 0.5]; if (pv) for (var kf = 0; kf < 2; kf++) [[pv[kf], rw[kf], rw[kf + 1]], [pv[kf], rw[kf + 1], pv[kf + 1]]].forEach(function (T) { T = sd > 0 ? T : [T[0], T[2], T[1]]; tri('paint', T, [nn, nn, nn], WHT); }); pv = rw; } });       /* (Ronin: a painted strip just under the joint of hood and nose, so no hairline shows between the two sheets) */\n"+s[i:]
open(R+'index.html','w',encoding='utf-8',newline='').write(s)
