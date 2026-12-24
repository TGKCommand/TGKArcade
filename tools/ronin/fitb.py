from mold import *
import json
from matplotlib.path import Path
from scipy.sparse import diags,identity,kron,vstack,coo_matrix
from scipy.sparse.linalg import spsolve
from scipy.interpolate import RegularGridInterpolator as RG, RectBivariateSpline as RB
from scipy.ndimage import gaussian_filter1d as gf, gaussian_filter as g2
O='/tmp/work/r4/'
Z0=np.load(O+'mraw.npz');A0,Y0=Z0['A'],Z0['Y'];d0=np.nanmean([Z0['L'],Z0['R']],0);bad=np.abs(Z0['L']-Z0['R'])>.025
aa,yy=np.meshgrid(A0,Y0,indexing='ij');xx=at(aa.ravel())[:,0].reshape(aa.shape);zz=at(aa.ravel())[:,1].reshape(aa.shape)
def grow(p,o):p=np.array(p,float);c=p.mean(0);v=p-c;return c+v*(1+o/np.maximum(.02,np.linalg.norm(v,axis=1))[:,None])
def ins(p,o,u,v):return Path(grow(p,o)).contains_points(np.c_[u.ravel(),v.ravel()]).reshape(u.shape)
# outlines read off the front and rear pictures (x, y)
GR=[(0,.704),(.374,.704),(.340,.566),(0,.566)]
LP=[(.480,.702),(.60,.708),(.72,.708),(.815,.702),(.836,.688),(.850,.588),(.836,.574),(.64,.568),(.448,.568)]
IN=[(.372,.200),(.412,.366),(.58,.368),(.782,.366),(.772,.292),(.742,.222),(.55,.200)]
TL=[(.626,.858),(.70,.864),(.775,.862),(.792,.850),(.828,.692),(.815,.678),(.69,.674),(.580,.678)]
OU=[(.418,.176),(.428,.318),(.450,.342),(.640,.342),(.668,.318),(.702,.176)]
PL=[(.385,.800),(.328,.662)];DF=[(.335,.292),(.365,.172)]
OP=[(.366,.700),(.350,.570),(-.350,.570),(-.366,.700)]
ok=~np.isnan(d0)&(d0>-.30)&(d0<.12)&~bad
def ell(ca,cy_,ra,ry):return ((aa-ca)/ra)**2+((yy-cy_)/ry)**2<1
m=ok.copy()
for ca,ra,ry in((1.62,.66,.52),(4.29,.66,.52)):m&=~ell(ca,.33,ra,ry);m&=~((np.abs(aa-ca)<ra)&(yy<.36))
m&=~((aa<1.30)&(yy<.60))
m&=~((aa<.46)&(yy<.715));m&=~((aa>2.0)&(aa<4.0)&(yy<.265))
m&=~((np.abs(aa-3.05)<.20)&(np.abs(yy-.785)<.055));m&=~((np.abs(aa-3.94)<.20)&(np.abs(yy-.805)<.055))
m&=~((aa>2.10)&(aa<2.62)&(yy>.885))
m&=~((aa>4.70)&(yy<.61));m&=~((aa>4.70)&(yy>.955));m&=~((aa>5.45)&(yy<.815))
st=(.035,.0125);A=np.arange(0,LN+st[0],st[0]);Y=np.arange(.1550,1.06,st[1]);na,ny=len(A),len(Y)
WC=[0.,0.,0.];WY=(.18,.29,.46)            # the crease low in the doors climbs toward the rear wheel
sm5=lambda t:(lambda q:q*q*(3-2*q))(np.clip(t,0,1))
def bump(y):return sm5(np.where(y<WY[1],(y-WY[0])/(WY[1]-WY[0]),(WY[2]-y)/(WY[2]-WY[1])))
def warp(a,y):return y-np.polyval(WC,np.clip(a,1.8,4.2)-2.8)*bump(y)*sm5((a-1.6)/.5)*sm5((4.8-a)/.5)
def design(a,y):
    i=np.clip(((a-A[0])/st[0]).astype(int),0,na-2);j=np.clip(((y-Y[0])/st[1]).astype(int),0,ny-2);u=(a-A[i])/st[0];v=(y-Y[j])/st[1];n=len(a);r=np.arange(n);c=np.r_[i*ny+j,(i+1)*ny+j,i*ny+j+1,(i+1)*ny+j+1];w=np.r_[(1-u)*(1-v),u*(1-v),(1-u)*v,u*v];return coo_matrix((w,(np.r_[r,r,r,r],c)),shape=(n,na*ny)).tocsr()
