from mold import *
import json
from matplotlib.path import Path
from scipy.sparse import diags,identity,kron,vstack,coo_matrix
from scipy.sparse.linalg import spsolve
from scipy.interpolate import RegularGridInterpolator as RG, RectBivariateSpline as RB
from scipy.ndimage import gaussian_filter1d as gf, gaussian_filter as g2
O='/tmp/work/r8n/'
Z0=np.load(O+'mraw.npz');A0,Y0=Z0['A'],Z0['Y'];d0=np.nanmean([Z0['L'],Z0['R']],0);bad=np.abs(Z0['L']-Z0['R'])>.07
aa,yy=np.meshgrid(A0,Y0,indexing='ij');xx=at(aa.ravel())[:,0].reshape(aa.shape);zz=at(aa.ravel())[:,1].reshape(aa.shape)
def grow(p,o):p=np.array(p,float);c=p.mean(0);v=p-c;return c+v*(1+o/np.maximum(.02,np.linalg.norm(v,axis=1))[:,None])
def ins(p,o,u,v):return Path(grow(p,o)).contains_points(np.c_[u.ravel(),v.ravel()]).reshape(u.shape)
GR=[(0,.607),(.372,.607),(.430,.572),(.490,.497),(.425,.268),(.392,.250),(0,.250)]
LP=[(.455,.619),(.60,.657),(.75,.690),(.845,.702),(.876,.690),(.868,.585),(.850,.560),(.660,.557),(.575,.577)]
IN=[(.622,.487),(.832,.497),(.838,.262),(.822,.250),(.600,.258),(.588,.280)]
TL=[(.385,.779),(.785,.784),(.800,.770),(.797,.668),(.780,.657),(.385,.674)]
OU=[(.415,.362),(.790,.372),(.812,.352),(.806,.245),(.790,.230),(.430,.232)]
PL=[(.285,.655),(.268,.512)];DF=[(.318,.385),(.340,.240)]
BA=[(.405,.660),(.765,.650),(.732,.502),(.375,.502)];MI=[(0,.663),(.375,.660),(.345,.500),(0,.500)]
def base(a,y):
    e=3.07+(y-.34)*.6;b=np.interp(a,[.80,.92,1.05,1.2,1.8,1.95,2.1,2.95],[0,.045,.075,.09,.100,.070,.045,.045]);r=np.interp(a,[3.2,3.6,4.0,4.4,4.6,4.75,4.9],[.098,.070,.072,.044,.022,-.006,-.004]);b=np.where(a>e-.02,r,b);f=(lambda q:q*q*(3-2*q))(np.clip((np.interp(a,[.9,1.12,1.35,1.8,2.0,3.7,3.95,4.4,4.6],[.76,.78,.88,.88,.80,.80,.85,.85,.80])-y)/.18,0,1));return b*f+.02*(1-f)*np.interp(a,[.8,1.2,4.5,4.9],[0,1,1,0])
