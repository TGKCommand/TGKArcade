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
CR=[]
HP=lambda *q:[(x,z) for z,x in q]
HC=[fx(HP((2.03,.205),(1.90,.232),(1.79,.256),(1.49,.291),(1.05,.352)),.04,.011,.3,.12),
 fx(HP((2.10,.375),(1.99,.425),(1.79,.493),(1.49,.573),(1.10,.650)),.05,.011,.2,.12),
 fx(HP((2.0,.465),(1.79,.565),(1.55,.638),(1.15,.722)),.045,-.007,.2,.12)]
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
ds_=ok&~((np.abs(aa-3.43)<.22)&(np.abs(yy-.80)<.062))&~((aa>2.22)&(aa<2.85)&(yy>.885))&~((yy<.235)&(aa>1.8)&(aa<4))&~((aa<2.16)&(aa>1.0))&~((aa>3.52)&(aa<4.9))
_mf=ok&~((aa<1.3)&ins(IN,.004,xx,yy))&~((aa>.86)&(yy<.60))
TRK=[[(1.15,.775),(1.5,.828),(1.9,.857),(2.3,.871),(3.3,.895),(4.2,.895),(4.6,.887),(4.9,.876),(5.2,.868)],[(1.15,.735),(1.5,.788),(1.9,.815),(2.3,.827),(3.0,.847),(3.5,.857),(4.4,.862),(4.9,.848),(5.2,.840)],[(1.15,.66),(1.5,.70),(1.9,.715),(2.3,.725),(3,.735),(4.4,.745),(5.2,.74)],[(1,.56),(5.5,.56)]]
FZ=[rows(4.80,LN,[4.74,4.94,9,10],[[(4.7,.79),(5.04,.762),(5.41,.748),(5.58,.800),(LN,.802)],[(4.7,.765),(5.04,.735),(5.41,.720),(5.58,.762),(LN,.764)],[(4.7,.72),(5.1,.700),(5.47,.640),(5.56,.620),(LN,.616)],[(4.7,.685),(5.1,.665),(5.47,.605),(LN,.590)],[(4.7,.550),(5.1,.565),(5.4,.558),(LN,.548)],[(4.7,.490),(5.1,.505),(5.4,.510),(LN,.510)],hz(.425),hz(.408),hz(.392),hz(.380),hz(.342),hz(.285),hz(.140)],own=[(6,(5,.004)),(7,(5,-.014)),(8,(5,-.012)),(9,(5,.010)),(10,(5,.013)),(11,(5,-.006)),(12,(5,-.050))],sm=1.2),
 rows(2.18,3.50,[1.16,1.56,4.68,4.92],TRK,mask=ds_,sm=4),
 rows(2.18,3.50,[1.80,2.10,3.62,3.88],[[(1,.36),(2.1,.385),(2.8,.42),(3.6,.44),(5,.45)],[(1,.26),(2.1,.296),(2.8,.336),(3.5,.352),(5,.36)],[(1,.25),(2.05,.269),(2.8,.291),(3.6,.312),(5,.33)],hz(.200),hz(.140)],own=[(3,(2,-.018)),(4,(2,-.055))],mask=ds_,sm=4),
 rows(.54,.86,[.38,.46,.98,1.20],[[(.5,.612),(1.2,.660)],[(.53,.580),(.965,.612),(1.3,.632)],[(.53,.502),(.62,.510),(1.0,.560),(1.3,.585)],[(.53,.482),(.9,.503),(1.3,.535)],hz(.46),hz(.236)],own=[(4,(3,0)),(5,(3,-.006))],mask=_mf)]
_c0,_c1=FX((.395,.245),(.560,.185));_c0=_c0[0];_c1=_c1[0]
def _cr(yi,yo,d):return [[0.,yi,d],[round(_c0*.5,4),yi,d],[round(_c0-.03,4),yi,d],[round(_c0,4),round(yi-.003,4),d]]+[[round(_c0+(_c1-_c0)*t,4),round(yi+(yo-yi)*t,4),d] for t in(.25,.5,.75)]+[[round(_c1,4),round(yo+.003,4),d],[round(_c1+.03,4),yo,d],[1.2,yo,d]]
FZ[1]['e']=1
FZ.insert(2,dict(w=[5.12,5.42,9,10],e=1,k=[[[4.9,1.03,0],[LN,1.03,0]],[[4.9,.978,-.082],[LN,.978,-.082]],[[4.9,.918,-.106],[LN,.918,-.106]],[[4.9,.862,-.070],[LN,.862,-.070]],[[4.9,.806,0],[LN,.806,0]]]))      # a crisp ducktail along the trunk's edge
CH=dict(w=[-2,-1,.92,1.18],r=1,k=[_cr(.238,.238,0),_cr(.226,.192,-.003),_cr(.208,.174,-.024),_cr(.170,.160,-.026),_cr(.140,.136,-.042)])
_rg=FX((.383,.700),(.525,.568),(.410,.250))+[(0.,.240)];RP=[(0,1.05),(_rg[0][0],1.05)]+[tuple(map(float,q)) for q in _rg]
def _band():
    q=Path(RP).contains_points(np.c_[aa.ravel(),yy.ravel()]).reshape(aa.shape)&ok&(yy<.695)&~ins(OP,.006,xx,yy);a=aa[q];y=yy[q]-.7;v=d0[q];B=np.c_[np.ones(len(a)),y,y*y,a*a,a*a*y,a**4];w_=np.ones(len(a))
    for _ in range(20):x=np.linalg.solve((B.T*w_)@B+1e-6*np.eye(6),(B.T*w_)@v);w_=1/(1+((B@x-v)/.01)**2)
    print('band',len(a),'med mm',np.median(np.abs(B@x-v))*1000,x);return [round(float(t),6) for t in x]
for r_,fl_ in zip(FZ[0]['k'][6:],(.186,.180,.175,.169,.158,.149,.134)):      # the frame over the diffuser turns down at the corners, as a chevron
    d5=np.interp(5.45,[q[0] for q in FZ[0]['k'][5]],[q[2] for q in FZ[0]['k'][5]]);o_=r_[-1][2]-FZ[0]['k'][5][-1][2];y0_=np.interp(5.6,[q[0] for q in r_],[q[1] for q in r_]);n_=[q for q in r_ if q[0]>5.57]
    r_[:]=[[round(float(a_),4),round(float(max(fl_,y0_-.62*((5.46-a_)+((5.46-a_)**2+.0009)**.5-((5.46-5.56)+((5.46-5.56)**2+.0009)**.5)))),4),round(float(d5+o_),4)] for a_ in np.arange(4.72,5.561,.04)]+n_
RG_=dict(p=[[round(a,4),round(y,4)] for a,y in RP],c=_band(),w=.012,t=.697)
if __name__=='__main__':
    for i,c in enumerate(CR+HC):print(i,c['w'],c['p'][::max(1,len(c['p'])//6)])
    for z in FZ[1:]:
        for r in z['k']:print(r[::max(1,len(r)//5)])
