from mold import *
import json
from matplotlib.path import Path
from scipy.sparse import diags,identity,kron,vstack,coo_matrix
from scipy.sparse.linalg import spsolve
from scipy.interpolate import RegularGridInterpolator as RG, RectBivariateSpline as RB
from scipy.ndimage import gaussian_filter1d as gf, gaussian_filter as g2
O='/tmp/work/ttrs/'
Z0=np.load(O+'mraw.npz');A0,Y0=Z0['A'],Z0['Y'];d0=np.nanmean([Z0['L'],Z0['R']],0);bad=np.abs(Z0['L']-Z0['R'])>.025
aa,yy=np.meshgrid(A0,Y0,indexing='ij');xx=at(aa.ravel())[:,0].reshape(aa.shape);zz=at(aa.ravel())[:,1].reshape(aa.shape)
def grow(p,o):p=np.array(p,float);c=p.mean(0);v=p-c;return c+v*(1+o/np.maximum(.02,np.linalg.norm(v,axis=1))[:,None])
def ins(p,o,u,v):return Path(grow(p,o)).contains_points(np.c_[u.ravel(),v.ravel()]).reshape(u.shape)
# outlines read off the front and rear pictures (x, y)
GR=[(0,.668),(.402,.668),(.495,.565),(.402,.272),(0,.272)]
LP=[(.452,.655),(.52,.683),(.66,.714),(.80,.748),(.878,.762),(.866,.700),(.845,.625),(.70,.606),(.545,.600)]
IN=[(.548,.436),(.70,.476),(.862,.512),(.888,.42),(.888,.270),(.72,.238),(.585,.240),(.562,.32)]
TL=[(.458,.716),(.520,.790),(.572,.853),(.600,.862),(.72,.853),(.855,.829),(.863,.770),(.848,.690),(.826,.669),(.575,.665),(.540,.671)]
OU=[(.650,.545),(.868,.557),(.897,.532),(.908,.238),(.705,.232),(.650,.264),(.606,.372),(.626,.470)]
BD=[(.640,.470),(.640,.432)];PL=[(.448,.700),(.350,.512)];DF=[(.535,.350),(.640,.178)]
ok=~np.isnan(d0)&(d0>-.30)&(d0<.12)&~bad
def ell(ca,cy_,ra,ry):return ((aa-ca)/ra)**2+((yy-cy_)/ry)**2<1
m=ok.copy()
m&=~ell(1.545,.36,.56,.50);m&=~((np.abs(aa-1.545)<.56)&(yy<.40))
m&=~ell(4.03,.36,.60,.50);m&=~((np.abs(aa-4.03)<.60)&(yy<.40))
m&=~((aa>.88)&(aa<1.2)&(yy<.545))
m&=~((aa<.56)&(yy<.685)&ins([(-.402,.272),(-.495,.565),(-.402,.668),(.402,.668),(.495,.565),(.402,.272)],.03,xx,yy))
m&=~((aa<1.2)&ins(IN,.03,xx,yy));m&=~((aa<1.2)&(aa>.40)&ins(LP,.022,xx,yy))
m&=~((aa<1.1)&(yy<.275))
m&=~((aa>2.0)&(aa<3.6)&(yy<.315+.062*(aa-2.0)))
m&=~((np.abs(aa-3.27)<.16)&(yy>.70)&(yy<.82));m&=~((np.abs(aa-2.5)<.17)&(yy>.875))
m&=~((aa>4.4)&ins(OU,.03,xx,yy));m&=~((aa>4.88)&(yy<.44));m&=~((aa>4.4)&(yy<.28))
m&=~((aa>5.04)&(yy>.505)&(yy<.735));m&=~((aa>4.86)&(yy>.815)&(yy<.872));m&=~((aa>4.86)&(aa<5.12)&(yy>.66)&(yy<.735))
st=(.035,.0125);A=np.arange(0,LN+st[0],st[0]);Y=np.arange(.145,1.0,st[1]);na,ny=len(A),len(Y)
WC=[0.,.052,0.];WY=(.16,.30,.52)            # the crease low in the doors climbs toward the rear wheel
sm5=lambda t:(lambda q:q*q*(3-2*q))(np.clip(t,0,1))
def bump(y):return sm5(np.where(y<WY[1],(y-WY[0])/(WY[1]-WY[0]),(WY[2]-y)/(WY[2]-WY[1])))
def warp(a,y):return y-np.polyval(WC,np.clip(a,1.8,3.8)-2.8)*bump(y)*sm5((a-1.6)/.5)*sm5((4.1-a)/.5)
def design(a,y):
    i=np.clip(((a-A[0])/st[0]).astype(int),0,na-2);j=np.clip(((y-Y[0])/st[1]).astype(int),0,ny-2);u=(a-A[i])/st[0];v=(y-Y[j])/st[1];n=len(a);r=np.arange(n);c=np.r_[i*ny+j,(i+1)*ny+j,i*ny+j+1,(i+1)*ny+j+1];w=np.r_[(1-u)*(1-v),u*(1-v),(1-u)*v,u*v];return coo_matrix((w,(np.r_[r,r,r,r],c)),shape=(n,na*ny)).tocsr()
