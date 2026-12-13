import json,sys
def load(p):
    try: return json.load(open(p))
    except Exception: return None
B=load('/tmp/work/rr/fleet_before.json'); A=load('/tmp/work/rr/fleet_after.json')
def stats(D):
    rows={}
    for car,v in D.items():
        for s in v['sections']:
            g=[w[0] for x in s['samples'] for w in x['w'] if w[0] is not None]
            cl=[w[1] for x in s['samples'] for w in x['w']]
            g.sort(); n=len(g)
            if not n: continue
            fl=sum(1 for x in g if x>0.015); sk=sum(1 for x in g if x<-0.015); clamp=sum(1 for x in cl if x<=-0.0945 or x>=0.0795)
            rows.setdefault(s['name'],{})[v['car']]=(g[n//2], g[int(n*.95)], g[-1], g[0], fl/n, sk/n, clamp/len(cl))
    return rows
for lab,D in (('BEFORE',B),('AFTER',A)):
    if not D: print(lab,'missing'); continue
    R=stats(D); print('==',lab)
    for sec,cars in R.items():
        med=[c[0] for c in cars.values()]; mx=max(c[2] for c in cars.values()); mn=min(c[3] for c in cars.values()); fl=max(c[4] for c in cars.values()); sk=max(c[5] for c in cars.values()); cl=max(c[6] for c in cars.values())
        print(f'{sec:32s} cars {len(cars)} | median gap {min(med)*100:+.1f}..{max(med)*100:+.1f} cm | max {mx*100:+.1f} min {mn*100:+.1f} cm | worst car: floating {fl*100:.0f}% sinking {sk*100:.0f}% at travel limit {cl*100:.0f}%')
