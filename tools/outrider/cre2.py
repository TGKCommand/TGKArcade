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
HC=[fx(HP((1.90,.455),(1.6,.474),(1.3,.490),(.94,.510)),.035,.011,.25,.12),
 fx(HP((1.88,.482),(1.6,.500),(1.3,.516),(.94,.538)),.035,-.009,.25,.12)]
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
ds_=ok&~((np.abs(aa-3.27)<.22)&(np.abs(yy-.83)<.05))&~((aa>2.1)&(aa<2.65)&(yy>.90))&~((aa<2.18)&(aa>1.0))&~((aa>3.56)&(aa<4.75))
TRK=[[(1.0,.768),(1.1,.772),(1.5,.788),(2.2,.797),(3,.802),(4,.812),(4.9,.822)],hz(.70),hz(.553),hz(.533),[(1,.375),(2.2,.378),(3.5,.388),(5,.39)],[(1,.285),(2.2,.287),(3.5,.293),(5,.30)],hz(.250),hz(.150)]
def ex_(ks,cols,y):return [[[round(float(a),4),y_,round(float(np.interp(a,ks,c)),4)] for a in np.unique(np.r_[np.arange(ks[0],ks[-1],.05),ks])] for c,y_ in zip(cols,y)]
_a=[0,.2,.36,.5,.6,.7,.75,.8,.85,.9,.95,1.0,1.05,1.15,1.3]
_P=np.array([-.118,-.122,-.128,-.131,-.131,-.115,-.097,-.074,-.049,-.034,-.026,-.024,-.023,-.014,-.008]);_B=np.array([-.020,-.022,-.024,-.029,-.033,-.005,.016,.028,.034,.028,.017,.012,.011,.010,.010])
_V=_B-.031
_rs=5.0
_b=[4.55,4.7,4.8,4.95,5.05,5.2,5.4,5.6,LN]
_T=np.array([-.006,-.010,-.016,.006,.011,-.054,-.079,-.077,-.073]);_C=np.array([.008,.008,.010,.033,.067,.008,-.019,-.018,-.014])
_U=np.array([-.100,-.106,-.108,-.088,-.060,-.101,-.127,-.127,-.123]);_M=np.array([-.022,-.024,-.029,-.012,-.005,-.071,-.095,-.100,-.096])
FZ=[dict(w=[-2,-1,1.02,1.22],k=ex_(_a,[_P-.038,_P-.002,_P+.003,_P+.008,_B,_B-.003,_V-.004,_V+.004,_B-.022,_B-.040],[.785,.771,.597,.579,.553,.404,.381,.222,.200,.135])),
 dict(w=[4.62,4.80,9,10],k=ex_(_b,[_U,_M,_T,_T+.004,_C,_C-.010,_C-.034,_C-.050],[.945,.822,.601,.579,.553,.420,.300,.140])),
 rows(2.22,3.52,[1.02,1.22,4.62,4.80],TRK,own=[(6,(4,-.004)),(7,(4,-.032))],mask=ds_,sm=4)]
FZ[2]['e']=0
CH=None;RG_=None
if __name__=='__main__':
    for i,c in enumerate(CR+HC):print(i,c['w'],c['p'][::max(1,len(c['p'])//6)])
    for z in FZ[1:]:
        for r in z['k']:print(r[::max(1,len(r)//5)])