D2=lambda n:diags([1,-2,1],[0,1,2],shape=(n-2,n));D1=lambda n:diags([-1,1],[0,1],shape=(n-1,n))
def box(u,a,b,s):return np.clip((u-a)/s,0,1)*np.clip((b-u)/s,0,1)
# what the race parts hide is drawn in: the sill under the door crease, the arches between door and bumpers, the valances
PA=[];PY=[];PD=[];PW_=[]
def pseudo(a,y,d,w):
    a,y=np.broadcast_arrays(a,y);PA.append(a.ravel());PY.append(y.ravel());PD.append(np.broadcast_to(d,a.shape).ravel());PW_.append(np.full(a.size,w))
ga=np.arange(1.98,3.62,.03)
for y,d in((.325,.004),(.30,.021),(.275,.004),(.245,-.012),(.23,-.017),(.19,-.022),(.155,-.030)):pseudo(ga,y,d,3)
gb=np.r_[np.arange(1.15,1.98,.04),np.arange(3.62,4.5,.04)]
for y,d in((.60,.010),(.72,.004),(.155,-.03)):pseudo(gb,y,d,1.2)
gc=np.arange(0,1.12,.03)
for y,d in((.255,.006),(.215,.006),(.18,.0),(.150,-.018)):pseudo(gc,y,d,3)
gd=np.arange(4.5,LN,.03)
for y,d in((.24,-.004),(.20,-.010),(.155,-.03)):pseudo(gd,y,d,3)
PA,PY,PD,PW_=[np.concatenate(v) for v in(PA,PY,PD,PW_)]
def fit(sel,tol=.006,it=6):
    a=np.r_[aa[sel],PA];y=np.r_[warp(aa,yy)[sel],PY];v=np.r_[d0[sel],PD];pw=np.r_[np.ones(sel.sum()),PW_];B=design(a,y);AA,YY=np.meshgrid(A,Y,indexing='ij')
    la=4+3000*box(AA,1.15,4.5,.25)+40*box(AA,4.5,5.95,.2)
    door=box(AA,1.80,3.80,.15);ta=box(AA,4.5,6,.2);fr=1-box(AA,1.0,9,.15)
    cr=np.maximum.reduce([door*box(YY,.20,.36,.02)*1.02,box(AA,1.2,4.5,.3)*box(YY,.81,.93,.02)*.7,ta*box(YY,.63,.73,.015),ta*box(YY,.86,.99,.02),ta*box(YY,.38,.50,.015),fr*box(YY,.46,.58,.015),fr*box(YY,.62,.80,.015)*.7])
    ly=25*(1-np.minimum(cr,1))+.10*np.minimum(cr,1);ly=np.where(door*box(YY,.24,.36,.01)>.5,.012,ly)
    Ra=diags(np.sqrt(la[1:-1].ravel()))@kron(D2(na),identity(ny));Ry=diags(np.sqrt(ly[:,1:-1].ravel()))@kron(identity(na),D2(ny));Rx=diags(np.sqrt(2*np.sqrt(la*ly))[:-1,:-1].ravel())@kron(D1(na),D1(ny))
    R=Ra.T@Ra+Ry.T@Ry+Rx.T@Rx
    for q in((0,1),(na-2,na-1)):S=diags([1,-1],q,shape=(1,na)) if q==(0,1) else coo_matrix(([1,-1],([0,0],q)),shape=(1,na));R=R+50*kron(S.T@S,identity(ny))
    w=pw.copy()
    for _ in range(it):s=spsolve((B.T@diags(w)@B+R).tocsc(),B.T@(w*v));r=B@s-v;w=pw/(1+(r/tol)**2)
    k=len(v)-len(PD);print('skin fit mm: median %.1f 90%% %.1f 98%% %.1f'%tuple(np.percentile(np.abs(r[:k])*1000,[50,90,98])));return s.reshape(na,ny)
