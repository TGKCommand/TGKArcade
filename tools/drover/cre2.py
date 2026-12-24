import cre
from cre import *
_h=np.load(O+'hraw.npy');BO=1.2
def hs(x,z):
    u=np.clip(np.abs(x)/.01,0,_h.shape[0]-1.001);v=np.clip((z-1.0)/.01,0,_h.shape[1]-1.001);i=u.astype(int);j=v.astype(int);p=u-i;q=v-j;return (_h[i,j]*(1-p)+_h[i+1,j]*p)*(1-q)+(_h[i,j+1]*(1-p)+_h[i+1,j+1]*p)*q
def mk(P,w,cap,f0,f1,srch=.022,win=None,sgn=None,s=None,boost=BO):
    old=cre.smp
    if s:cre.smp=s
    C,k,e=trace(P,srch=srch,win=win or .045);cre.smp=old
    if sgn:k=np.where(np.sign(k)==sgn,k,0)
    k=np.clip(k*boost,-cap,cap);l=np.r_[0,np.cumsum(np.hypot(*np.diff(C,axis=0).T))]
    if f0:k=k*sm5(l/f0)
    if f1:k=k*sm5((l[-1]-l)/f1)
    return dict(p=[[round(float(c[0]),4),round(float(c[1]),4),round(float(-q*w/4),5)] for c,q in zip(C,k)],w=w)
S=C0
def FX(*q):
    t=np.linspace(0,1.45,1500);o=[]
    for x,y in q:
        y_=np.full(1500,y);d=smp(t,y_);k=~np.isnan(d);d=np.interp(t,t[k],d[k]);p=at(t)+nrm(t)*d[:,None];o.append((float(t[np.argmin(np.abs(p[:,0]-x))]) if x>0 else 0.,y))
    return o
def fx(P,w,h,f0,f1,step=.05):
    P=np.array(P,float);s_=np.r_[0,np.cumsum(np.hypot(*np.diff(P,axis=0).T))];t=np.unique(np.r_[np.arange(0,s_[-1],step),s_]);k=np.full(len(t),h)
    if f0:k=k*sm5(t/f0)
    if f1:k=k*sm5((s_[-1]-t)/f1)
    return dict(p=[[round(float(np.interp(v,s_,P[:,0])),4),round(float(np.interp(v,s_,P[:,1])),4),round(float(q),5)] for v,q in zip(t,k)],w=w)
CR=[mk([(1.95,.990),(2.5,.994),(3.0,1.003),(3.5,1.008),(4.0,1.008),(4.5,1.005),(5.0,.991),(5.2,.976),(5.45,.962)],.04,1.5,.4,.3,srch=.012,win=.035,sgn=-1)]
HP=lambda *q:[(x,z) for z,x in q]
HC=[fx(HP((2.22,.245),(1.99,.313),(1.79,.350),(1.49,.385),(1.14,.408)),.045,.011,.3,.12),
 mk(HP((2.28,.45),(2.03,.545),(1.71,.652),(1.39,.727),(1.12,.780)),.045,1.4,.2,.12,s=hs,boost=2.2,win=.035,sgn=-1),
 mk(HP((2.16,.545),(1.87,.672),(1.55,.768),(1.20,.832)),.04,1.2,.2,.12,s=hs,boost=2.2,win=.03,sgn=1)]
def tent(L,a,y,curv=False):
    sh=np.shape(a);a=np.ravel(np.broadcast_arrays(a,y)[0]).astype(float);y=np.ravel(np.broadcast_arrays(np.empty(sh),y)[1]).astype(float) if np.shape(y)!=sh else np.ravel(y).astype(float);o=np.zeros(len(a))
    for c in L:
        p=np.array(c['p']);w=c['w'];best=np.full(len(a),1e9);h=np.zeros(len(a))
        for A_,B_ in zip(p[:-1],p[1:]):
            d=B_[:2]-A_[:2];t=np.clip(((a-A_[0])*d[0]+(y-A_[1])*d[1])/(d@d),0,1);r=np.hypot(a-A_[0]-t*d[0],y-A_[1]-t*d[1]);k=r<best;best[k]=r[k];h[k]=(A_[2]+t*(B_[2]-A_[2]))[k]
        if curv:o+=np.where(best<w,2*h/w**2,0);continue
        o+=h*np.clip(1-np.sqrt(best**2+.0015**2)/w,0,1)**2
    return o.reshape(sh)