d0=d0-base(aa,yy)
_wf=np.interp(aa,[.92,1.1,1.85,2.15,3.6,3.9,4.45,4.65],[0,1,1,0,0,1,1,0]);_cp=np.interp(yy,[.60,.70,.76,.80,.83,.86],[.024,.024,.019,.008,-.014,-.060])+np.where((aa>3)&(yy<.79),.014,0)   # no flare over the wheels: the wide arches are a garage part
_wm=np.interp(aa,[1.2,1.35,1.8,2.1,3.65,3.95,4.35,4.55],[0,1,1,0,0,1,1,0])
d0=np.where(d0>_cp,_cp*_wf+d0*(1-_wf),d0);d0=np.where((d0<_cp)&(yy>.62),_cp*_wm+d0*(1-_wm),d0)
ok=~np.isnan(d0)&(d0>-.30)&(d0<.12)&~bad
def ell(ca,cy_,ra,ry):return ((aa-ca)/ra)**2+((yy-cy_)/ry)**2<1
m=ok.copy()
for ca,ra,ry in((1.55,.52,.40),(4.21,.52,.40)):m&=~ell(ca,.33,ra,ry);m&=~((np.abs(aa-ca)<ra)&(yy<.36))
m&=~((aa<.42)&(yy<.62));m&=~((aa<1.1)&(yy<.24));m&=~((aa>.40)&(aa<1.0)&(yy<.50)&(aa>.56)&(aa<.92));m&=~((aa>.88)&(aa<1.15)&(yy<.50))
m&=~((aa>1.8)&(aa<4.1)&(yy<.335));m&=~((aa>2.02)&(aa<2.50)&(yy>.775));m&=~((aa>2.9)&(aa<3.12)&(np.abs(yy-.735)<.03))
m&=~((aa>4.62)&(yy>.825));m&=~((aa>4.62)&(yy<.245));m&=~((aa>4.80)&(yy<.375));m&=~((aa>4.80)&(yy>.49)&(yy<.665))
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
ga=np.arange(1.95,3.95,.03)
for y,d in((.31,-.004),(.27,-.010),(.22,-.012),(.16,-.030)):pseudo(ga,y,d+np.interp(ga,[1.95,2.1,3.0,3.12,3.3,3.95],[.004,.004,-.034,-.030,-.006,-.006]),3)
gb=np.r_[np.arange(1.08,2.0,.04),np.arange(3.7,4.62,.04)]
for y,d in((.50,.018),(.60,.020),(.68,.022),(.16,-.045)):pseudo(gb,y,d+np.where((gb>3)&(y>.2),.014,0),1)
gc=np.arange(0,1.1,.03);nk=[0,.35,.45,.55,.65,.75,.85,.95,1.1]
for y,q in((.58,[-.030,-.026,-.010]),(.54,[-.016,-.012,.006]),(.48,[-.004,.002,.020]),(.40,[0,.006,.022]),(.32,[0,.008,.030]),(.26,[-.002,.008,.032])):g_=gc[gc<.46];pseudo(g_,y,np.interp(g_,[0,.35,.45],q),3)
g_=gc[(gc>.55)&(gc<1.0)]
for y in(.47,.42,.36,.30,.26):pseudo(g_,y,np.interp(g_,[.55,.75,.92,1.0],[.022,.010,.004,.004]),3)
for y,d in((.22,0),(.16,-.02)):pseudo(gc,y,np.interp(gc,nk,[0,.008,.028,.018,.012,.010,.004,.004,0])+d,3)
gd=np.arange(4.65,LN+.03,.03);nt_=[4.65,4.8,4.95,5.2,5.4,5.65]
for y,q in((.47,[.012,-.040,-.042,0,.030,.045]),(.42,[.008,-.034,-.036,.010,.038,.050]),(.375,[.006,-.026,-.030,.012,.040,.052]),(.32,[.004,-.024,-.028,.012,.034,.044]),(.24,[0,-.024,-.028,.010,.032,.042]),(.19,[-.01,-.034,-.036,-.004,.012,.020]),(.15,[-.03,-.05,-.055,-.03,-.012,-.005])):pseudo(gd,y,np.interp(gd,nt_,q),3)
for y,q in((.655,[-.080,-.115,-.122,-.094,-.074,-.062]),(.60,[-.072,-.106,-.114,-.086,-.067,-.055]),(.55,[-.050,-.092,-.100,-.074,-.056,-.044]),(.505,[-.02,-.066,-.072,-.036,-.014,-.002])):pseudo(gd,y,np.interp(gd,nt_,q),3)
for y,q in((.83,[-.200,-.232,-.226,-.208,-.186,-.176]),(.85,[-.300,-.300,-.290,-.262,-.238,-.226])):pseudo(gd,y,np.interp(gd,nt_,q),2)
PA,PY,PD,PW_=[np.concatenate(v) for v in(PA,PY,PD,PW_)]
def fit(sel,tol=.015,it=9):
    a=np.r_[aa[sel],PA];y=np.r_[warp(aa,yy)[sel],PY];v=np.r_[d0[sel],PD]-tent(CR,a,np.r_[yy[sel],PY]);pw=np.r_[np.ones(sel.sum()),PW_];B=design(a,y);AA,YY=np.meshgrid(A,Y,indexing='ij')
    la=4+300*box(AA,.95,2.0,.12)+1500*box(AA,1.2,3.0,.15)+400*box(AA,3.5,4.5,.15)+20*box(AA,2.9,3.6,.1)+40*box(AA,4.65,6.6,.2)
    door=box(AA,1.95,3.8,.15);ta=box(AA,4.8,7,.2);fr=1-box(AA,1.2,9,.15)
    cr=np.maximum.reduce([fr,ta,box(AA,1.0,4.9,.1)*box(YY,.68,.95,.03),box(AA,1.9,4.0,.1)*box(YY,.22,.40,.03)])
    cr=np.minimum(cr,1);ly=25*(1-cr)+.10*cr
    Ra=diags(np.sqrt(la[1:-1].ravel()))@kron(D2(na),identity(ny));Ry=diags(np.sqrt(ly[:,1:-1].ravel()))@kron(identity(na),D2(ny));Rx=diags(np.sqrt(2*np.sqrt(la*ly))[:-1,:-1].ravel())@kron(D1(na),D1(ny))
    R0=Ra.T@Ra+Rx.T@Rx;c0=-tent(CR,AA,YY,True)[:,1:-1].ravel()*st[1]**2;zn=np.clip(1-box(AA,1.35,5.05,.25)+(1-door)*0,0,1)[:,1:-1].ravel();l0=ly[:,1:-1].ravel();DY=kron(identity(na),D2(ny)).tocsr();lw=l0.copy();R=0*R0;fl=lambda q:l0*(1-zn)+zn*4*3e-4/np.sqrt(q**2+9e-8)
    lw=fl(np.full(len(l0),1e-3))
    for q in((0,1),(na-2,na-1)):S=diags([1,-1],q,shape=(1,na)) if q==(0,1) else coo_matrix(([1,-1],([0,0],q)),shape=(1,na));R0=R0+50*kron(S.T@S,identity(ny))
    w=pw.copy();tol_=np.interp(a,[1.75,2.0,4.0,4.4],[.006,tol,tol,.007])
    for _ in range(it):s=spsolve((B.T@diags(w)@B+R0+DY.T@diags(lw)@DY).tocsc(),B.T@(w*v)+DY.T@(lw*c0));r=B@s-v;w=pw/(1+(r/tol_)**2);lw=fl(DY@s-c0)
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
    G=G.copy();I=(A>1.98)&(A<2.98);x=(A[I]-2.48);w=sm5((A[I]-1.95)/.2)*sm5((3.02-A[I])/.2);C=gf(np.stack([np.polyfit(x,G[I,j],2,w=.15+w) for j in range(ny)]),.9,axis=0,mode='nearest');e_=[]
    for j in range(ny):q=np.polyval(C[j],x);e_.append(np.abs(q-G[I,j])[w>.9].max());b=sm5((A[I]-1.92)/.25)*sm5((3.05-A[I])/.12)*(Y[j]>.36)*(Y[j]<.70);G[I,j]+=b*(q-G[I,j])
    print('doors: largest move mm',round(max(e_[8:60])*1000,1));return G
