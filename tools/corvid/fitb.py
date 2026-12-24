from mold import *
import json
from matplotlib.path import Path
from scipy.sparse import diags,identity,kron,vstack,coo_matrix
from scipy.sparse.linalg import spsolve
from scipy.interpolate import RegularGridInterpolator as RG, RectBivariateSpline as RB
from scipy.ndimage import gaussian_filter1d as gf, gaussian_filter as g2
O='/tmp/work/rs5/'
Z0=np.load(O+'mraw.npz');A0,Y0=Z0['A'],Z0['Y'];d0=np.nanmean([Z0['L'],Z0['R']],0);bad=np.abs(Z0['L']-Z0['R'])>.025
aa,yy=np.meshgrid(A0,Y0,indexing='ij');xx=at(aa.ravel())[:,0].reshape(aa.shape);zz=at(aa.ravel())[:,1].reshape(aa.shape)
def grow(p,o):p=np.array(p,float);c=p.mean(0);v=p-c;return c+v*(1+o/np.maximum(.02,np.linalg.norm(v,axis=1))[:,None])
def ins(p,o,u,v):return Path(grow(p,o)).contains_points(np.c_[u.ravel(),v.ravel()]).reshape(u.shape)
# outlines read off the front and rear pictures (x, y)
GR=[(0,.667),(.352,.667),(.498,.566),(.389,.278),(0,.278)]
LP=[(.405,.692),(.50,.709),(.62,.737),(.74,.766),(.862,.790),(.862,.70),(.835,.645),(.72,.628),(.605,.617),(.500,.655)]
IN=[(.488,.274),(.578,.455),(.600,.470),(.845,.482),(.872,.42),(.885,.262),(.855,.212),(.585,.226)]
TL=[(.336,.817),(.413,.851),(.60,.871),(.804,.874),(.820,.845),(.816,.79),(.770,.735),(.607,.731),(.468,.729),(.400,.768)]
OU=[(.578,.392),(.806,.388),(.866,.226),(.822,.192),(.664,.196)]
PL=[(.292,.752),(.285,.628)];DF=[(.440,.335),(.515,.168)]
OP=[(.352,.667),(.498,.566),(.389,.278),(-.389,.278),(-.498,.566),(-.352,.667)]
ok=~np.isnan(d0)&(d0>-.30)&(d0<.12)&~bad
def ell(ca,cy_,ra,ry):return ((aa-ca)/ra)**2+((yy-cy_)/ry)**2<1
m=ok.copy()
for ca,ra,ry in((1.52,.62,.50),(4.27,.66,.50)):m&=~ell(ca,.375,ra,ry);m&=~((np.abs(aa-ca)<ra)&(yy<.40))
m&=~((aa<.62)&(yy<.69)&ins(OP,.02,xx,yy));m&=~((aa<.56)&(yy<.26))
m&=~((aa<1.3)&ins(IN,.03,xx,yy));m&=~((aa<1.25)&(aa>.38)&ins(LP,.018,xx,yy));m&=~((aa>.84)&(aa<1.3)&(yy<.62));m&=~((aa<1.3)&(yy<.26))
m&=~((aa>1.9)&(aa<3.9)&(yy<.225+.012*(aa-2.1)))
m&=~((aa>1.85)&(aa<2.20)&(yy>.72)&(yy<.82))
m&=~((np.abs(aa-3.43)<.20)&(np.abs(yy-.80)<.055))
m&=~((aa>2.25)&(aa<2.82)&(yy>.885))
m&=~((aa>4.7)&(yy<.42));m&=~((aa>4.7)&(aa<4.98)&(yy<.53));m&=~((aa>5.1)&(yy>.945));m&=~((aa>4.8)&(yy>.965))
st=(.035,.0125);A=np.arange(0,LN+st[0],st[0]);Y=np.arange(.1450,1.05,st[1]);na,ny=len(A),len(Y)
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
ga=np.arange(2.0,3.8,.03)
for y,d in((.20,-.012),(.18,-.022),(.15,-.045)):pseudo(ga,y,d,3)
gb=np.r_[np.arange(1.1,2.0,.04),np.arange(3.75,4.85,.04)]
for y,d in((.50,.000),(.62,.004),(.74,-.002),(.16,-.035)):pseudo(gb,y,d,1.2)
gc=np.arange(0,.50,.03)
for y,d in((.56,.0),(.46,.004),(.36,.006),(.27,.010),(.23,.004),(.19,-.012),(.15,-.035)):pseudo(gc,y,d,3)
gc=np.arange(.52,1.1,.03)
for y,d in((.22,-.008),(.18,-.016),(.15,-.032)):pseudo(gc,y,d,3)
gd=np.arange(4.9,LN,.03)
for y,d in((.42,.040),(.34,.036),(.26,.012),(.19,-.010),(.15,-.03)):pseudo(gd,y,d,3)
PA,PY,PD,PW_=[np.concatenate(v) for v in(PA,PY,PD,PW_)]
def fit(sel,tol=.006,it=9):
    a=np.r_[aa[sel],PA];y=np.r_[warp(aa,yy)[sel],PY];v=np.r_[d0[sel],PD]-tent(CR,a,np.r_[yy[sel],PY]);pw=np.r_[np.ones(sel.sum()),PW_];B=design(a,y);AA,YY=np.meshgrid(A,Y,indexing='ij')
    la=4+3000*box(AA,1.25,4.75,.25)+40*box(AA,4.8,6.6,.2)
    door=box(AA,2.0,4.3,.15);ta=box(AA,5.1,7,.2);fr=1-box(AA,1.2,9,.15)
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
        for lo,hi,w in((4.9,9,np.clip((y-.89)/.03,0,1)),):
            if w<=0:continue
            I=[i for i in range(na) if lo<=A[i]<=min(hi,LN)];z=p[I,1]+n[I,1]*G[I,j];z2=z.copy()
            for k in range(1,len(I)):z2[k]=min(z2[k],z2[k-1]-(.0012 if lo else .0006*k))
            for k,i in enumerate(I):
                if abs(n[i,1])>.12:G[i,j]+=w*(z2[k]-z[k])/n[i,1]
        if A[-1]>LN:G[-1,j]=G[-2,j]
    return G
