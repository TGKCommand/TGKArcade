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
CR=[mk([(1.95,1.146)]+S['shoulder'][4:],.05,1.6,.45,0,sgn=-1),
 mk(S['door'],.045,1.3,.3,.35),mk(S['doorU'],.045,1.1,.3,.3),
 mk(S['mid3'],.04,.7,.3,.3,sgn=-1),mk([(2.25,1.02),(3.0,1.056),(4.1,1.10)],.04,.5,.2,.2,sgn=-1),
 mk(FX((.925,.792),(.76,.784),(.625,.776)),.035,1.3,.12,.03),
 mk(FX((.905,.662),(.76,.655),(.592,.650)),.03,1.1,.12,.03),mk(FX((.900,.733),(.76,.700),(.592,.654)),.03,1.0,.12,.03),
 mk(S['shelf'],.045,2.2,.3,0),mk(S['shelfU'],.04,1.9,.25,0),
 mk(S['duck'],.03,.9,.3,0,sgn=1),
 mk([(5.40,1.047),(5.80,1.047),(5.90,1.035)],.03,.9,.15,.1,sgn=-1),mk(S['litB'],.035,2.4,.3,0,sgn=1),
 fx(FX((.560,.835),(.617,.775),(.545,.625),(.473,.472)),.03,.0065,.06,0),fx(FX((.473,.472),(.44,.460),(.2,.458),(.0,.458)),.03,.0065,0,0)]
HP=lambda *q:[(x,z) for z,x in q]
HC=[fx(HP((2.24,.31),(1.99,.368),(1.79,.413),(1.39,.443),(1.14,.462)),.045,.0085,.3,.15),
 mk(HP((2.26,.51),(2.03,.60),(1.71,.683),(1.39,.758),(1.13,.803)),.045,1.6,.2,.12,s=hs,boost=1.9,win=.035,sgn=-1),
 mk(HP((2.16,.585),(1.87,.706),(1.55,.796),(1.24,.848)),.04,1.4,.2,.12,s=hs,boost=1.9,win=.03,sgn=1)]
CR0=CR;CR=[CR0[i] for i in(0,3,10,11,12)]       # (the rest are folds of the flat facets now)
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
tk=lambda i:[q[:2] for q in CR0[i]['p']]
hz=lambda y:[(0,y),(LN,y)]
rel=lambda K,j0:[(j0+i,(j0-1,o)) for i,o in enumerate(K)]
_sh=tk(0);_do=tk(1);_du=tk(2);_sf=tk(8);_lb=tk(12)
ds_=ok.copy()
for a_,y_ in((3.29,1.05),(4.22,1.075)):ds_&=~((np.abs(aa-a_)<.22)&(np.abs(yy-y_)<.08))
ds_&=~((aa<3.12)&(yy>1.02)&(aa>2.35));ds_&=~((yy<.37)&(aa>1.9)&(aa<4.4))
ds_&=~((aa<2.36)&(aa>1.2)&(yy<1.07));ds_&=~((aa>3.98)&(aa<5.2)&(yy<1.12))
_mf=ok&~((aa<1.3)&ins(IN,.006,xx,yy))
def bp(P):P=np.array(P)[::-1];return [tuple(q) for q in P]
_f1=bp(FX((.925,.790),(.76,.784),(.625,.776)));_f2=bp(FX((.900,.733),(.76,.700),(.592,.656)));_f3=bp(FX((.905,.662),(.76,.655),(.592,.640)))
FZ=[rows(5.18,LN,[5.02,5.20,9,10],[_lb,hz(.790),[(5.1,.776),(5.7,.774),(6.0,.765),(LN,.763)],_sf,hz(.645),hz(.624),hz(.600),hz(.574),hz(.560),hz(.545),hz(.512),hz(.470),hz(.300),hz(.2425)],own=rel([.024,.021,-.022,-.027,.008,.013,.002,-.010,-.030],5)),
 rows(2.42,3.90,[1.28,1.70,5.08,5.40],[_sh,[(2,1.075),(3,1.105),(4.2,1.13)],[(2,.90),(3,.93),(4.2,.965)],_du,_do,hz(.36),hz(.2425)],own=[(5,(4,-.020)),(6,(4,-.055))],mask=ds_,sm=4),
 rows(.60,1.16,[.42,.50,1.08,1.30],[hz(.806),_f1,_f2,_f3,hz(.62),hz(.458)],own=[(4,(3,0)),(5,(3,-.004))],mask=_mf)]
_c0,_c1=FX((.490,.42),(.650,.30));_c0=_c0[0];_c1=_c1[0]
def _cr(yi,yo,d):return [[0.,yi,d],[round(_c0*.5,4),yi,d],[round(_c0-.03,4),yi,d],[round(_c0,4),round(yi-.004,4),d]]+[[round(_c0+(_c1-_c0)*t,4),round(yi+(yo-yi)*t,4),d] for t in(.25,.5,.75)]+[[round(_c1,4),round(yo+.004,4),d],[round(_c1+.03,4),yo,d],[1.28,yo,d]]
CH=dict(w=[-2,-1,1.0,1.28],r=1,k=[_cr(.458,.458,0),_cr(.425,.335,-.003),_cr(.385,.290,-.032),_cr(.300,.250,-.034),_cr(.2425,.215,-.052)])
# the frame round the grille: one flat band, bevelled at its outer edge
_rg=FX((.487,.918),(.617,.776),(.473,.468))+[(0.,.458)];RP=[(0,1.05),(_rg[0][0],1.05)]+[tuple(map(float,q)) for q in _rg]
def _band():
    q=Path(RP).contains_points(np.c_[aa.ravel(),yy.ravel()]).reshape(aa.shape)&ok&(yy<.915)&~ins([(-.440,.497),(-.553,.785),(-.460,.880),(.460,.880),(.553,.785),(.440,.497)],.012,xx+0*yy,yy);a=aa[q];y=yy[q]-.7;v=d0[q];B=np.c_[np.ones(len(a)),y,y*y,a*a,a*a*y,a**4];w_=np.ones(len(a))
    for _ in range(20):x=np.linalg.solve((B.T*w_)@B+1e-6*np.eye(6),(B.T*w_)@v);w_=1/(1+((B@x-v)/.01)**2)
    print('band',len(a),'med mm',np.median(np.abs(B@x-v))*1000,x);return [round(float(t),6) for t in x]
for r_ in FZ[0]['k'][4:]:      # the ledge over the exhausts turns down at the corners, as a chevron
    d5=np.interp(5.45,[q[0] for q in FZ[0]['k'][4]],[q[2] for q in FZ[0]['k'][4]]);o_=r_[-1][2]-FZ[0]['k'][4][-1][2];y0_=r_[0][1];n_=[q for q in r_ if q[0]>5.49];r_[:]=[[a_,round(y0_-.80*((5.41-a_)+((5.41-a_)**2+.0016)**.5-((5.41-5.48)+((5.41-5.48)**2+.0016)**.5)),4),round(float(d5+o_),4)] for a_ in np.arange(5.0,5.481,.04)]+n_
RG_=dict(p=[[round(a,4),round(y,4)] for a,y in RP],c=_band(),w=.016)
if __name__=='__main__':
    for i,c in enumerate(CR+HC):print(i,c['w'],c['p'][::max(1,len(c['p'])//6)])
    for z in FZ[1:]:
        for r in z['k']:print(r[::max(1,len(r)//5)])
