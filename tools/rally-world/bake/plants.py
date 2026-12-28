import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import trees as TM
from trees import *
S='/tmp/work/src/%s/1k/%s_1k.gltf';TX='/tmp/work/src/%s/1k/textures/%s_diff_1k.jpg'
def mask(n,how):
    p=TX%(n,n);im=cv2.cvtColor(cv2.imread(p),cv2.COLOR_BGR2RGB)
    a=np.clip((im.max(2).astype(int)-24)*12,0,255) if how=='black' else np.where(cv2.imread(p.replace('_diff_','_arm_'))[...,1]<222,255,0)
    TM._T[p]=np.ascontiguousarray(np.dstack([im,a.astype(np.uint8)]))
for n in ('grass_medium_01','grass_medium_02'): mask(n,'black')
mask('fern_02','arm')
G={n:gl.load(S%(n,n)) for n in ('grass_medium_01','grass_medium_02','fern_02','shrub_01','shrub_02','shrub_04','nettle_plant','fir_sapling_medium')}
mask2=TX%('fir_sapling_medium','fir_sapling_medium_twigs');im=cv2.cvtColor(cv2.imread(mask2),cv2.COLOR_BGR2RGB);a=np.clip((im.max(2).astype(int)-26)*12,0,255).astype(np.uint8);a[:,:150]=255;TM._T[mask2]=np.ascontiguousarray(np.dstack([im,a]))
def cent(q):
    p=q['pos'];c=(p.max(0)+p.min(0))/2;return dict(q,pos=p-np.array([c[0],p[:,1].min(),c[2]],np.float32))
for n in G: 
    if n!='fir_sapling_medium': G[n]=[cent(q) for q in G[n]]
big=lambda n,t:[q for q in G[n] if np.ptp(q['pos'][:,1])>t]
rng=np.random.default_rng(5)
def put(q,x,z,s,shade=True,lean=.12):
    a=rng.uniform(0,6.283);R=np.array([[np.cos(a),0,np.sin(a)],[0,1,0],[-np.sin(a),0,np.cos(a)]],np.float32);l=rng.normal(0,lean,2);M=np.array([[1,l[0],0],[0,1,0],[0,l[1],1]],np.float32)@R
    p=(q['pos']*s)@M.T+np.array([x,0,z],np.float32);h=p[:,1];v=(.42+.7*np.clip(h/.35,0,1)**.7)*rng.uniform(.82,1.12);return dict(q,pos=p.astype(np.float32),nrm=(q['nrm']@R.T).astype(np.float32),v=np.ascontiguousarray(np.broadcast_to(v,(len(p),)).astype(np.float32)))
W,H=512,256
def strip(w,h,items):
    """items: (list, count, smin, smax, edge taper). a strip w metres wide, h high"""
    out=[]
    for L_,n,s0,s1 in items:
        for k in range(n):
            q=L_[rng.integers(len(L_))];s=rng.uniform(s0,s1);hw=np.ptp(q['pos'][:,0])*s/2;m=max(0,w/2-hw*.9);x=rng.uniform(-m,m);x*=1;s*=1-.35*(abs(x)/(w/2))**3;out.append(put(q,x,rng.uniform(-.25,.25),s))
    im=shot(out,np.eye(3),0,h/2-.01,W/w,W,int(H*1),3) if abs(W/w-H/h)<1 else cv2.resize(shot(out,np.eye(3),0,h/2-.01,W/w,W,int(h*W/w),3).astype(np.float32),(W,H),interpolation=cv2.INTER_AREA);return im
gA=big('grass_medium_01',.17);gB=G['grass_medium_02'];fe=G['fern_02'];ne=big('nettle_plant',.08);s2=G['shrub_02'];s4=G['shrub_04']
def split(q):      # several plants in one mesh
    l=cc.comps(q,3);kd=q['pos'][:,0];o=np.argsort(kd);g=np.diff(kd[o]);cut=np.sort(np.argsort(-g)[:5]);ed=[-9]+[float((kd[o][c]+kd[o][c+1])/2) for c in cut if g[c]>.03]+[9];r=[]
    for a,b in zip(ed,ed[1:]):
        m=(kd>a)&(kd<=b)
        if m.sum()<300: continue
        mp=np.full(len(kd),-1,np.int64);mp[m]=np.arange(m.sum());I=mp[q['idx']];I=I[(I>=0).all(1)].astype(np.uint32);r.append(cent(dict(q,pos=q['pos'][m],nrm=q['nrm'][m],uv=q['uv'][m],idx=np.ascontiguousarray(I))))
    return r
s1=split(G['shrub_01'][0]);s4=split(s4[0]);print(len(s1),len(s4),[round(float(np.ptp(q['pos'][:,1])),2) for q in s1+s4],len(gA),len(ne))
T=[strip(1.5,.75,[(gA,34,1.0,1.9),(gB,8,.7,1.2)]),strip(1.5,.75,[(gA,26,1.0,1.8),(ne,5,1.6,2.6),(gB,8,.8,1.3)]),strip(1.7,.85,[(gB,20,1.0,1.9),(gA,16,1.,1.8)]),strip(1.7,.85,[(fe,4,1.0,1.45),(gA,12,1.,1.7)]),
   strip(2.2,1.1,[(fe,9,1.1,1.7)]),strip(2.0,1.0,[(s1,9,1.3,2.1),(gA,14,1.,1.8)]),strip(2.6,1.3,[(s2,3,.6,.8),(gB,8,1.,1.7)]),strip(2.0,1.0,[(s4,12,2.4,4.2),(gA,12,1.,1.8)]),
   strip(1.5,.75,[(ne,13,1.7,3.2),(gA,10,1.,1.6)]),strip(2.4,1.2,[(s1,5,1.6,2.6),(fe,4,1.1,1.5),(s4,5,3,4.4)])]
P=np.zeros((1024,2048,4),np.float32)
for k,t in enumerate(T): r,c=divmod(k,4);P[r*256:(r+1)*256,c*512:(c+1)*512]=t
# fern fronds from above, one leaf each
im=TM._T[TX%('fern_02','fern_02')];b=[(95,110,235,950),(320,20,450,790)]
for k,(x0,y0,x1,y1) in enumerate(b):
    f=np.rot90(im[y0:y1,x0:x1],-1).astype(np.float32)/255;f=cv2.resize(np.ascontiguousarray(f),(512,128),interpolation=cv2.INTER_AREA);P[768+k*128:896+k*128,0:512]=f
np.savez_compressed('/tmp/work/bake/plants.npz',p=(np.clip(P,0,1)*255+.5).astype(np.uint8))
json.dump([[1.5,.75],[1.5,.75],[1.7,.85],[1.7,.85],[2.2,1.1],[2,1],[2.6,1.3],[2,1],[1.5,.75],[2.4,1.2]],open('/tmp/work/bake/plants.json','w'))
from PIL import Image
a=Image.fromarray((np.clip(P,0,1)*255).astype(np.uint8),'RGBA');w=Image.new('RGB',a.size,(150,170,190));w.paste(a,(0,0),a);w.resize((1536,768)).save('/tmp/work/bake/pl.png')
