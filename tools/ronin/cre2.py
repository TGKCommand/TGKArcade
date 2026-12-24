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
def hk(P,w,hs):
    P=np.array(P,float);t=np.unique(np.r_[np.arange(P[-1,1],P[0,1],.05),P[:,1]])[::-1];return dict(p=[[round(float(np.interp(-z,-P[:,1],P[:,0])),4),round(float(z),4),round(float(np.interp(-z,-P[:,1],hs)),5)] for z in t],w=w)
HC=[hk(HP((2.045,.424),(1.99,.428),(1.90,.440),(1.8,.455),(1.6,.488),(1.4,.519),(1.2,.548),(1.10,.562),(1.05,.569)),.040,[.003,.009,.013,.013,.013,.013,.013,.012,0]),
 hk(HP((2.045,.452),(1.99,.458),(1.90,.473),(1.8,.489),(1.6,.523),(1.4,.554),(1.2,.583),(1.10,.597),(1.05,.604)),.040,[-.002,-.008,-.012,-.012,-.012,-.012,-.012,-.011,0])]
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
_YT=[(0,.762),(.3,.764),(.38,.765),(.44,.7645),(.476,.7645),(.512,.753),(.6,.752),(.7,.750),(.85,.755),(1.0,.765),(1.1,.777),(1.2,.790),(1.35,.812),(4.5,.935),(4.8,.938),(5.1,.946),(5.3,.956),(5.5,.963),(LN,.968)]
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
_b=[4.55,4.8,4.9,5.0,5.05,5.1,5.15,5.2,5.25,5.35,5.45,5.48,5.5,5.55,5.6,5.8,LN]
_q=lambda a,d:np.interp(_b,a,d)
_o=[4.55,4.8,5.0,5.2,5.4,5.6,5.8,LN]
_R=[_q(_o,v) for v in([-.150,-.176,-.182,-.196,-.200,-.190,-.178,-.176],[-.115,-.143,-.142,-.172,-.190,-.186,-.175,-.173],[-.085,-.106,-.113,-.150,-.161,-.146,-.133,-.131],[-.080,-.099,-.107,-.141,-.158,-.153,-.146,-.144],[-.050,-.062,-.060,-.089,-.113,-.106,-.097,-.096],[-.022,-.026,-.026,-.012,-.013,-.003,.007,.008],[-.022,-.022,-.022,-.008,-.009,.001,.011,.012],[-.028,-.029,-.026,-.013,-.014,-.006,.003,.004])]
_g=[4.55,4.9,5.0,5.05,5.1,5.15,5.2,5.45,5.48,5.55,LN]
_g1=[.205,.215,.262,.300,.340,.372,.387,.387,.381,.369,.369]          # the groove over the exhaust: its top edge, its lower edge, and the frame below it
_g2=[.185,.195,.240,.276,.314,.346,.371,.373,.362,.331,.331]
_Y=lambda v,o=0:(lambda a:float(np.interp(a,_g,v))+o)
_R+=[_q([4.55,4.9,5.05,5.1,5.15,5.2,5.45,5.5,LN],[-.036,-.036,-.032,-.040,-.042,-.036,-.036,-.042,-.036]),_q([4.55,4.9,5.05,5.1,5.15,5.2,5.45,5.5,LN],[-.038,-.038,-.040,-.052,-.050,-.038,-.038,-.050,-.042]),_q([4.55,4.9,5.05,5.15,5.2,5.45,5.6,LN],[-.034,-.026,-.018,-.012,-.004,-.010,-.014,-.006]),_q([4.55,4.9,5.05,5.15,5.2,5.45,5.6,LN],[-.038,-.032,-.026,-.018,-.014,-.018,-.020,-.012]),np.full(len(_b),-.050)]
_yr=[_e(.012),.898,.836,.814,.586,.549,.475,.402,_Y(_g1),_Y(_g2),_Y(_g2,-.009),_Y(_g2,-.030),.135]
FZ=[dict(w=[-2,-1,1.02,1.22],k=ex_(_k,[_A0,_A1,_L-.010,_L,_S,_B,_B-.004,_B-.014,_B-.012,_B-.030],[_e(.012),_e(.034),.562,.536,.512,.392,.376,.196,.178,.135])),
 dict(w=[4.62,4.80,9,10],k=ex_(_b,_R,_yr)),
 rows(2.26,3.62,[1.02,1.22,4.62,4.80],TRK,own=[(7,(6,-.012))],mask=ds_,sm=4)]
FZ[2]['e']=0
CT=[dict(w=.046,p=[[.401,.544,0],[.406,.558,.012],[.418,.60,.015],[.440,.655,.015],[.462,.705,.015],[.472,.735,.012],[.476,.764,.004]]),
 dict(w=.046,p=[[.447,.544,0],[.452,.558,-.012],[.464,.60,-.015],[.488,.655,-.015],[.512,.705,-.015],[.516,.735,-.012],[.512,.755,-.003]]),
 dict(w=.050,p=[[.838,.200,.008],[.862,.28,.012],[.872,.335,.012],[.880,.385,.006]])]
CH=None;RG_=None
if __name__=='__main__':
    for i,c in enumerate(CR+HC):print(i,c['w'],c['p'][::max(1,len(c['p'])//6)])
    for z in FZ[1:]:
        for r in z['k']:print(r[::max(1,len(r)//5)])
