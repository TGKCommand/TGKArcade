import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
# strips of plants for dry country, coast and farmland. usage: make_plants2.py <originals> <out>
import trees as TM
from trees import *
SRC,OUT=sys.argv[1],sys.argv[2];rng=np.random.default_rng(9);W,H=512,256
def load(n,tmin=0):
    P=gl.load(f'{SRC}/{n}/1k/{n}_1k.gltf');g={}
    for p in P:
        t=p['tex']
        if t not in TM._T:
            im=cv2.cvtColor(cv2.imread(t),cv2.COLOR_BGR2RGB);arm=cv2.imread(t.replace('_diff_','_arm_'));a=None
            if (im.max(2)<26).mean()>.12: a=np.clip((im.max(2).astype(int)-24)*12,0,255)
            elif n=='fern_02': a=np.where(arm[...,1]<222,255,0)
            TM._T[t]=np.ascontiguousarray(np.dstack([im,a.astype(np.uint8)]) if a is not None else im)
        g.setdefault(p['mesh'],[]).append(p)
    out=[]
    for m in g.values():
        A=np.concatenate([p['pos'] for p in m]);c=(A.max(0)+A.min(0))/2;b=A[:,1].min();q=[dict(p,pos=p['pos']-np.array([c[0],b,c[2]],np.float32)) for p in m];h=np.ptp(A[:,1])
        if h>=tmin: out.append(dict(parts=q,h=h,w=np.ptp(A[:,0])))
    return out
def put(o,x,z,s,lean=.1):
    a=rng.uniform(0,6.283);R=np.array([[np.cos(a),0,np.sin(a)],[0,1,0],[-np.sin(a),0,np.cos(a)]],np.float32);l=rng.normal(0,lean,2);M=np.array([[1,l[0],0],[0,1,0],[0,l[1],1]],np.float32)@R;b=rng.uniform(.82,1.14);r=[]
    for q in o['parts']:
        p=(q['pos']*s)@M.T+np.array([x,0,z],np.float32);v=((.46+.66*np.clip(p[:,1]/max(.15,o['h']*s*.7),0,1)**.7)*b).astype(np.float32);r.append(dict(q,pos=p.astype(np.float32),nrm=(q['nrm']@R.T).astype(np.float32),v=np.ascontiguousarray(v)))
    return r
def strip(w,items):
    h=w/2;out=[]
    for L_,n,s0,s1 in items:
        for k in range(n): o=L_[rng.integers(len(L_))];s=rng.uniform(s0,s1);m=max(0,w/2-o['w']*s*.45);x=rng.uniform(-m,m);out+=put(o,x,rng.uniform(-.25,.25),s*(1-.3*(abs(x)/(w/2))**3))
    return shot(out,np.eye(3),0,h/2-.01,W/w,W,H,3)
g1=load('grass_medium_01',.17);g2=load('grass_medium_02');ro=load('wild_rooibos_bush');ot=load('othonna_cerarioides');le=load('leipoldtia_schultzei');ic=load('crystalline_iceplant');di=load('didelta_spinosa');da=load('dandelion_01');ga=load('flower_gazania');em=load('flower_empodium');s3=load('shrub_03');we=load('weed_plant_02');ch=load('cheiridopsis_succulent');ne=load('nettle_plant',.08);s2=load('shrub_02')
SETS={'dry':[(1.4,[(g2,16,.8,1.4)]),(1.4,[(g2,9,.8,1.5),(ro,2,.7,1.)]),(2.0,[(ro,5,1.,1.6)]),(2.4,[(ot,3,.55,.8),(g2,5,1.,1.5)]),(2.2,[(le,2,1.,1.3)]),(1.4,[(ch,7,1.1,1.8),(ic,4,1.,1.5)]),(2.6,[(di,2,.6,.75),(g2,6,.9,1.4)]),(1.6,[(ga,2,.6,.9),(g2,6,.8,1.3)]),(2.4,[(s2,3,.55,.75)]),(1.6,[(ic,10,1.2,2.),(g2,5,.8,1.2)])],
 'farm':[(1.5,[(g1,36,1.,1.8)]),(1.5,[(g1,30,1.,1.7),(da,7,1.2,1.8)]),(1.6,[(g1,24,1.3,2.2),(g2,12,1.,1.5)]),(1.5,[(g1,22,1.,1.6),(em,9,1.1,1.6),(da,5,1.2,1.7)]),(1.8,[(g2,60,1.6,2.1)]),(1.6,[(ne,14,2.,3.4),(g1,12,1.,1.6)]),(2.2,[(ot,3,.6,.8),(g1,16,1.2,1.9)]),(1.4,[(we,12,1.5,2.4),(g1,18,.8,1.3)]),(1.5,[(s3,14,1.2,1.9),(g1,16,1.,1.6)]),(2.4,[(di,2,.55,.7),(g1,16,1.2,2.)])]}
from PIL import Image
for nm,S in SETS.items():
    P=np.zeros((1024,2048,4),np.float32)
    for k,(w,it) in enumerate(S): r,c=divmod(k,4);P[r*256:(r+1)*256,c*512:(c+1)*512]=strip(w,it)
    u=(np.clip(P,0,1)*255+.5).astype(np.uint8);np.savez_compressed(f'{OUT}/plants_{nm}.npz',p=u,s=np.array([[w,w/2] for w,_ in S]));a=Image.fromarray(u,'RGBA');b=Image.new('RGB',a.size,(150,170,190));b.paste(a,(0,0),a);b.resize((1024,512)).save(f'{OUT}/pl_{nm}.png');print(nm,flush=True)