# flat facets with hard folds: rows of (distance, height, depth), depths by least squares off the model
def rows(a0,a1,w,trk,own=(),step=.06,mask=None,sm=1.6):
    aa_=np.unique(np.r_[np.arange(a0,min(a1,LN),step),min(a1,LN)]);yk=np.array([[np.interp(a,*np.array(t).T) for t in trk] for a in aa_]);K=len(trk);D=np.zeros_like(yk);M_=np.where(mask if mask is not None else ok,d0,np.nan)
    for i,a in enumerate(aa_):
        I=np.abs(A0-a)<.035;ks=yk[i];q=M_[I];yy_=np.broadcast_to(Y0,q.shape);k=~np.isnan(q)&(yy_<ks[0]+.001)&(yy_>ks[-1]-.001);y=yy_[k];v=q[k];B=np.zeros((len(y),K))
        for j in range(K-1):
            s=(y<=ks[j])&(y>ks[j+1]-1e-9);t=(ks[j]-y[s])/(ks[j]-ks[j+1]);B[s,j]=1-t;B[s,j+1]=t
        w_=np.ones(len(y));L=np.zeros((K-2,K))
        for j in range(K-2):L[j,j:j+3]=[1,-2,1]
        for _ in range(8):
            x=np.linalg.solve((B.T*w_)@B+.02*L.T@L+1e-9*np.eye(K),(B.T*w_)@v) if len(y) else np.zeros(K);w_=1/(1+((B@x-v)/.004)**2)
        D[i]=x
    from scipy.signal import medfilt
    for j in range(K):D[:,j]=gf(medfilt(np.pad(D[:,j],2,mode='edge'),5)[2:-2],sm,mode='nearest')
    for j,(ref,o) in dict(own).items():D[:,j]=D[:,ref]+o
    return dict(w=w,k=[[[round(float(a),4),round(float(yk[i,j]),4),round(float(D[i,j]),4)] for i,a in enumerate(aa_)] for j in range(K)])
hz=lambda y:[(0,y),(LN,y)]
ds_=ok.copy()
for a_,y_ in((3.24,.895),(4.17,.90)):ds_&=~((np.abs(aa-a_)<.22)&(np.abs(yy-y_)<.075))
ds_&=~((aa>2.38)&(aa<2.97)&(yy>.965));ds_&=~((yy<.265)&(aa>1.9)&(aa<4.4))
ds_&=~((aa<2.40)&(aa>1.2));ds_&=~((aa>3.88)&(aa<5.2))
_mf=ok&~((aa<1.4)&ins(IN,.004,xx,yy))&~((aa>.95)&(yy<.66))
_sh=[(1.25,.905),(1.5,.942),(1.75,.968)]+[tuple(q[:2]) for q in CR[0]['p'] if q[0]<5.3]+[(5.45,.962)]
FZ=[rows(5.12,LN,[5.02,5.22,9,10],[[(5.1,.822),(5.31,.815),(5.6,.795),(5.83,.793),(5.98,.838),(LN,.840)],[(5.1,.800),(5.31,.796),(5.6,.770),(5.83,.772),(5.98,.803),(LN,.804)],[(5.1,.745),(5.54,.725),(5.88,.668),(LN,.664)],[(5.1,.70),(5.54,.690),(5.88,.634),(LN,.631)],[(5.1,.575),(5.3,.598),(5.55,.598),(5.75,.580),(LN,.577)],[(5.1,.520),(5.35,.532),(5.6,.545),(LN,.548)],hz(.512),hz(.492),hz(.462),hz(.448),hz(.390),hz(.365),hz(.300),hz(.150)],own=[(6,(5,-.002)),(7,(5,.004)),(8,(5,-.012)),(9,(5,-.010)),(10,(5,-.018)),(11,(5,-.036)),(12,(5,-.042)),(13,(5,-.080))],sm=1.2),
 rows(2.42,3.86,[1.24,1.66,5.00,5.26],[_sh,[(1.25,.845),(1.5,.878),(1.8,.900),(2.5,.915),(3.0,.924),(4.2,.932),(5.45,.905)],[(1.25,.68),(1.5,.64),(2.0,.60),(3,.60),(4.2,.60),(5.0,.64),(5.45,.68)]],mask=ds_,sm=4),
 rows(2.42,3.86,[1.98,2.30,3.92,4.2],[[(1,.33),(2.3,.41),(3.0,.445),(3.9,.47),(5,.48)],[(1,.30),(2.3,.350),(2.7,.375),(3.2,.392),(3.9,.402),(5,.41)],[(1,.27),(2.3,.297),(3,.318),(3.85,.343),(5,.36)],hz(.243),hz(.150)],own=[(3,(2,-.018)),(4,(2,-.055))],mask=ds_,sm=4),
 rows(.60,.95,[.46,.54,1.06,1.30],[[(.6,.676),(.95,.704),(1.3,.72)],[(.6,.642),(.75,.655),(.95,.672),(1.3,.70)],[(.6,.598),(.75,.612),(.95,.628),(1.3,.65)],[(.6,.576),(.75,.580),(.95,.590),(1.3,.60)],hz(.560),hz(.283)],own=[(4,(3,0)),(5,(3,-.006))],mask=_mf)]
