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
HC=[fx(HP((2.04,.424),(1.8,.452),(1.6,.478),(1.4,.505),(1.1,.542)),.035,.012,.2,.12),
 fx(HP((2.02,.458),(1.8,.490),(1.6,.518),(1.4,.546),(1.1,.582)),.035,-.011,.2,.12)]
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
ds_=ok&~((np.abs(aa-3.05)<.22)&(np.abs(yy-.785)<.05))&~((np.abs(aa-3.94)<.22)&(np.abs(yy-.805)<.05))&~((aa>2.1)&(aa<2.65)&(yy>.885))&~((aa<2.24)&(aa>1.0))&~((aa>3.62)&(aa<4.75))
TRK=[[(1.0,.722),(1.3,.772),(1.6,.812),(2.0,.850),(2.3,.862),(3.0,.884),(3.6,.897),(4.3,.902),(4.9,.892)],[(1.0,.69),(1.3,.735),(1.6,.772),(2.0,.800),(2.5,.815),(3.1,.835),(3.7,.850),(4.3,.855),(4.9,.848)],[(1.0,.640),(1.3,.690),(1.6,.718),(2.0,.733),(2.3,.735),(5,.735)],hz(.585),[(1,.345),(2.2,.350),(3.6,.384),(5,.39)],[(1,.315),(2.2,.320),(3.6,.352),(5,.36)],[(1,.240),(2.2,.245),(3.6,.252),(5,.255)],hz(.150)]
_YT=[(0,.762),(.5,.757),(.6,.754),(.7,.751),(.85,.755),(1.0,.765),(1.1,.777),(1.2,.790),(1.35,.812),(4.5,.935),(4.8,.938),(5.1,.946),(5.3,.956),(5.5,.963),(LN,.968)]
def ex_(ks,cols,y):
    o=[]
    for c,y_ in zip(cols,y):o.append([[round(float(a),4),round(float(y_(a) if callable(y_) else y_),4),round(float(np.interp(a,ks,c)),4)] for a in np.unique(np.r_[np.arange(ks[0],ks[-1],.05),ks])])
    return o
_e=lambda d:(lambda a:float(np.interp(a,*np.array(_YT).T))-d)
_k=[0,.3,.5,.6,.7,.85,1.0,1.1,1.2,1.3]
def _s(ks,y):       # depth of the model along a line, smoothed
    o=[]
    for a in ks:
        I=np.abs(A0-a)<.04;v=[np.interp(y(a),Y0[~np.isnan(r)],r[~np.isnan(r)]) for r in np.where(ok,d0,np.nan)[I] if (~np.isnan(r)).sum()>5];o.append(float(np.median(v)))
    print('line',np.round(o,3));return np.array(o)
_A0=_s(_k,_e(.012));_A1=_s(_k,_e(.034))
_p=np.array;_S=_p([-.030,-.036,-.038,-.037,-.029,-.004,.006,.005,.004,.002]);_L=_p([-.092,-.098,-.127,-.119,-.102,-.058,-.025,-.024,-.020,-.018]);_B=_p([-.020,-.028,-.028,-.027,-.018,.004,.006,.005,.004,.002])
_b=[4.55,4.8,5.0,5.2,5.4,5.6,5.8,LN]
_T0=_p([-.150,-.176,-.182,-.196,-.200,-.190,-.178,-.176])
_R=[_T0,_p([-.115,-.143,-.142,-.172,-.190,-.186,-.175,-.173]),_p([-.085,-.106,-.113,-.150,-.161,-.146,-.133,-.131]),_p([-.080,-.099,-.107,-.141,-.158,-.153,-.146,-.144]),_p([-.050,-.062,-.060,-.089,-.113,-.106,-.097,-.096]),_p([-.022,-.026,-.026,-.012,-.013,-.003,.007,.008]),_p([-.022,-.022,-.022,-.008,-.009,.001,.011,.012]),_p([-.028,-.028,-.027,-.015,-.016,-.008,.002,.003]),_p([-.032,-.038,-.040,-.030,-.032,-.026,-.018,-.017]),_p([-.036,-.040,-.042,-.032,-.034,-.028,-.020,-.019]),_p([-.050,-.060,-.060,-.052,-.052,-.048,-.044,-.044])]
FZ=[dict(w=[-2,-1,1.02,1.22],k=ex_(_k,[_A0,_A1,_L-.010,_L,_S,_B,_B-.004,_B-.014,_B-.012,_B-.030],[_e(.012),_e(.034),.562,.536,.512,.392,.376,.196,.178,.135])),
 dict(w=[4.62,4.80,9,10],k=ex_(_b,_R,[_e(.012),.898,.836,.814,.586,.549,.475,.398,.374,.300,.135])),
 rows(2.26,3.62,[1.02,1.22,4.62,4.80],TRK,own=[(7,(6,-.012))],mask=ds_,sm=4)]
FZ[2]['e']=0
CH=None;RG_=None
if __name__=='__main__':
    for i,c in enumerate(CR+HC):print(i,c['w'],c['p'][::max(1,len(c['p'])//6)])
    for z in FZ[1:]:
        for r in z['k']:print(r[::max(1,len(r)//5)])