def tail(G):        # the trunk's back panel: each row bends one way only, from lamp to lamp
    return G
from car0 import YT
def relief(G):     # the back of the car, heights read off the model: ledge over the corner vents, crease across the bumper, the diffuser's frame, the lip
    return G
# the nose's top edge (x, y, z) as it runs from the grille over the lamp to the fender top, read off the model
YE=[(0, 0.66), (0.35, 0.661), (0.45, 0.663), (0.55, 0.678), (0.65, 0.697), (0.75, 0.714), (0.85, 0.73), (0.95, 0.755), (1.05, 0.779), (1.15, 0.799), (1.3, 0.816), (1.5, 0.832), (1.65, 0.836), (1.8, 0.838), (2.0, 0.84), (2.3, 0.843)]
def _ne():
    o=[]
    for a,y in YE:
        I=np.abs(A0-a)<.04;q=np.array([np.interp(y,Y0[~np.isnan(r)],r[~np.isnan(r)]) for r in d0[I]]);d=float(np.median(q));p=at(np.array([a]))[0]+nrm(np.array([max(a,1e-6)]))[0]*d;o.append((max(0,p[0]) if a else 0.,y,p[1]))
    o=np.array(o);o[:,0]=np.minimum(o[:,0],.888);o[6:12,0]=[.687,.733,.779,.822,.861,.879];o[12:,0]=np.linspace(.881,.884,len(o)-12);z=gf(np.r_[o[1:4,2][::-1],o[:,2]],.7,mode='nearest')[3:];o[:,2]=z;x=o[:,0];o[:,0]=np.maximum.accumulate(x);o[:,0]+=np.arange(len(o))*1e-5;print('NE',np.round(o,3).tolist());return o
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
    from cre2 import HCO,_c,CR,HC,FZ,CH,RG_,tent,TRK,CT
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
    kn=np.r_[0,np.cumsum(np.hypot(*np.diff(NE[:,[0,2]],axis=0).T))];H=sheet(XH,ZH,lambda x,z,h:(h>.60)&(x<.86)&((z>1.37)|((x>.74)&(z>1.0)))&~((x<.46)&(z>1.62)&(z<1.90))&~((x>.30)&(x<.54)&(z>1.33)&(z<1.90))&(z<np.interp(x,NE[:9,0],NE[:9,2])-.03)&(np.abs(x-np.interp(z,[q[0] for q in _c][::-1],[q[1] for q in _c][::-1])-.01)>.055),40,40,PC(kn,NE)(np.linspace(0,kn[-1],160)))
    fK=RB(A,Y,G,s=0);aK=np.linspace(LN,4.45,160);yK=np.interp(aK,*np.array(YT).T);dK=np.interp(aK,[4.40,4.55,4.65,4.8,4.95,5.2,5.4,5.65],[-.100,-.155,-.200,-.232,-.226,-.208,-.186,-.176]);pK=at(aK)+nrm(aK)*dK[:,None];print('tail edge',np.round(pK[::20],3).tolist())
    ZK=np.arange(-2.05,-1.15,.03);K=sheet(XH,ZK,lambda x,z,h:(h>.79)&(h<.90)&(((x<.64)&(z<-1.68))|((x>.74)&(x<.84)&(z<-1.2))),10,6,np.c_[np.abs(pK[:,0]),yK,pK[:,1]],hc=0)
    np.savez(O+'fit.npz',G=G,A=A,Y=Y,H=H,K=K)
    f=RG((A,Y),G,bounds_error=False,fill_value=None);X3=lambda a,y:(lambda p,n,q:np.stack([p[:,0]+n[:,0]*q,p[:,1]+n[:,1]*q],-1))(at(a),nrm(a),f(np.c_[a,np.clip(warp(a,y),Y[0],Y[-1])])+tent(CR,a,y))
    def cv(pts,a0,a1,rear=False):
        o=[]
        for x,y in pts:
            if x<=0:o.append([0,round(y,4)]);continue
            t=np.linspace(a0,a1,1400);p=X3(t,np.full(1400,y));i=np.argmin(np.abs(p[:,0]-x));a=t[i];o.append([round(float(LN-a if rear else a),4),round(float(y),4)])
        return o
    for r in FZ[0]['k']:
        for q in r:t_=float(sm5((q[0]-.72)/.24));q[2]=round(float(q[2]*(1-t_)+t_*f([[q[0],np.clip(q[1],Y[0],Y[-1])]])[0]),4)
    F=lambda p:cv(p,0,1.4);Rr=lambda p:cv(p,4.50,LN,True);sym=lambda P:P+[[-x,y] for x,y in reversed(P) if x>1e-6]
    ol=dict(grille=sym(F(GR)[1:-1]),lamp=F(LP),intake=F(IN),
      drl0=[F([(.488,.6165),(.61,.646),(.75,.675),(.857,.687)]),F([(.857,.687),(.850,.590)]),F([(.500,.606),(.590,.590),(.665,.571)])],
      mods0=F([(.655,.610),(.770,.622)]),vane=[],slot=[[-.33,.232],[.33,.232],[.31,.205],[-.31,.205]],
      tl=Rr(TL),out=Rr(OU),plate=Rr(PL),diff=Rr(DF),refl=[Rr([(.70,.432),(.77,.432),(.82,.432)])],band=Rr(BA),mid=Rr(MI),
      light=[Rr([(.41,.757),(.60,.763),(.775,.764)]),Rr([(.41,.700),(.60,.692),(.775,.686)]),Rr([(.775,.764),(.780,.686)])],pipes=Rr([(.545,.300),(.672,.300)]))
    ol['mods0'][1][0]=min(ol['mods0'][1][0],.935);ol['lamp']=[[min(u,v),w_] for (u,w_),v in zip(ol['lamp'],[9,9,9,1.068,1.112,1.102,1.058,9,9])];q_=ol['drl0'];q_[0]=[[min(u,1.063),v] for u,v in q_[0]];q_[1]=[[min(u,1.080 if v<.65 else 1.063),v] for u,v in q_[1]]
    L_=ol['lamp'];ol['lamp']=L_;I_=ol['intake'];ol['intake']=I_
    print('IN',ol['intake'],ol['lamp'],ol['tl'],ol['out'],ol['pipes'])
    T=[];ya=np.arange(.6,.90,.005)
    for a in np.arange(.5,5.6,.15):
        d=f(np.c_[np.full(len(ya),a),ya]);sl=np.gradient(d,.005);k=np.where((sl<-.95)&(ya>.74))[0];T.append((round(a,2),round(float(at(a)[1]),2),round(float(ya[k[0]]),3) if len(k) else None))
    print(T)
    I=lambda v:[int(round(q*1e4)) for q in v.ravel()]
    json.dump(dict(cr=[dict(w=c['w'],p=[[u,v,round(q*1.5,5)] for u,v,q in c['p']]) for c in CR],ct=CT,fz=FZ,ch=CH,rg=RG_,hc=HCO,WC=WC,WY=WY,o=ol,LN=float(LN),G=I(np.clip(G,-.4,.2)),na=na,ny=ny,H=I(H),nh=H.shape,K=I(K),nk=K.shape,zk=float(ZK[0]),zh=float(ZH[0])),open(O+'fit.json','w'))
    print(ol['out'],ol['pipes'],ol['diff'],ol['lamp']);print('hood c',np.round(H[0][::4],3),'x.6',np.round(H[20][::4],3),'x.84',np.round(H[28][::4],3))
    z=G;im=((np.clip(z,-.12,.08)+.12)/.2*255).astype('u1').T[::-1];im=cv2.applyColorMap(cv2.resize(im,None,fx=11,fy=9,interpolation=1),cv2.COLORMAP_TURBO)
    for a_,t_ in YT:cv2.circle(im,(int(a_/st[0]*11),im.shape[0]-int((t_-Y[0])/st[1]*9)),4,(255,255,255),-1)
    m2=cv2.resize((m*255).astype('u1').T[::-1],(im.shape[1],im.shape[0]),interpolation=0);cv2.imwrite(O+'g.jpg',np.vstack([im,cv2.cvtColor(m2,cv2.COLOR_GRAY2BGR)]))