def mono(G):
    G=G.copy();p=at(A);n=nrm(A);n[0]=[0,1];n[A>LN-1e-6]=[0,-1]
    for j,y in enumerate(Y):
        for lo,hi,w in((4.4,9,np.clip((y-.84)/.03,0,1)),):
            if w<=0:continue
            I=[i for i in range(na) if lo<=A[i]<=min(hi,LN)];z=p[I,1]+n[I,1]*G[I,j];z2=z.copy()
            for k in range(1,len(I)):z2[k]=min(z2[k],z2[k-1]-(.0012 if lo else .0006*k))
            for k,i in enumerate(I):
                if abs(n[i,1])>.12:G[i,j]+=w*(z2[k]-z[k])/n[i,1]
        if A[-1]>LN:G[-1,j]=G[-2,j]
    return G
def doors(G):       # one clean panel: each row bends once along the whole door
    G=G.copy();I=(A>2.0)&(A<3.5);x=(A[I]-2.8);w=sm5((A[I]-1.98)/.25)*sm5((3.52-A[I])/.25);C=gf(np.stack([np.polyfit(x,G[I,j],2,w=.15+w) for j in range(ny)]),.9,axis=0,mode='nearest');e_=[]
    for j in range(ny):q=np.polyval(C[j],x);e_.append(np.abs(q-G[I,j])[w>.9].max());b=sm5((A[I]-1.95)/.35)*sm5((3.55-A[I])/.35);G[I,j]+=b*(q-G[I,j])
    print('doors: largest move mm',round(max(e_[8:60])*1000,1));return G
def tail(G):        # the trunk's back panel: each row bends one way only, from lamp to lamp
    G=G.copy();I=np.where((A>4.95)&(A<=LN+.02))[0];u=(LN-A[I]);C=gf(np.stack([np.polyfit(u**2,G[I,j],1) for j in range(ny)]),1.6,axis=0,mode='nearest')
    for j in range(ny):
        b=sm5((Y[j]-.40)/.05)*sm5((1.1-Y[j])/.05);q=np.polyval(C[j],u**2);G[I,j]+=b*sm5((A[I]-4.93)/.25)*(q-G[I,j])
    return G
from car0 import YT
def relief(G):     # the back of the car, heights read off the model: ledge over the corner vents, crease across the bumper, the diffuser's frame, the lip
    a=A[:,None];I=lambda x,y:np.interp(Y,x,y)[None,:]
    led=I([.0,.545,.556,.583,.594,.66,1.2],[0,0,.024,.024,.003,0,0])*sm5((LN-.44-a)/.07)
    crs=I([.0,.395,.41,.448,.458,1.2],[0,0,.012,.014,0,0])*sm5((a-(LN-.80))/.10)
    frm=I([.0,.33,.345,.384,.396,1.2],[0,0,.016,.016,0,0])*sm5((a-(LN-.60))/.08)
    lip=I([.0,.70,.80,.850,.878,.892,.93,1.2],[0,0,-.008,-.016,-.006,.030,.034,.034])*sm5((a-4.86)/.30)
    return G+(led+crs+frm)*sm5((a-4.50)/.20)+lip
