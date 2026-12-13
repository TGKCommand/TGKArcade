import json,sys
def load(f):
    D=json.load(open(f)); out={}
    for car,v in D.items():
        for s in v['sections']:
            g=[w[0] for x in s['samples'] for w in x['w'] if w[0] is not None]; cl=[w[1] for x in s['samples'] for w in x['w']]
            if not g: continue
            g.sort(); n=len(g)
            out.setdefault(s['name'],{})[v['car']]=dict(med=g[n//2],mn=g[0],mx=g[-1],fl=sum(1 for x in g if x>0.015)/n,sk=sum(1 for x in g if x<-0.015)/n,lim=sum(1 for x in cl if x<=-0.0945 or x>=0.0795)/len(cl))
    return out
A=load(sys.argv[1]); B=load(sys.argv[2]) if len(sys.argv)>2 else None
for sec in A:
    a=A[sec]; L=list(a.values())
    line=f"{sec:24s} new: med {min(x['med'] for x in L)*100:+.1f}..{max(x['med'] for x in L)*100:+.1f} | min {min(x['mn'] for x in L)*100:+.1f} max {max(x['mx'] for x in L)*100:+.1f} | float>1.5cm {max(x['fl'] for x in L)*100:.0f}% sink>1.5cm {max(x['sk'] for x in L)*100:.0f}% atLimit {max(x['lim'] for x in L)*100:.0f}%"
    if B and sec in B:
        b=list(B[sec].values()); line+=f"  || old: med {min(x['med'] for x in b)*100:+.1f}..{max(x['med'] for x in b)*100:+.1f} min {min(x['mn'] for x in b)*100:+.1f} max {max(x['mx'] for x in b)*100:+.1f} fl {max(x['fl'] for x in b)*100:.0f}% sk {max(x['sk'] for x in b)*100:.0f}%"
    print(line)
