import cre
from cre import *
_h=np.load(O+'hraw.npy');BO=1.2
def hs(x,z):
    u=np.clip(np.abs(x)/.01,0,_h.shape[0]-1.001);v=np.clip((z-.8)/.01,0,_h.shape[1]-1.001);i=u.astype(int);j=v.astype(int);p=u-i;q=v-j;return (_h[i,j]*(1-p)+_h[i+1,j]*p)*(1-q)+(_h[i,j+1]*(1-p)+_h[i+1,j+1]*p)*q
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
CR=[]
HP=lambda *q:[(x,z) for z,x in q]
HC=[fx(HP((1.92,.40),(1.8,.43),(1.6,.468),(1.4,.482),(1.1,.500)),.04,.011,.3,.12),
 fx(HP((1.93,.565),(1.8,.612),(1.6,.662),(1.4,.700),(1.2,.728),(1.06,.746)),.05,.013,.35,.12),
 fx(HP((1.84,.628),(1.7,.668),(1.4,.750),(1.2,.780),(1.06,.794)),.04,-.009,.3,.12)]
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
ds_=ok&~((np.abs(aa-3.0)<.22)&(np.abs(yy-.94)<.055))&~((aa>2.12)&(aa<2.75)&(yy>1.04))&~((yy<.375)&(aa>1.8)&(aa<4))&~((aa<2.14)&(aa>1.0))&~((aa>3.56)&(aa<4.75))
_mf=ok&~((aa<1.4)&ins(IN,.004,xx,yy))&~((aa>.92)&(yy<.80))
TRK=[[(1.2,.955),(1.6,.995),(2.0,1.010),(2.4,1.018),(3.0,1.026),(4.0,1.040),(4.6,1.045),(5.1,1.045)],[(1.2,.915),(1.6,.955),(2.0,.968),(2.4,.975),(3,.982),(4,.992),(4.6,.990),(5.1,.985)],[(1.2,.83),(1.6,.855),(2.4,.865),(4.6,.875),(5.1,.865)],[(1,.75),(5.4,.75)],[(1,.60),(5.4,.60)]]
FZ=[rows(4.85,LN,[4.80,5.00,9,10],[[(4.8,.856),(5.3,.862),(5.5,.912),(LN,.915)],[(4.8,.832),(5.3,.836),(5.5,.880),(LN,.883)],[(4.8,.738),(LN,.722)],[(4.8,.706),(LN,.692)],[(4.8,.644),(LN,.638)],[(4.8,.590),(5.4,.602),(LN,.602)],[(4.8,.535),(5.4,.542),(LN,.542)],hz(.514),hz(.494),hz(.474),hz(.456),hz(.415),hz(.340),hz(.215)],own=[(7,(6,.004)),(8,(6,-.016)),(9,(6,-.014)),(10,(6,.008)),(11,(6,.011)),(12,(6,-.006)),(13,(6,-.055))],sm=1.2),
 rows(2.18,3.52,[1.22,1.60,4.62,4.86],TRK,mask=ds_,sm=4),
 rows(2.18,3.52,[1.80,2.10,3.52,3.78],[[(1,.50),(2.1,.516),(3.5,.55),(5,.56)],[(1,.44),(2.1,.452),(2.8,.472),(3.5,.486),(5,.50)],[(1,.39),(2.1,.405),(2.8,.420),(3.5,.440),(5,.45)],hz(.330),hz(.215)],own=[(3,(2,-.018)),(4,(2,-.055))],mask=ds_,sm=4),
 rows(.58,.86,[.42,.50,.98,1.18],[[(.5,.778),(1.0,.790),(1.25,.82)],[(.55,.752),(.75,.756),(1.0,.768),(1.25,.785)],[(.55,.700),(.75,.700),(1.0,.713),(1.25,.735)],[(.55,.652),(.75,.650),(1.0,.660),(1.25,.68)],[(.55,.632),(.75,.632),(1.0,.642),(1.25,.655)],hz(.60),hz(.335)],own=[(5,(4,0)),(6,(4,-.006))],mask=_mf)]
_c0,_c1=FX((.400,.384),(.572,.290));_c0=_c0[0];_c1=_c1[0]
def _cr(yi,yo,d):return [[0.,yi,d],[round(_c0*.5,4),yi,d],[round(_c0-.03,4),yi,d],[round(_c0,4),round(yi-.003,4),d]]+[[round(_c0+(_c1-_c0)*t,4),round(yi+(yo-yi)*t,4),d] for t in(.25,.5,.75)]+[[round(_c1,4),round(yo+.003,4),d],[round(_c1+.03,4),yo,d],[1.18,yo,d]]
FZ[1]['e']=1
CH=dict(w=[-2,-1,.92,1.16],r=1,k=[_cr(.382,.382,0),_cr(.352,.296,-.003),_cr(.334,.262,-.024),_cr(.260,.246,-.028),_cr(.222,.219,-.044)])
_rg=FX((.378,.880),(.516,.729),(.396,.391))+[(0.,.381)];RP=[(0,1.05),(_rg[0][0],1.05)]+[tuple(map(float,q)) for q in _rg]
def _band():
    q=Path(RP).contains_points(np.c_[aa.ravel(),yy.ravel()]).reshape(aa.shape)&ok&(yy<.866)&~ins(OP,.006,xx,yy);a=aa[q];y=yy[q]-.7;v=d0[q];B=np.c_[np.ones(len(a)),y,y*y,a*a,a*a*y,a**4];w_=np.ones(len(a))
    for _ in range(20):x=np.linalg.solve((B.T*w_)@B+1e-6*np.eye(6),(B.T*w_)@v);w_=1/(1+((B@x-v)/.01)**2)
    print('band',len(a),'med mm',np.median(np.abs(B@x-v))*1000,x);return [round(float(t),6) for t in x]
for r_,fl_ in zip(FZ[0]['k'][7:],(.274,.268,.262,.256,.246,.234,.210)):      # the frame over the diffuser turns down at the corners, as a chevron
    d5=np.interp(5.10,[q[0] for q in FZ[0]['k'][6]],[q[2] for q in FZ[0]['k'][6]]);o_=r_[-1][2]-FZ[0]['k'][6][-1][2];y0_=np.interp(5.32,[q[0] for q in r_],[q[1] for q in r_]);n_=[q for q in r_ if q[0]>5.30]
    r_[:]=[[round(float(a_),4),round(float(max(fl_,y0_-.66*((5.09-a_)+((5.09-a_)**2+.0009)**.5-((5.09-5.29)+((5.09-5.29)**2+.0009)**.5)))),4),round(float(d5+o_),4)] for a_ in np.arange(4.80,5.291,.04)]+n_
RG_=dict(p=[[round(a,4),round(y,4)] for a,y in RP],c=_band(),w=.012,t=.868)
if __name__=='__main__':
    for i,c in enumerate(CR+HC):print(i,c['w'],c['p'][::max(1,len(c['p'])//6)])
    for z in FZ[1:]:
        for r in z['k']:print(r[::max(1,len(r)//5)])