D2=lambda n:diags([1,-2,1],[0,1,2],shape=(n-2,n));D1=lambda n:diags([-1,1],[0,1],shape=(n-1,n))
def box(u,a,b,s):return np.clip((u-a)/s,0,1)*np.clip((b-u)/s,0,1)
# what the race parts hide is drawn in: the sill under the door crease, the arches between door and bumpers, the valances
PA=[];PY=[];PD=[];PW_=[]
def pseudo(a,y,d,w):
    a,y=np.broadcast_arrays(a,y);PA.append(a.ravel());PY.append(y.ravel());PD.append(np.broadcast_to(d,a.shape).ravel());PW_.append(np.full(a.size,w))
ga=np.arange(1.95,4.0,.03)
for y,d in((.24,-.045),(.20,-.03),(.15,-.045)):pseudo(ga,y,d,3)
gb=np.r_[np.arange(1.15,2.0,.04),np.arange(3.9,4.7,.04)]
for y,d in((.50,-.008),(.60,-.008),(.70,-.018),(.16,-.045)):pseudo(gb,y,d,1.5)
gc=np.arange(0,1.10,.03);k_=[0,.3,.5,.6,.7,.85,1.0,1.1]
if 1:pseudo(gc[gc<.46],.60,np.interp(gc[gc<.46],k_,[-.115,-.125,-.145,-.145,-.127,-.085,-.045,-.036]),3)
pseudo(gc,.545,np.interp(gc,k_,[-.092,-.098,-.126,-.118,-.101,-.057,-.024,-.024]),3)
bf_=np.interp(gc,k_,[-.022,-.029,-.030,-.029,-.021,.002,.005,.004])
for y,d in((.46,0),(.38,0),(.30,-.004),(.22,-.010),(.16,-.02)):pseudo(gc,y,bf_+d,3)
gd=np.arange(4.75,LN,.03);bt_=np.interp(gd,[4.6,4.8,5.0,5.2,5.4,5.6,5.8,5.93],[-.018,-.020,-.022,-.008,-.009,.001,.011,.012])
for y,d in((.47,0),(.40,-.007),(.30,-.026),(.22,-.034),(.15,-.05)):pseudo(gd,y,bt_+d,3)
gd=gd[gd>5.3]
for y,q in((.80,[-.150,-.152,-.146,-.144]),(.70,[-.130,-.130,-.122,-.120]),(.60,[-.112,-.107,-.098,-.097])):pseudo(gd,y,np.interp(gd,[5.4,5.6,5.8,5.93],q),3)
PA,PY,PD,PW_=[np.concatenate(v) for v in(PA,PY,PD,PW_)]
def fit(sel,tol=.006,it=9):
    a=np.r_[aa[sel],PA];y=np.r_[warp(aa,yy)[sel],PY];v=np.r_[d0[sel],PD]-tent(CR,a,np.r_[yy[sel],PY]);pw=np.r_[np.ones(sel.sum()),PW_];B=design(a,y);AA,YY=np.meshgrid(A,Y,indexing='ij')
    la=4+3000*box(AA,1.2,4.6,.25)+40*box(AA,4.65,6.6,.2)
    door=box(AA,1.95,3.8,.15);ta=box(AA,4.8,7,.2);fr=1-box(AA,1.2,9,.15)
    cr=np.maximum.reduce([door*box(YY,.30,.56,.03),box(AA,1.4,5.0,.3)*box(YY,1.08,1.24,.02)*.7,ta*box(YY,.48,.80,.015),ta*box(YY,.94,1.31,.02),fr*box(YY,.36,.54,.015),fr*box(YY,.58,.74,.015),fr*box(YY,.88,1.06,.015)*.7])
    cr=np.minimum(cr,1);ly=25*(1-cr)+.10*cr
    Ra=diags(np.sqrt(la[1:-1].ravel()))@kron(D2(na),identity(ny));Ry=diags(np.sqrt(ly[:,1:-1].ravel()))@kron(identity(na),D2(ny));Rx=diags(np.sqrt(2*np.sqrt(la*ly))[:-1,:-1].ravel())@kron(D1(na),D1(ny))
    R0=Ra.T@Ra+Rx.T@Rx;c0=-tent(CR,AA,YY,True)[:,1:-1].ravel()*st[1]**2;zn=np.clip(1-box(AA,1.35,5.05,.25)+(1-door)*0,0,1)[:,1:-1].ravel();l0=ly[:,1:-1].ravel();DY=kron(identity(na),D2(ny)).tocsr();lw=l0.copy();R=0*R0;fl=lambda q:l0*(1-zn)+zn*4*3e-4/np.sqrt(q**2+9e-8)
    lw=fl(np.full(len(l0),1e-3))
    for q in((0,1),(na-2,na-1)):S=diags([1,-1],q,shape=(1,na)) if q==(0,1) else coo_matrix(([1,-1],([0,0],q)),shape=(1,na));R0=R0+50*kron(S.T@S,identity(ny))
    w=pw.copy()
    for _ in range(it):s=spsolve((B.T@diags(w)@B+R0+DY.T@diags(lw)@DY).tocsc(),B.T@(w*v)+DY.T@(lw*c0));r=B@s-v;w=pw/(1+(r/tol)**2);lw=fl(DY@s-c0)
    k=len(v)-len(PD);print('skin fit mm: median %.1f 90%% %.1f 98%% %.1f'%tuple(np.percentile(np.abs(r[:k])*1000,[50,90,98])));return s.reshape(na,ny)
