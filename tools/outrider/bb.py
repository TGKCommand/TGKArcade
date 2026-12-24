import subprocess,re,sys,json
sys.path.insert(0,'/tmp/work/qt/s');exec(open('/tmp/work/qt/s/car.py').read())
R='/tmp/work/wt_wx/';s=subprocess.run(['git','-C',R,'show','claude/ember-rsq5:index.html'],capture_output=True).stdout.decode('utf-8')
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
# ---- every table that has a Corvid entry gets an Outrider one (sound: the Kestrel's five-cylinder)
PAT=re.compile(r"(?<![\w.'\"])corvid:(\s*)");out=[];p=0;n=0;snd=0
for m in list(PAT.finditer(s)):
    v=bal(s,m.end());ln=s.count('\n',0,m.start())+1;w=v
    if 16560<ln<16760:
        q=[(abs(k.start()-m.start()),k) for k in re.finditer(r"(?<![\w.'\"])kestrel:\s*",s[max(0,m.start()-9000):m.start()+9000])];b=max(0,m.start()-9000)
        k=min(((abs(k.start()+b-m.start()),k.end()+b) for _,k in q))[1];w=bal(s,k);snd+=1
    if v.startswith('{z0:'):w=obj(RSXV)
    if v.startswith('{yb:'):w=obj(KV)
    e=m.end()+len(v);out.append(s[p:e]);out.append(', outrider: '+w);p=e;n+=1
s=''.join(out)+s[p:];print('tables',n,'sound',snd)
r("  CARS.vanta = deriveCar(CARS.phantom,","  CARS.outrider = deriveCar(CARS.corvid, function (c) { c.name = 'Outrider'; }); CARS2.outrider = Object.assign({}, CARS2.corvid, { name: 'Outrider', rw: 0.365, archR: 0.41, wz: 1.28, wx: 0.822, z0: -2.2, z1: 2.2 });       /* the tenth car (Jon, 2026-12-24): a boxy 1980s rally coupe; its body is drawn by rsBody */\n  CARS.vanta = deriveCar(CARS.phantom,")
i=s.index("    { id: 'bastion', name: 'Bastion'");j=s.index("\n",i);s=s[:j]+"\n    { id: 'outrider', name: 'Outrider', kind: 'Rally coupe', blurb: 'Square shoulders, all-weather grip and a five-cylinder howl. Built for the stage.' },"+s[j:]
print(s[i:j+30])
print('ids',s.count("'drover', 'corvid']"));s=s.replace("'drover', 'corvid']","'drover', 'corvid', 'outrider']")
r("['ember', 'kestrel', 'drover', 'corvid', 'bastion', 'phantom', 'vanta']","['ember', 'kestrel', 'drover', 'corvid', 'bastion', 'outrider', 'phantom', 'vanta']")
r("corvid: 2000, outrider: 2000, starter: 2400, bastion: 2800,","corvid: 2000, starter: 2400, bastion: 2800, outrider: 3200,")
r('    "car:phantom": "Car: Umbra','    "car:outrider": "Car: Outrider (Rally coupe)",\n    "car:phantom": "Car: Umbra')
s,k=re.subn(r"([\w.]+) === 'sentinel' \|\| \1 === 'ember'(?! \|\| \1 === 'outrider')",r"\1 === 'sentinel' || \1 === 'ember' || \1 === 'outrider'",s);print('cond',k)
r("STY = (car.carId === 'corvid' || car.carId === 'kestrel')","STY = (car.carId === 'corvid' || car.carId === 'kestrel' || car.carId === 'outrider')")
r("(R.kestrel, {","(R.outrider, { runners: [0.52, 0.36, 0.24, 0.40, 0.58], collector: 0.9, outLP: 6200, grit: 2.7, mix: [0.42, 0.48, 1.0], cyc: 0.10, burble: 1.6, gain: 1.339 });\n  (function (o, n) { for (var k in n) o[k] = n[k]; })(R.kestrel, {")
r("CFG.phantom = derive(","CFG.outrider = derive(0.365, 0.822, { spring: 0xe0b020, fTopY: 0.95, rTopY: 0.9 });\n    CFG.phantom = derive(")
r("KIND = ({ sentinel: 'ppmL'","KIND = ({ outrider: 'mm', sentinel: 'ppmL'")
def tab(name,new,after=0):
    global s
    i=s.index('outrider: ',s.index(name,after))+10;v=bal(s,i);print(name,v[:90]);s=s[:i]+new+s[i+len(v):]