def doors(G):       # one clean panel: each row bends once along the whole door
    G=G.copy();I=(A>2.30)&(A<4.02);x=(A[I]-3.1);w=sm5((A[I]-2.28)/.25)*sm5((4.04-A[I])/.25);C=gf(np.stack([np.polyfit(x,G[I,j],2,w=.15+w) for j in range(ny)]),.9,axis=0,mode='nearest');e_=[]
    for j in range(ny):q=np.polyval(C[j],x);e_.append(np.abs(q-G[I,j])[w>.9].max());b=sm5((A[I]-2.22)/.35)*sm5((4.10-A[I])/.35);G[I,j]+=b*(q-G[I,j])
    print('doors: largest move mm',round(max(e_[8:60])*1000,1));return G
def tail(G):        # the trunk's back panel: each row bends one way only, from lamp to lamp
    return G
from car0 import YT
def relief(G):     # the back of the car, heights read off the model: ledge over the corner vents, crease across the bumper, the diffuser's frame, the lip
    return G
# the nose's top edge (x, y, z) as it runs from the grille over the lamp to the fender top, read off the model
NE=np.array([(0,.700,2.18),(.2,.700,2.172),(.385,.700,2.15),(.50,.715,2.08),(.62,.742,2.0),(.74,.770,1.89),(.85,.793,1.74),(.868,.812,1.66),(.872,.835,1.56),(.868,.856,1.46),(.868,.872,1.35),(.865,.887,1.20),(.853,.903,1.05),(.842,.915,.95)])
def ray(a):        # where the plan's normal at a meets that edge: (distance, height)
    p=at(np.array([a]))[0];n_=nrm(np.array([a+1e-9]))[0];t=np.linspace(0,1,1600);k=np.r_[0,np.cumsum(np.hypot(*np.diff(NE[:,[0,2]],axis=0).T))];c=PC(k,NE)(t*k[-1]);q=(c[:,0]-p[0])*n_[1]-(c[:,2]-p[1])*n_[0];i=np.argmin(np.abs(q));return (c[i,0]-p[0])*n_[0]+(c[i,2]-p[1])*n_[1],c[i,1]
def front(G):
    G=G.copy();I=np.where(A<1.84)[0];D=np.array([ray(A[i]) for i in I]);D[:,0]=gf(np.r_[D[1:8,0][::-1],D[:,0]],1.2,mode='nearest')[7:]
    for _ in range(8):
        f=RB(A,Y,G,s=0)
        for i,(d,y) in zip(I,D):
            w=sm5((1.82-A[i])/.35);G[i]+=w*(d-tent(CR,np.array([A[i]]),np.array([y]))[0]-f.ev(A[i],y))*np.where(Y<y,np.exp(-((Y-y)/.045)**2),1)*.8
    print('nose edge:',[(round(float(A[i]),2),round(float(d),3),round(float(y),3)) for i,(d,y) in list(zip(I,D))[::3]]);return G