def mono(G):
    G=G.copy();p=at(A);n=nrm(A);n[0]=[0,1];n[A>LN-1e-6]=[0,-1]
    for j,y in enumerate(Y):
        for lo,hi,w in((5.4,9,np.clip((y-1.05)/.03,0,1)),):
            if w<=0:continue
            I=[i for i in range(na) if lo<=A[i]<=min(hi,LN)];z=p[I,1]+n[I,1]*G[I,j];z2=z.copy()
            for k in range(1,len(I)):z2[k]=min(z2[k],z2[k-1]-(.0012 if lo else .0006*k))
            for k,i in enumerate(I):
                if abs(n[i,1])>.12:G[i,j]+=w*(z2[k]-z[k])/n[i,1]
        if A[-1]>LN:G[-1,j]=G[-2,j]
    return G
def doors(G):       # one clean panel: each row bends once along the whole door
    G=G.copy();I=(A>2.24)&(A<3.62);x=(A[I]-2.85);w=sm5((A[I]-2.10)/.25)*sm5((3.60-A[I])/.25);C=gf(np.stack([np.polyfit(x,G[I,j],2,w=.15+w) for j in range(ny)]),.9,axis=0,mode='nearest');e_=[]
    for j in range(ny):q=np.polyval(C[j],x);e_.append(np.abs(q-G[I,j])[w>.9].max());b=sm5((A[I]-2.02)/.35)*sm5((3.66-A[I])/.35);G[I,j]+=b*(q-G[I,j])
    print('doors: largest move mm',round(max(e_[8:60])*1000,1));return G