s=s.replace("corvid: 'pmL', outrider: 'pmL'","corvid: 'pmL'",1)
tab("UKF = {","[0.155, 0.76, -0.85, 1.62, -1.78, 0.55, 0.50]")
tab("TSTY = {","{ k: 'blade', n: 3, bw: 0.020, fi: 0.07, back: 0.07 }")
tab("var WCAR = {","[0.17, 0.97, 1.28, [1.44, 1.14, 1.44], [-0.52, 1.12, 0.98], [-2.02, 0.17, 1.30], [0.590, 0.40, 1.66]]")
i=s.index("    corvid: { body: [0.97, 0.27");j=s.index('outrider: ',i)+10;v=bal(s,j);s=s[:j]+"{ body: [0.93, 0.25, 0.90, -2.15, 2.15], cab: [0.78, 0.90, 1.36, -1.6, 0.80], roof: [0.72, 1.36, 1.43, -1.15, 0.12], wz: 1.28, wz2: -1.28, wing: null, blade: null }"+s[j+len(v):]
i=s.index("    corvid: '<svg");j=s.index('outrider: ',i)+10;v=bal(s,j);s=s[:j]+v.replace('d="M3 20 L6 15 Q10 13 18 12 L30 6 Q34 5 40 5 Q50 6 58 11 L67 14 Q70 15 70 20 Z"','d="M3 20 L3 13 L5 12 L13 11.5 L22 5.5 Q23 5 25 5 L42 5 Q44 5 45 6 L52 12 L68 14 L69 20 Z"')+s[j+len(v):]
r("honey(hG, 0.0275, 1.42, 0.022);","if (!K.slats) honey(hG, 0.0275, 1.42, 0.022);")
# ---- liveries
s=s.replace("'gt3-van2': 240 })","'gt3-van2': 240, 'gt3-out1': 240, 'gt3-out2': 240 })")
r('    "livery:gt3-van2": "Livery: Vanta GT3 Afterburn"','    "livery:gt3-out1": "Livery: Outrider GT3 Forest Stage",\n    "livery:gt3-out2": "Livery: Outrider GT3 Night Stage",\n    "livery:gt3-van2": "Livery: Vanta GT3 Afterburn"')
i=s.index("    van2: { car: 'vanta'");j=s.index("\n",i);s=s[:j]+",\n    out1: { car: 'outrider', name: 'Outrider GT3 Forest Stage', geo: { tx: 0.36, nx: 0.55 }, c1: '#f3f1ea', c2: '#1f6b3a', c3: '#e2b11c', ink: '#14301f', s1: 'TIMBERLINE', s2: 'STAGE TIMING', num: '4', style: 'stripe' },\n    out2: { car: 'outrider', name: 'Outrider GT3 Night Stage', geo: { tx: 0.36, nx: 0.55 }, c1: '#14171c', c2: '#ffb400', c3: '#e8eaed', ink: '#ffffff', s1: 'LUMEN', s2: 'RALLY LAMPS', num: '85', style: 'chevron' }"+s[j:]
# ---- a grille of flat bars in place of the mesh
r("gm(gI, 0.026);","if (!K.slats || lite) gm(gI, 0.026);")
r("(K.vane || []).forEach(function (v) { blade(","if (K.slats && !lite) (function () { var gy = K.grille.map(function (p) { return p[1]; }), y0 = Math.min.apply(null, gy), y1 = Math.max.apply(null, gy), xm = Math.max.apply(null, K.grille.map(function (p) { return p[0]; })) - 0.012; for (var q = 1; q <= K.slats; q++) blade([[0, y0 + (y1 - y0) * q / (K.slats + 1)], [xm, y0 + (y1 - y0) * q / (K.slats + 1)]], 0.0085, 0.006, 0.040, [0.115, 0.118, 0.126]); })();       /* (Outrider: seven flat bars) */\n    (K.vane || []).forEach(function (v) { blade(")
open(R+'index.html','w',encoding='utf-8',newline='').write(s)