_c0,_c1=FX((.486,.27),(.674,.20));_c0=_c0[0];_c1=_c1[0]
def _cr(yi,yo,d):return [[0.,yi,d],[round(_c0*.5,4),yi,d],[round(_c0-.03,4),yi,d],[round(_c0,4),round(yi-.003,4),d]]+[[round(_c0+(_c1-_c0)*t,4),round(yi+(yo-yi)*t,4),d] for t in(.25,.5,.75)]+[[round(_c1,4),round(yo+.003,4),d],[round(_c1+.03,4),yo,d],[1.28,yo,d]]
FZ[1]['e']=1
CH=dict(w=[-2,-1,1.0,1.28],r=1,k=[_cr(.283,.283,0),_cr(.262,.216,-.003),_cr(.238,.192,-.028),_cr(.194,.176,-.030),_cr(.150,.146,-.046)])
_rg=FX((.437,.756),(.622,.622),(.503,.290))+[(0.,.284)];RP=[(0,1.05),(_rg[0][0],1.05)]+[tuple(map(float,q)) for q in _rg]
def _band():
    q=Path(RP).contains_points(np.c_[aa.ravel(),yy.ravel()]).reshape(aa.shape)&ok&(yy<.75)&~ins(OP,.006,xx,yy);a=aa[q];y=yy[q]-.7;v=d0[q];B=np.c_[np.ones(len(a)),y,y*y,a*a,a*a*y,a**4];w_=np.ones(len(a))
    for _ in range(20):x=np.linalg.solve((B.T*w_)@B+1e-6*np.eye(6),(B.T*w_)@v);w_=1/(1+((B@x-v)/.01)**2)
    print('band',len(a),'med mm',np.median(np.abs(B@x-v))*1000,x);return [round(float(t),6) for t in x]
for r_ in FZ[0]['k'][5:]:      # the bumper's ledge turns down at the corners, as a chevron
    d5=np.interp(5.45,[q[0] for q in FZ[0]['k'][5]],[q[2] for q in FZ[0]['k'][5]]);o_=r_[-1][2]-FZ[0]['k'][5][-1][2];y0_=np.interp(5.5,[q[0] for q in r_],[q[1] for q in r_]);n_=[q for q in r_ if q[0]>5.49]
    if r_ is FZ[0]['k'][5]:continue
    r_[:]=[[round(float(a_),4),round(float(y0_-1.0*((5.42-a_)+((5.42-a_)**2+.0016)**.5-((5.42-5.48)+((5.42-5.48)**2+.0016)**.5))),4),round(float(d5+o_),4)] for a_ in np.arange(5.0,5.481,.04)]+n_
RG_=dict(p=[[round(a,4),round(y,4)] for a,y in RP],c=_band(),w=.012,t=.752)
if __name__=='__main__':
    for i,c in enumerate(CR+HC):print(i,c['w'],c['p'][::max(1,len(c['p'])//6)])
    for z in FZ[1:]:
        for r in z['k']:print(r[::max(1,len(r)//5)])