def tail(G):        # the trunk's back panel: each row bends one way only, from lamp to lamp
    return G
from car0 import YT
def relief(G):     # the back of the car, heights read off the model: ledge over the corner vents, crease across the bumper, the diffuser's frame, the lip
    return G
# the nose's top edge (x, y, z) as it runs from the grille over the lamp to the fender top, read off the model
YE=[(0,.762),(.3,.764),(.38,.765),(.44,.764),(.52,.757),(.6,.752),(.7,.750),(.85,.755),(1.0,.765),(1.1,.777),(1.2,.790),(1.35,.812),(1.5,.834),(1.65,.852),(1.8,.866),(2.0,.879),(2.3,.893)]
def _ne():
    o=[]
    for a,y in YE:
        I=np.abs(A0-a)<.04;q=np.array([np.interp(y,Y0[~np.isnan(r)],r[~np.isnan(r)]) for r in d0[I]]);d=float(np.median(q));p=at(np.array([a]))[0]+nrm(np.array([max(a,1e-6)]))[0]*d;o.append((max(0,p[0]) if a else 0.,y,p[1]))
    o=np.array(o);z=gf(np.r_[o[1:4,2][::-1],o[:,2]],.7,mode='nearest')[3:];o[:,2]=z;x=o[:,0];o[:,0]=np.maximum.accumulate(x);o[:,0]+=np.arange(len(o))*1e-5;print('NE',np.round(o,3).tolist());return o
NE=_ne()
def ray(a):        # where the plan's normal at a meets that edge: (distance, height)
    p=at(np.array([a]))[0];n_=nrm(np.array([a+1e-9]))[0];t=np.linspace(0,1,1600);k=np.r_[0,np.cumsum(np.hypot(*np.diff(NE[:,[0,2]],axis=0).T))];c=PC(k,NE)(t*k[-1]);q=(c[:,0]-p[0])*n_[1]-(c[:,2]-p[1])*n_[0];i=np.argmin(np.abs(q));return (c[i,0]-p[0])*n_[0]+(c[i,2]-p[1])*n_[1],c[i,1]
def front(G):
    G=G.copy();I=np.where(A<2.02)[0];D=np.array([ray(A[i]) for i in I]);D[:,0]=gf(np.r_[D[1:8,0][::-1],D[:,0]],1.2,mode='nearest')[7:]
    for _ in range(8):
        f=RB(A,Y,G,s=0)
        for i,(d,y) in zip(I,D):
            w=sm5((2.00-A[i])/.35);G[i]+=w*(d-tent(CR,np.array([A[i]]),np.array([y]))[0]-f.ev(A[i],y))*np.where(Y<y,np.exp(-((Y-y)/.045)**2),1)*.8
    print('nose edge:',[(round(float(A[i]),2),round(float(d),3),round(float(y),3)) for i,(d,y) in list(zip(I,D))[::3]]);return G