# the nose's top edge (x, y, z) as it runs from the grille over the lamp to the fender top, read off the model
NE=np.array([(0,.672,2.088),(.20,.674,2.078),(.36,.678,2.045),(.50,.698,1.985),(.60,.727,1.905),(.70,.750,1.808),(.79,.768,1.700),(.822,.794,1.600),(.836,.822,1.500),(.828,.850,1.400),(.820,.873,1.300),(.815,.888,1.200)])
def ray(a):        # where the plan's normal at a meets that edge: (distance, height)
    p=at(np.array([a]))[0];n_=nrm(np.array([a+1e-9]))[0];t=np.linspace(0,1,1600);k=np.r_[0,np.cumsum(np.hypot(*np.diff(NE[:,[0,2]],axis=0).T))];c=PC(k,NE)(t*k[-1]);q=(c[:,0]-p[0])*n_[1]-(c[:,2]-p[1])*n_[0];i=np.argmin(np.abs(q));return (c[i,0]-p[0])*n_[0]+(c[i,2]-p[1])*n_[1],c[i,1]
def front(G):
    G=G.copy();I=np.where(A<1.62)[0];D=np.array([ray(A[i]) for i in I]);D[:,0]=gf(np.r_[D[1:8,0][::-1],D[:,0]],1.2,mode='nearest')[7:]
    for _ in range(8):
        f=RB(A,Y,G,s=0)
        for i,(d,y) in zip(I,D):
            w=sm5((1.60-A[i])/.35);G[i]+=w*(d-f.ev(A[i],y))*np.where(Y<y,np.exp(-((Y-y)/.045)**2),1)*.8
    print('nose edge:',[(round(float(A[i]),2),round(float(d),3),round(float(y),3)) for i,(d,y) in list(zip(I,D))[::3]]);return G
