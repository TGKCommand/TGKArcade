# our merged build (R8 car living in the 'phantom' slot) -> the live game + a ninth car 'vanta'; Umbra keeps every live number
import re,sys
M=open('/tmp/merged.html').read(); L=open('/tmp/work/live_b/main.html').read()
def bal(s,i):
    d=0;q=None;st=i
    while True:
        c=s[i]
        if q:
            if c=='\\': i+=1
            elif c==q: q=None
        elif c in "'\"": q=c
        elif c in '{[(': d+=1
        elif c in '}])':
            if d==0: return s[st:i].rstrip()
            d-=1
        elif c==',' and d==0: return s[st:i].rstrip()
        i+=1
PAT=re.compile(r'(?<![\w.\'"])phantom:(\s*)')
def occ(s): return [(m.start(),m.end(),bal(s,m.end())) for m in PAT.finditer(s)]
oM,oL=occ(M),occ(L); print('tables',len(oM),len(oL)); assert len(oM)==len(oL)
out=[];p=0;own=0
for (a,b,v),(_,_,w) in zip(oM,oL):
    if v.startswith("{\n") or "name: 'Umbra'" in v[:200]: assert v==w; continue      # the old base shape: derived below
    out.append(M[p:a]); out.append('phantom: '+w+', vanta: '+(v if '[car.carId]' not in v else v)); p=b+len(v); own+=v!=w
out.append(M[p:]); s=''.join(out); print('own numbers in',own)
def one(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a[:90]); s=s.replace(a,b)
one("  var LIST = [\n    { id: 'sentinel'","  CARS.vanta = deriveCar(CARS.phantom, function (c) { c.name = 'Vanta'; });       /* the ninth car (Jon, 2026-12-22): its own body, drawn by rsBody; this only seeds the parts of the old shape that are still read */\n\n  var LIST = [\n    { id: 'sentinel'")
one("blurb: 'Low, wide and screaming. A naturally aspirated V10.' }","blurb: 'Low, wide and screaming. A naturally aspirated V10.' },\n    { id: 'vanta', name: 'Vanta', kind: 'Mid-engine hypercar', blurb: 'Pure black attitude. Wider, sharper and louder, with a V10 right behind your head.' }")
one("'kestrel', 'phantom', 'bastion', 'ember', 'drover', 'corvid']","'kestrel', 'phantom', 'vanta', 'bastion', 'ember', 'drover', 'corvid']",3)
one("'corvid', 'bastion', 'phantom'].forEach","'corvid', 'bastion', 'phantom', 'vanta'].forEach")
one('    "car:phantom": "Car: Umbra (Mid-engine supercar)",','    "car:phantom": "Car: Umbra (Mid-engine supercar)",\n    "car:vanta": "Car: Vanta (Mid-engine hypercar)",')
one("phantom: 3800, vanta: 3800","phantom: 3800, vanta: 4500")
one("bodyId === 'phantom' ||","bodyId === 'phantom' || bodyId === 'vanta' ||")
one("K.deck && id !== 'phantom'","K.deck && id !== 'phantom' && id !== 'vanta'")
one("(window.__fleet2 && car.carId === 'phantom')","(window.__fleet2 && (car.carId === 'phantom' || car.carId === 'vanta'))")
one("car.carId === 'phantom' ? 'm' : ''","car.carId === 'phantom' || car.carId === 'vanta' ? 'm' : ''")
one("car.carId === 'phantom', assets)","car.carId === 'phantom' || car.carId === 'vanta', assets)")
one("mid9 = car.carId === 'phantom';","mid9 = car.carId === 'phantom' || car.carId === 'vanta';")
# liveries
one("'gt3-umb2': 240","'gt3-umb2': 240, 'gt3-van1': 240, 'gt3-van2': 240")
one('    "livery:gt3-umb2": "Livery: Umbra GT3 Violet Shadow",','    "livery:gt3-umb2": "Livery: Umbra GT3 Violet Shadow",\n    "livery:gt3-van1": "Livery: Vanta GT3 Blackout",\n    "livery:gt3-van2": "Livery: Vanta GT3 Afterburn",')
i=s.index("    umb2: { car: 'phantom'");j=s.index("\n",i); assert not s[i:j].rstrip().endswith(',')
s=s[:j]+",\n    van1: { car: 'vanta', name: 'Vanta GT3 Blackout', geo: { dz: -0.5, tx: 0.535, nx: 0.655, tw: 0.12 }, c1: '#0b0c0e', c2: '#d3202b', c3: '#e8eaed', ink: '#ffffff', s1: 'NIGHTFALL', s2: 'ZERO LIGHT', num: '88', style: 'blades' },\n    van2: { car: 'vanta', name: 'Vanta GT3 Afterburn', geo: { dz: -0.5, tx: 0.535, nx: 0.655, tw: 0.12 }, c1: '#eceff2', c2: '#ff5a1f', c3: '#15181c', ink: '#15181c', s1: 'REDSHIFT', s2: 'HEATLINE FUEL', num: '10', style: 'wave' }"+s[j:]
# the lettering beside the number sits a little further forward on the Vanta (its door ends in a scoop); every other car keeps the live layout
A="c = p(0.065, 0.80); team(c[0], c[1], 0.50 * m, 0.15 * m, inkD, null); c = p(0.065, 0.665); txt(S.u, c[0], c[1], 0.062 * m, inkD, 'center', 'italic 800 ', 1.15, 0.48 * m);"
one(A,"var vn = S.van; c = p(vn ? 0.065 : 0.02, 0.80); team(c[0], c[1], (vn ? 0.50 : 0.60) * m, 0.15 * m, inkD, null); c = p(vn ? 0.065 : 0.02, 0.665); txt(S.u, c[0], c[1], 0.062 * m, inkD, 'center', 'italic 800 ', 1.15, (vn ? 0.48 : 0.58) * m);")
one("n: F.num, t: F.s1, u: F.s2, full: 1 };","n: F.num, t: F.s1, u: F.s2, full: 1, van: F.car === 'vanta' };")
one("txt(S.u, W * 0.5, H * 0.90, H * 0.105, inkD, 'center', 'italic 800 ', 1.15, W * 0.36); return; }","if (!S.van) txt(S.u, W * 0.5, H * 0.90, H * 0.105, inkD, 'center', 'italic 800 ', 1.15, W * 0.36); return; }")       # (its license plate sits there)
# the reworked front fender belongs to the Vanta alone: the other eight keep their live bodies
one("var frF = function (z) { return sm(","var frF = function (z) { return !K.fc ? 0 : sm(")
one("(w0 > 0 ? 1 - (K.musF","(w0 > 0 && K.fc ? 1 - (K.musF")
one("rl = T - RO(a, pA[1], nrmP(fold(a))), mix","rl = T - (K.fc ? RO(a, pA[1], nrmP(fold(a))) : 0.055 * (0.65 + 0.35 * sd)), mix")
one("K.hp ? Math.pow(t, 1.45) : t;","K.hp ? Math.pow(t, 1.45) : 1 - Math.pow(1 - t, 1.0);")
one("E[0] - (CB.rp ? Math.max(E[2], CB.rp) + 0.012 : E[2] + 0.022)","(CB.rp ? E[0] - (Math.max(E[2], CB.rp) + 0.012) : E[0] - E[2] - 0.022)",2)
s=s.replace("(Umbra: ","(Vanta: ").replace("a measured shape (Umbra)","a measured shape (Vanta)")
open('/tmp/work/wt_v/index.html','w').write(s); print(len(s),s.count('vanta'))