_a=np.array(YT)
if __name__=='__main__':
    from cre2 import CR,HC,FZ,CH,RG_,tent,TRK,CT
    G=doors(fit(m));np.save(O+'G0.npy',G);G=relief(mono(tail(front(G))));
    def tops(X,ZZ):
        x,z=np.meshgrid(X,ZZ,indexing='ij');H=[]
        for s in(1,-1):o=np.c_[s*(x.ravel()+1e-4),np.full(x.size,3.),z.ravel()];H.append(3-cast(o,np.tile([0,-1.,0],(x.size,1))))
        return x,z,np.nanmean(H,0).reshape(x.shape)
    def sheet(X,ZZ,ok,la,lz,q,tol=.006,hc=1):
        x,z,H=tops(X,ZZ);k=ok(x,z,H)&~np.isnan(H);H=H-(tent(HC,x,z) if hc else 0);n1,n2=x.shape;w=k.astype(float).ravel();h=np.nan_to_num(H).ravel();R=la*kron(D2(n1).T@D2(n1),identity(n2))+lz*kron(identity(n1),D2(n2).T@D2(n2))+2*np.sqrt(la*lz)*kron(D1(n1).T@D1(n1),D1(n2).T@D1(n2));S0=diags([1,-1],[0,1],shape=(1,n1));R=R+20*kron(S0.T@S0,identity(n2));b=w.copy();u=np.clip(q[:,0]/.03,0,n1-1.001);v=np.clip((q[:,2]-ZZ[0])/.03,0,n2-1.001);i=u.astype(int);j=v.astype(int);p=u-i;t=v-j;m_=np.arange(160);C=coo_matrix((np.r_[(1-p)*(1-t),p*(1-t),(1-p)*t,p*t],(np.r_[m_,m_,m_,m_],np.r_[i*n2+j,(i+1)*n2+j,i*n2+j+1,(i+1)*n2+j+1])),shape=(160,n1*n2)).tocsr();yq=q[:,1]-(tent(HC,q[:,0],q[:,2]) if hc else 0)
        for _ in range(4):s=spsolve((diags(w)+R+15*C.T@C).tocsc(),w*h+15*(C.T@yq));r=(s-h);w=b/(1+(r/tol)**2)
        print('sheet fit mm: median %.1f 90%% %.1f'%tuple(np.percentile(np.abs(r[b>0])*1000,[50,90])));return s.reshape(n1,n2)
    XH=np.arange(0,1.05,.03);ZH=np.arange(.97,2.29,.03)
    kn=np.r_[0,np.cumsum(np.hypot(*np.diff(NE[:,[0,2]],axis=0).T))];H=sheet(XH,ZH,lambda x,z,h:(h>.70)&(z>1.16)&(x<.84)&~((x<.44)&(z<1.46))&(z<np.interp(x,NE[:9,0],NE[:9,2])-.03),12,12,PC(kn,NE)(np.linspace(0,kn[-1],160)))
    fK=RB(A,Y,G,s=0);aK=np.linspace(LN,4.45,160);yK=np.interp(aK,*np.array(YT).T);dK=np.interp(aK,[4.4,4.6,4.8,5.0,5.2,5.4,5.6,5.8,5.93],[-.135,-.150,-.176,-.190,-.200,-.205,-.196,-.184,-.182]);pK=at(aK)+nrm(aK)*dK[:,None];print('tail edge',np.round(pK[::20],3).tolist())
    ZK=np.arange(-2.25,-1.30,.03);K=sheet(XH,ZK,lambda x,z,h:(h>.93)&(h<.995)&(((z<-1.72)&(z>-1.79))|((x>.70)&(z>-2.0)&(z<-1.70)))&(x<.78),20,3,np.c_[np.abs(pK[:,0]),yK,pK[:,1]],hc=0)
    np.savez(O+'fit.npz',G=G,A=A,Y=Y,H=H,K=K)
    f=RG((A,Y),G,bounds_error=False,fill_value=None);X3=lambda a,y:(lambda p,n,q:np.stack([p[:,0]+n[:,0]*q,p[:,1]+n[:,1]*q],-1))(at(a),nrm(a),f(np.c_[a,np.clip(warp(a,y),Y[0],Y[-1])])+tent(CR,a,y))
    def cv(pts,a0,a1,rear=False):
        o=[]
        for x,y in pts:
            if x<=0:o.append([0,round(y,4)]);continue
            t=np.linspace(a0,a1,1400);p=X3(t,np.full(1400,y));i=np.argmin(np.abs(p[:,0]-x));a=t[i];o.append([round(float(LN-a if rear else a),4),round(float(y),4)])
        return o
    z=FZ[2]['k'];ex=np.r_[np.arange(1.02,2.20,.07),np.arange(3.7,4.85,.07)]
    for j,t in enumerate(TRK):
        t=np.array(t);y=np.interp(ex,t[:,0],t[:,1]);d=f(np.c_[ex,np.clip(y,Y[0],Y[-1])]) if j<2 else np.where(ex<2.5,z[j][0][2],z[j][-1][2]);q=np.array(sorted([list(v) for v in zip(ex,y,d)]+z[j]));q[:,2]=gf(q[:,2],1.2,mode='nearest');z[j]=[[round(float(u),4) for u in v] for v in q]
        print('row',j,z[j][::4])
    F=lambda p:cv(p,0,1.4);Rr=lambda p:cv(p,4.72,LN,True);sym=lambda P:P+[[-x,y] for x,y in reversed(P) if x>1e-6]
    ol=dict(grille=sym(F(GR)[1:-1]),lamp=F(LP),intake=F(IN),
      drl=[[F([(.462,.584),(.64,.584),(.832,.590),(.822,.680)]),.013]],
      mods0=F([(.545,.645),(.690,.647)]),vane=[],slot=[[-.352,.366],[.352,.366],[.312,.200],[-.312,.200]],
      tl=Rr(TL),out=Rr(OU),plate=Rr(PL),diff=Rr(DF),refl=[Rr([(.60,.515),(.68,.515),(.76,.514)])],barB=Rr([(0,.93),(.2,.93),(.330,.93)]),
      hatch=Rr([(0,.604),(.40,.604),(.515,.606),(.545,.640),(.565,.70),(.592,.80),(.610,.86),(.636,.955)]),pipes=Rr([(.556,.252)]))
    L_=ol['lamp'];ol['lamp']=L_;I_=ol['intake'];ol['intake']=I_
    ih=np.argmin(np.abs(np.abs(pK[:,0])-.636));ol['hatch'][-1]=[round(float(LN-aK[ih]),4),round(float(yK[ih])-.002,4)];ol['deckL']=[[.636,round(float(pK[ih,1])+.002,3)],[.640,-1.97],[.644,-1.89],[.648,-1.82]]
    print('IN',ol['intake'],ol['lamp'],ol['tl'],ol['hatch'],ol['deckL'],ol['out'],ol['pipes'])
    T=[];ya=np.arange(.68,1.0,.005)
    for a in np.arange(.5,6.3,.15):
        d=f(np.c_[np.full(len(ya),a),ya]);sl=np.gradient(d,.005);k=np.where((sl<-.95)&(ya>.92))[0];T.append((round(a,2),round(float(at(a)[1]),2),round(float(ya[k[0]]),3) if len(k) else None))
    print(T)
    I=lambda v:[int(round(q*1e4)) for q in v.ravel()]
    json.dump(dict(cr=CR,ct=CT,fz=FZ,ch=CH,rg=RG_,hc=HC,WC=WC,WY=WY,o=ol,LN=float(LN),G=I(np.clip(G,-.4,.2)),na=na,ny=ny,H=I(H),nh=H.shape,K=I(K),nk=K.shape,zk=float(ZK[0]),zh=float(ZH[0])),open(O+'fit.json','w'))
    print(ol['out'],ol['pipes'],ol['diff'],ol['lamp']);print('hood c',np.round(H[0][::4],3),'x.6',np.round(H[20][::4],3),'x.84',np.round(H[28][::4],3))
    z=G;im=((np.clip(z,-.12,.08)+.12)/.2*255).astype('u1').T[::-1];im=cv2.applyColorMap(cv2.resize(im,None,fx=11,fy=9,interpolation=1),cv2.COLORMAP_TURBO)
    for a_,t_ in YT:cv2.circle(im,(int(a_/st[0]*11),im.shape[0]-int((t_-Y[0])/st[1]*9)),4,(255,255,255),-1)
    m2=cv2.resize((m*255).astype('u1').T[::-1],(im.shape[1],im.shape[0]),interpolation=0);cv2.imwrite(O+'g.jpg',np.vstack([im,cv2.cvtColor(m2,cv2.COLOR_GRAY2BGR)]))