_a=np.array(YT)
if __name__=='__main__':
    G=doors(fit(m));np.save(O+'G0.npy',G);G=relief(mono(tail(front(G))))
    def tops(X,ZZ):
        x,z=np.meshgrid(X,ZZ,indexing='ij');H=[]
        for s in(1,-1):o=np.c_[s*(x.ravel()+1e-4),np.full(x.size,3.),z.ravel()];H.append(3-cast(o,np.tile([0,-1.,0],(x.size,1))))
        return x,z,np.nanmean(H,0).reshape(x.shape)
    def sheet(X,ZZ,ok,la,lz,tol=.006):
        x,z,H=tops(X,ZZ);k=ok(x,z,H)&~np.isnan(H);n1,n2=x.shape;w=k.astype(float).ravel();h=np.nan_to_num(H).ravel();R=la*kron(D2(n1).T@D2(n1),identity(n2))+lz*kron(identity(n1),D2(n2).T@D2(n2))+2*np.sqrt(la*lz)*kron(D1(n1).T@D1(n1),D1(n2).T@D1(n2));S0=diags([1,-1],[0,1],shape=(1,n1));R=R+20*kron(S0.T@S0,identity(n2));b=w.copy()
        for _ in range(4):s=spsolve((diags(w)+R).tocsc(),w*h);r=(s-h);w=b/(1+(r/tol)**2)
        print('sheet fit mm: median %.1f 90%% %.1f'%tuple(np.percentile(np.abs(r[b>0])*1000,[50,90])));return s.reshape(n1,n2)
    XH=np.arange(0,.96,.03);ZH=np.arange(.84,2.16,.03)
    H=sheet(XH,ZH,lambda x,z,h:(h>.66)&(z>1.10)&(x<.88)&~((x>.27)&(x<.68)&(z>1.08)&(z<1.92))&~((z>1.86)&(x>.60))&~((z>1.96)&(x>.40)),12,12)
    ZK=np.arange(-2.12,-1.28,.03);K=sheet(XH,ZK,lambda x,z,h:(h>.86)&((z<-1.72)&(z>-1.97)&(x<.55)|(x>.70)&(z>-1.62)&(z<-1.4)),20,3)
    k0=int(np.argmin(np.abs(ZH-1.14)))
    for i in range(k0):H[:,i]=H[:,k0]+.045*(ZH[k0]-ZH[i])          # the hood's back edge runs level to the windshield
    K+=.013*sm5((-1.80-ZK)/.20)[None,:]          # the trunk's edge kicks up in a small lip
    np.savez(O+'fit.npz',G=G,A=A,Y=Y,H=H,K=K)
    f=RG((A,Y),G,bounds_error=False,fill_value=None);X3=lambda a,y:(lambda p,n,q:np.stack([p[:,0]+n[:,0]*q,p[:,1]+n[:,1]*q],-1))(at(a),nrm(a),f(np.c_[a,np.clip(warp(a,y),Y[0],Y[-1])]))
    def cv(pts,a0,a1,rear=False):
        o=[]
        for x,y in pts:
            if x<=0:o.append([0,round(y,4)]);continue
            t=np.linspace(a0,a1,1400);p=X3(t,np.full(1400,y));i=np.argmin(np.abs(p[:,0]-x));a=t[i];o.append([round(float(LN-a if rear else a),4),round(float(y),4)])
        return o
    F=lambda p:cv(p,0,1.2);Rr=lambda p:cv(p,4.45,LN,True);sym=lambda P:P+[[-x,y] for x,y in reversed(P) if x>1e-6]
    ol=dict(grille=sym(F(GR)[1:-1]),lamp=F(LP),intake=F(IN),
      drl=[[F([(.515,.671),(.66,.702),(.80,.735),(.856,.747)]),.0125]]+[[F([(.600+.052*k,.688+.0115*k),(.578+.052*k,.622+.004*k)]),.0125] for k in range(4)],
      mods0=F([(.775,.690),(.835,.700)]),vane=[[F([(.672,.468),(.640,.258)]),.018,.016],[F([(.782,.487),(.758,.258)]),.018,.016]],
      tl=Rr(TL),out=Rr(OU),band=Rr(BD),plate=Rr(PL),diff=Rr(DF),
      light=[],
      refl=[],vanes=[Rr([(.609,.402),(.75,.404),(.898,.407)]),Rr([(.712,.548),(.750,.465),(.785,.345),(.806,.236)]),Rr([(.822,.548),(.846,.480),(.850,.408)])],hatch=Rr([(0,.494),(.345,.498),(.398,.540),(.464,.652),(.450,.712),(.506,.785),(.560,.853),(.573,.880)]),pipes=Rr([(.440,.285)]),lipB=Rr([(0,.872),(.25,.869),(.42,.863),(.540,.857)]))
    T=[];ya=np.arange(.6,.985,.005)
    for a in np.arange(.5,5.5,.12):
        d=f(np.c_[np.full(len(ya),a),ya]);sl=np.gradient(d,.005);k=np.where((sl<-.95)&(ya>.68))[0];T.append((round(a,2),round(float(at(a)[1]),2),round(float(ya[k[0]]),3) if len(k) else None))
    print(T)
    I=lambda v:[int(round(q*1e4)) for q in v.ravel()]
    json.dump(dict(WC=WC,WY=WY,o=ol,LN=float(LN),G=I(np.clip(G,-.4,.2)),na=na,ny=ny,H=I(H),nh=H.shape,K=I(K),nk=K.shape,zk=float(ZK[0]),zh=float(ZH[0])),open(O+'fit.json','w'))
    print(json.dumps(ol)[:2600]);print('hood c',np.round(H[0][::4],3),'x.6',np.round(H[20][::4],3),'x.84',np.round(H[28][::4],3));print('deck c',np.round(K[0][::3],3),'x.75',np.round(K[25][::3],3))
    z=G;im=((np.clip(z,-.12,.08)+.12)/.2*255).astype('u1').T[::-1];im=cv2.applyColorMap(cv2.resize(im,None,fx=11,fy=9,interpolation=1),cv2.COLORMAP_TURBO)
    for a_,t_ in YT:cv2.circle(im,(int(a_/st[0]*11),im.shape[0]-int((t_-Y[0])/st[1]*9)),4,(255,255,255),-1)
    m2=cv2.resize((m*255).astype('u1').T[::-1],(im.shape[1],im.shape[0]),interpolation=0);cv2.imwrite(O+'g.jpg',np.vstack([im,cv2.cvtColor(m2,cv2.COLOR_GRAY2BGR)]))