_a=np.array(YT)
if __name__=='__main__':
    from cre2 import CR,HC,FZ,CH,RG_,tent,TRK
    G=doors(fit(m));np.save(O+'G0.npy',G);G=relief(mono(tail(front(G))));
    def tops(X,ZZ):
        x,z=np.meshgrid(X,ZZ,indexing='ij');H=[]
        for s in(1,-1):o=np.c_[s*(x.ravel()+1e-4),np.full(x.size,3.),z.ravel()];H.append(3-cast(o,np.tile([0,-1.,0],(x.size,1))))
        return x,z,np.nanmean(H,0).reshape(x.shape)
    def sheet(X,ZZ,ok,la,lz,q,tol=.006,hc=1):
        x,z,H=tops(X,ZZ);k=ok(x,z,H)&~np.isnan(H);H=H-(tent(HC,x,z) if hc else 0);n1,n2=x.shape;w=k.astype(float).ravel();h=np.nan_to_num(H).ravel();R=la*kron(D2(n1).T@D2(n1),identity(n2))+lz*kron(identity(n1),D2(n2).T@D2(n2))+2*np.sqrt(la*lz)*kron(D1(n1).T@D1(n1),D1(n2).T@D1(n2));S0=diags([1,-1],[0,1],shape=(1,n1));R=R+20*kron(S0.T@S0,identity(n2));b=w.copy();u=np.clip(q[:,0]/.03,0,n1-1.001);v=np.clip((q[:,2]-ZZ[0])/.03,0,n2-1.001);i=u.astype(int);j=v.astype(int);p=u-i;t=v-j;m_=np.arange(160);C=coo_matrix((np.r_[(1-p)*(1-t),p*(1-t),(1-p)*t,p*t],(np.r_[m_,m_,m_,m_],np.r_[i*n2+j,(i+1)*n2+j,i*n2+j+1,(i+1)*n2+j+1])),shape=(160,n1*n2)).tocsr();yq=q[:,1]-(tent(HC,q[:,0],q[:,2]) if hc else 0)
        for _ in range(4):s=spsolve((diags(w)+R+15*C.T@C).tocsc(),w*h+15*(C.T@yq));r=(s-h);w=b/(1+(r/tol)**2)
        print('sheet fit mm: median %.1f 90%% %.1f'%tuple(np.percentile(np.abs(r[b>0])*1000,[50,90])));return s.reshape(n1,n2)
    XH=np.arange(0,1.05,.03);ZH=np.arange(.95,2.30,.03)
    kn=np.r_[0,np.cumsum(np.hypot(*np.diff(NE[:,[0,2]],axis=0).T))];H=sheet(XH,ZH,lambda x,z,h:(h>.68)&(z>1.02)&(x<.88)&~((x>.20)&(x<.53)&(z>1.22)&(z<1.92))&~((z>1.92)&(x>.48))&~((z>1.80)&(x>.62))&~((z>1.62)&(x>.78))&(z<np.interp(x,NE[:7,0],NE[:7,2])-.012),12,12,PC(kn,NE)(np.linspace(0,kn[-1],160)))
    fK=RB(A,Y,G,s=0);aK=np.linspace(LN,4.45,160);yK=np.interp(aK,*np.array(YT).T);dK=np.array([float(fK.ev(q,y)) for q,y in zip(aK,yK)])+tent(CR,aK,yK);wK=sm5((aK-5.15)/.3);dK=dK*(1-wK)-.083*wK;pK=at(aK)+nrm(aK)*dK[:,None];print('tail edge',np.round(pK[::20],3).tolist())
    ZK=np.arange(-2.36,-1.24,.03);K=sheet(XH,ZK,lambda x,z,h:(h>.93)&(((z<-1.79)&(z>-1.91)&(x<.52))|((x>.62)&(x<.74)&(z>-1.95)&(z<-1.70))),20,3,np.c_[np.abs(pK[:,0]),yK,pK[:,1]],hc=0)
    np.savez(O+'fit.npz',G=G,A=A,Y=Y,H=H,K=K)
    f=RG((A,Y),G,bounds_error=False,fill_value=None);X3=lambda a,y:(lambda p,n,q:np.stack([p[:,0]+n[:,0]*q,p[:,1]+n[:,1]*q],-1))(at(a),nrm(a),f(np.c_[a,np.clip(warp(a,y),Y[0],Y[-1])])+tent(CR,a,y))
    def cv(pts,a0,a1,rear=False):
        o=[]
        for x,y in pts:
            if x<=0:o.append([0,round(y,4)]);continue
            t=np.linspace(a0,a1,1400);p=X3(t,np.full(1400,y));i=np.argmin(np.abs(p[:,0]-x));a=t[i];o.append([round(float(LN-a if rear else a),4),round(float(y),4)])
        return o
    z=FZ[1]['k'];ex=np.r_[np.arange(1.15,2.1,.07),np.arange(3.7,5.05,.07)]
    for j,t in enumerate(TRK):
        t=np.array(t);y=np.interp(ex,t[:,0],t[:,1]);d=f(np.c_[ex,np.clip(y,Y[0],Y[-1])])+tent(CR,ex,y);q=np.array(sorted([list(v) for v in zip(ex,y,d)]+z[j]));q[:,2]=gf(q[:,2],1.2,mode='nearest');z[j]=[[round(float(u),4) for u in v] for v in q]
        print('row',j,z[j][::4])
    F=lambda p:cv(p,0,1.4);Rr=lambda p:cv(p,4.65,LN,True);sym=lambda P:P+[[-x,y] for x,y in reversed(P) if x>1e-6]
    ol=dict(grille=sym(F(GR)[1:-1]),lamp=F(LP),intake=F(IN),
      drl=[[F([(.450,.684),(.60,.716),(.825,.768)]),.020],[F([(.826,.766),(.818,.70),(.800,.668)]),.018]],
      mods0=F([(.655,.690),(.735,.698)]),vane=[[[[.795,.478],[.835,.222]],.030,.010]],slot=[[-.37,.212],[.37,.212],[.40,.176],[-.40,.176]],
      tl=Rr(TL),out=Rr(OU),plate=Rr(PL),diff=Rr(DF),refl=[Rr([(.50,.478),(.62,.478),(.74,.476)])],barB=Rr([(0,.819),(.2,.819),(.350,.819)]),
      hatch=Rr([(0,.572),(.44,.574),(.50,.605),(.585,.70),(.603,.735),(.602,.80),(.600,.868),(.600,.945)]),pipes=Rr([(.722,.292)]))
    L_=ol['lamp'];ol['lamp']=L_[:4]+[[1.14,.790],[1.09,.71],[.995,.647]]+L_[7:];I_=ol['intake'];ol['intake']=I_[:3]+[[.90,.482],[.935,.42],[.965,.262],[.925,.212]]+I_[7:]
    ih=np.argmin(np.abs(np.abs(pK[:,0])-.600));ol['hatch'][-1]=[round(float(LN-aK[ih]),4),round(float(yK[ih])-.002,4)];ol['deckL']=[[.600,round(float(pK[ih,1])+.002,3)],[.604,-2.02],[.608,-1.92],[.612,-1.82]]
    print('IN',ol['intake'],ol['lamp'],ol['tl'],ol['hatch'],ol['deckL'],ol['out'],ol['pipes'])
    T=[];ya=np.arange(.68,1.0,.005)
    for a in np.arange(.5,6.3,.15):
        d=f(np.c_[np.full(len(ya),a),ya]);sl=np.gradient(d,.005);k=np.where((sl<-.95)&(ya>.92))[0];T.append((round(a,2),round(float(at(a)[1]),2),round(float(ya[k[0]]),3) if len(k) else None))
    print(T)
    I=lambda v:[int(round(q*1e4)) for q in v.ravel()]
    json.dump(dict(cr=CR,fz=FZ,ch=CH,rg=RG_,hc=HC,WC=WC,WY=WY,o=ol,LN=float(LN),G=I(np.clip(G,-.4,.2)),na=na,ny=ny,H=I(H),nh=H.shape,K=I(K),nk=K.shape,zk=float(ZK[0]),zh=float(ZH[0])),open(O+'fit.json','w'))
    print(ol['out'],ol['pipes'],ol['diff'],ol['lamp']);print('deck c',np.round(K[0][::3],3),'x.6',np.round(K[20][::3],3));print('hood c',np.round(H[0][::4],3),'x.6',np.round(H[20][::4],3),'x.84',np.round(H[28][::4],3))
    z=G;im=((np.clip(z,-.12,.08)+.12)/.2*255).astype('u1').T[::-1];im=cv2.applyColorMap(cv2.resize(im,None,fx=11,fy=9,interpolation=1),cv2.COLORMAP_TURBO)
    for a_,t_ in YT:cv2.circle(im,(int(a_/st[0]*11),im.shape[0]-int((t_-Y[0])/st[1]*9)),4,(255,255,255),-1)
    m2=cv2.resize((m*255).astype('u1').T[::-1],(im.shape[1],im.shape[0]),interpolation=0);cv2.imwrite(O+'g.jpg',np.vstack([im,cv2.cvtColor(m2,cv2.COLOR_GRAY2BGR)]))
