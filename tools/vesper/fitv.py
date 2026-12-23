from mold import *
import json
from matplotlib.path import Path
from scipy.sparse import diags,identity,kron
from scipy.sparse.linalg import spsolve
from scipy.interpolate import RegularGridInterpolator as RG
Z0=np.load('/tmp/work/grey/mraw.npz');A0,Y0=Z0['A'],Z0['Y'];d0=np.nanmean([Z0['L'],Z0['R']],0);bad=np.abs(Z0['L']-Z0['R'])>.02
aa,yy=np.meshgrid(A0,Y0,indexing='ij');xx=at(aa.ravel())[:,0].reshape(aa.shape);zz=at(aa.ravel())[:,1].reshape(aa.shape)
def grow(p,o):p=np.array(p,float);c=p.mean(0);v=p-c;return c+v*(1+o/np.maximum(.02,np.linalg.norm(v,axis=1))[:,None])
def ins(p,o,u,v):return Path(grow(p,o)).contains_points(np.c_[u.ravel(),v.ravel()]).reshape(u.shape)
# outlines read off the front and rear pictures: (x, y)
GR=[(0,.744),(.352,.744),(.548,.634),(.452,.284),(0,.284)]
LP=[(.392,.746),(.45,.770),(.60,.791),(.797,.811),(.794,.624),(.724,.622),(.700,.640),(.60,.630),(.535,.648)]
IN=[(.585,.552),(.72,.560),(.832,.564),(.838,.40),(.832,.240),(.66,.256),(.556,.302),(.520,.305)]
TL=[(.43,.906),(.52,.918),(.66,.920),(.775,.934),(.806,.905),(.812,.800),(.735,.797),(.62,.826),(.49,.860)]
OU=[(.615,.500),(.632,.562),(.800,.564),(.836,.42),(.828,.335),(.765,.346),(.712,.395),(.665,.446)]
BD=[(.605,.574),(.605,.503)];PL=[(.285,.812),(.262,.700)];DF=[(.640,.408),(.600,.185)]
front=zz>1.5;rear=zz<-1.6
m=~np.isnan(d0)&(d0>-.36)&~bad
m&=~(front&(ins([(-.45,.284),(-.548,.634),(-.35,.744),(.352,.744),(.548,.634),(.452,.284)],.022,xx,yy)))
m&=~(front&ins(IN,.020,xx,yy))
m&=~((np.hypot(zz-1.34,yy-.368)<.385)|(np.hypot(zz+1.34,yy-.368)<.385))
m&=~((yy<.36)&((np.abs(zz-1.34)<.385)|(np.abs(zz+1.34)<.385)))
for h in(-.075,-1.005):m&=~((np.abs(zz-h)<.15)&(yy>.825)&(yy<.92))
m&=~((np.abs(zz-.5)<.19)&(yy>.885))
m&=~(rear&(ins(OU,.02,xx,yy)|((xx<.625)&(yy>.49)&(yy<.585))))
m&=~(rear&(yy<.415)&(xx<.70))
m&=~((yy<.20)&(zz<-1.6))
st=(.035,.0125);A=np.arange(0,LN+st[0],st[0]);Y=np.arange(.145,1.075,st[1]);na,ny=len(A),len(Y)
# the door blade's ridge climbs toward the rear wheel; in the warped height it runs level, so smoothing along the car never cuts across it
WY=(.27,.445,.80)
# slide each column's height profile onto the one before it: the shift that lines the ridge up is how far the ridge has climbed
_I=[i for i,a_ in enumerate(A0) if 2.15<a_<3.50];_yy=np.arange(.33,.63,.002)
def _pf(i):
    k=~np.isnan(d0[i]);v=np.interp(_yy,Y0[k],d0[i][k]);return v
from scipy.ndimage import gaussian_filter1d as gf_
_ref=int(np.argmin(np.abs(A0-3.0)));_t=gf_(_pf(_ref),5);_sh=[]
for i_ in _I:
    p_=gf_(_pf(i_),5);best=None
    for k_ in range(-60,45):
        lo,hi=max(0,k_),min(len(_yy),len(_yy)+k_);u_=p_[lo:hi];w_=_t[lo-k_:hi-k_]
        if len(u_)<70:continue
        g_=np.polyfit(w_,u_,1);e_=np.abs(np.polyval(g_,w_)-u_).mean()+(1e-3 if g_[0]<=0.1 else 0)+abs(1-g_[0])*2e-4
        if best is None or e_<best[0]:best=(e_,k_)
    _sh.append(best[1]*.002)
_a=A0[_I]-2.8;_sh=np.array(_sh);w_=np.ones(len(_a))
for _ in range(8):PW=np.polyfit(_a,_sh,2,w=w_);w_=1/(1+((_sh-np.polyval(PW,_a))/.008)**2)
print('ridge shift',[(round(float(a_),2),round(float(v_),3),round(float(np.polyval(PW,a_-2.8)),3)) for a_,v_ in list(zip(A0[_I],_sh))[::10]])
WC=[float(v) for v in PW]
sm5=lambda t:(lambda q:q*q*(3-2*q))(np.clip(t,0,1))
def bump(y):return sm5(np.where(y<WY[1],(y-WY[0])/(WY[1]-WY[0]),(WY[2]-y)/(WY[2]-WY[1])))
def warp(a,y):return y-np.polyval(PW,np.clip(a,1.8,3.8)-2.8)*bump(y)*sm5((a-1.6)/.5)*sm5((4.1-a)/.5)
def design(a,y):
    from scipy.sparse import coo_matrix as C
    i=np.clip(((a-A[0])/st[0]).astype(int),0,na-2);j=np.clip(((y-Y[0])/st[1]).astype(int),0,ny-2);u=(a-A[i])/st[0];v=(y-Y[j])/st[1];n=len(a);r=np.arange(n);c=np.r_[i*ny+j,(i+1)*ny+j,i*ny+j+1,(i+1)*ny+j+1];w=np.r_[(1-u)*(1-v),u*(1-v),(1-u)*v,u*v];return C((w,(np.r_[r,r,r,r],c)),shape=(n,na*ny)).tocsr()
D2=lambda n:diags([1,-2,1],[0,1,2],shape=(n-2,n));D1=lambda n:diags([-1,1],[0,1],shape=(n-1,n))
from scipy.sparse import vstack
def box(u,a,b,s):return np.clip((u-a)/s,0,1)*np.clip((b-u)/s,0,1)
def fit(sel,tol=.006,it=5):
    a,y,v=aa[sel],warp(aa,yy)[sel],d0[sel];B=design(a,y);AA,YY=np.meshgrid(A,Y,indexing='ij')
    la=4+SA*box(AA,1.98,3.55,.25)+60*box(AA,4.45,5.9,.2)*(YY<.93)
    door=box(AA,1.80,3.80,.15);ta=box(AA,4.45,6,.2);no=1-box(AA,-1,1.15,.15)*1
    cr=np.maximum.reduce([door*box(YY,.385,.56,.02),box(YY,.19,.30,.015),door*box(YY,.84,.90,.02)*.6,ta*box(YY,.54,.69,.015),ta*box(YY,.88,1.08,.02),ta*box(YY,.38,.52,.015),(1-no)*box(YY,.53,.66,.015),(1-no)*box(YY,.70,.86,.015)])
    ly=LY*(1-cr)+.10*cr
    Ra=diags(np.sqrt(la[1:-1].ravel()))@kron(D2(na),identity(ny));Ry=diags(np.sqrt(ly[:,1:-1].ravel()))@kron(identity(na),D2(ny));Rx=diags(np.sqrt(2*np.sqrt(la*ly))[:-1,:-1].ravel())@kron(D1(na),D1(ny))
    R=Ra.T@Ra+Ry.T@Ry+Rx.T@Rx;S0=diags([1,-1],[0,1],shape=(1,na));R=R+50*kron(S0.T@S0,identity(ny));S9=diags([1,-1],[na-2,na-1],shape=(1,na));R=R+50*kron(S9.T@S9,identity(ny));w=np.ones(len(v))
    for _ in range(it):s=spsolve((B.T@diags(w)@B+R).tocsc(),B.T@(w*v));r=B@s-v;w=1/(1+(r/tol)**2)
    print('skin fit mm: median %.1f 90%% %.1f 98%% %.1f'%tuple(np.percentile(np.abs(r)*1000,[50,90,98])));return s.reshape(na,ny)
SA,LY=4000,25
G=fit(m)
def mono(G):       # going back along the car the top edge must keep going back, or the panel above it folds under itself
    G=G.copy();p=at(A);n=nrm(A);n[0]=[0,1];n[A>LN-1e-6]=[0,-1]
    for j,y in enumerate(Y):
        for lo,hi,w in((0,1.0,np.clip((y-.66)/.05,0,1)),(4.3,9,np.clip((y-.915)/.03,0,1))):
            if w<=0:continue
            I=[i for i in range(na) if lo<=A[i]<=min(hi,LN)];z=p[I,1]+n[I,1]*G[I,j];z2=z.copy()
            for k in range(1,len(I)):z2[k]=min(z2[k],z2[k-1]-(.0012 if lo else .0006*k))
            for k,i in enumerate(I):
                if abs(n[i,1])>.12:G[i,j]+=w*(z2[k]-z[k])/n[i,1]
        if A[-1]>LN:G[-1,j]=G[-2,j]
    return G
def doors(G):       # one clean panel: each row may only bend once along the whole door, so no reflection can ripple
    G=G.copy();I=(A>1.98)&(A<3.62);x=(A[I]-2.8);w=sm5((A[I]-1.95)/.3)*sm5((3.68-A[I])/.3);e_=[]
    C=np.stack([np.polyfit(x,G[I,j],2,w=.15+w) for j in range(ny)])            # (row, coefficient)
    from scipy.ndimage import gaussian_filter1d as gf
    C=gf(C,.9,axis=0,mode='nearest')
    for j in range(ny):q=np.polyval(C[j],x);e_.append(np.abs(q-G[I,j])[w>.9].max());b=sm5((A[I]-1.90)/.42)*sm5((3.72-A[I])/.40);G[I,j]+=b*(q-G[I,j])
    print('doors: largest move mm',round(max(e_[8:60])*1000,1));return G
def tailface(G):    # trunk face: level across, no lumps under the lamps
    from scipy.ndimage import gaussian_filter as g2
    G=G.copy();H_=g2(np.r_[G,G[:-1][::-1]],[5,1.4],mode='nearest')[:na];AA,YY=np.meshgrid(A,Y,indexing='ij');b=sm5((AA-4.75)/.3)*sm5((YY-.655)/.05)*sm5((.915-YY)/.04);return G+b*(H_-G)
def lid(G):        # the trunk's back panel: each row bends one way only, from lamp to lamp
    from scipy.ndimage import gaussian_filter1d as gf
    G=G.copy();I=np.where((A>5.0)&(A<=LN+.02))[0];u=(LN-A[I]);C=np.stack([np.polyfit(u**2,G[I,j],1) for j in range(ny)]);C=gf(C,2.2,axis=0,mode='nearest')
    for j in range(ny):
        b=sm5((Y[j]-.665)/.045)*sm5((.985-Y[j])/.05)
        if b>0:q=np.polyval(C[j],u**2);G[I,j]+=b*sm5((A[I]-4.98)/.30)*(q-G[I,j])
    return G
G=mono(lid(tailface(doors(G))))
def lip(G):        # the trunk lip comes round into the fender in one sweep
    from scipy.interpolate import RectBivariateSpline as RB
    exec(open('/tmp/work/grey/s/car.py').read().split('TZa=')[0],globals());G=G.copy();aL=A[(A>4.9)&(A<5.5)];tt=PC(_a[:,0],_a[:,1])
    for _ in range(6):
        f=RB(A,Y,G);t=tt(aL);p=at(aL);n=nrm(aL);z=p[:,1]+n[:,1]*f.ev(aL,t);tg=PC([4.9,4.94,5.02,5.10,5.18,5.26,5.34,5.42,5.5],[-2.001,-2.016,-2.040,-2.062,-2.083,-2.102,-2.121,-2.139,-2.155])(aL)
        for a_,t_,dl,nz in zip(aL,t,(tg-z)/n[:,1],n[:,1]):
            i=int(np.argmin(np.abs(A-a_)));G[i]+=dl*np.exp(-((Y-t_)/.030)**2)*.8
    return G
G=lip(G)
def above(G):      # from the top of the lamps to the lip: one hollow, no dents
    from scipy.interpolate import RectBivariateSpline as RB
    from scipy.ndimage import gaussian_filter1d as gf
    G=G.copy();tt=PC(_a[:,0],_a[:,1]);I=np.where(A>4.55)[0];f=RB(A,Y,G);aI=np.minimum(A[I],LN);t=tt(aI)
    m9=lambda v,s:gf(np.r_[v,v[::-1]],s,mode='nearest')[:len(v)]
    y0=np.full(len(I),.918);d1=m9(f.ev(aI,y0),1.5);dT=m9(f.ev(aI,t),2.0)
    for k,i in enumerate(I):
        w=sm5((A[i]-4.62)/.22);u=np.clip((Y-y0[k])/(t[k]-y0[k]),0,1.6);q=d1[k]+(dT[k]-d1[k])*np.where(u<1,u**2.3,1+2.3*(u-1));b=w*sm5((Y-.905)/.025);G[i]+=b*(q-G[i])
    return G
G=above(G)
if __name__=='__main__':
    def tops(X,ZZ):
        x,z=np.meshgrid(X,ZZ,indexing='ij');H=[]
        for s in(1,-1):o=np.c_[s*(x.ravel()+1e-4),np.full(x.size,3.),z.ravel()];H.append(3-cast(o,np.tile([0,-1.,0],(x.size,1))))
        return x,z,np.nanmean(H,0).reshape(x.shape)
    def sheet(X,ZZ,ok,la,lz,tol=.006):
        x,z,H=tops(X,ZZ);k=ok(x,z,H)&~np.isnan(H);n1,n2=x.shape;w=k.astype(float).ravel();h=np.nan_to_num(H).ravel();R=la*kron(D2(n1).T@D2(n1),identity(n2))+lz*kron(identity(n1),D2(n2).T@D2(n2))+2*np.sqrt(la*lz)*kron(D1(n1).T@D1(n1),D1(n2).T@D1(n2));S0=diags([1,-1],[0,1],shape=(1,n1));R=R+20*kron(S0.T@S0,identity(n2));b=w.copy()
        for _ in range(4):s=spsolve((diags(w)+R).tocsc(),w*h);r=(s-h);w=b/(1+(r/tol)**2)
        print('sheet fit mm: median %.1f 90%% %.1f'%tuple(np.percentile(np.abs(r[b>0])*1000,[50,90])));return s.reshape(n1,n2)
    XH=np.arange(0,.92,.03);ZH=np.arange(.90,2.21,.03);H=sheet(XH,ZH,lambda x,z,h:(h>.70)&(z>.98)&(x<.84)&~((z>1.98)&(h<.73)),12,12)
    ZK=np.arange(-2.24,-1.40,.03);K=sheet(XH,ZK,lambda x,z,h:(h>.90)&((z<-1.80)|(x>.70)&(z>-2.0))&(z>-2.17)&(x<.83),20,3)
    # the deck: flat across and nearly level, rolled only at its sides
    xk,zk=np.meshgrid(XH,ZK,indexing='ij');K=np.interp(zk,[-2.24,-2.17,-2.10,-1.95,-1.70,-1.40],[1.052,1.052,1.050,1.052,1.060,1.070])-.010*(xk/.55)**2-.075*sm5((xk-.56)/.26)**1.2
    np.savez('/tmp/work/grey/fit.npz',G=G,A=A,Y=Y,H=H,K=K)
    f=RG((A,Y),G,bounds_error=False,fill_value=None);X3=lambda a,y:(lambda p,n,q:np.stack([p[:,0]+n[:,0]*q,p[:,1]+n[:,1]*q],-1))(at(a),nrm(a),f(np.c_[a,np.clip(warp(a,y),Y[0],Y[-1])]))
    def cv(pts,a0,a1,rear=False):
        o=[]
        for x,y in pts:
            if x<=0:o.append([0,round(y,4)]);continue
            t=np.linspace(a0,a1,1400);p=X3(t,np.full(1400,y));i=np.argmin(np.abs(p[:,0]-x));a=t[i];o.append([round(float(LN-a if rear else a),4),round(float(y),4)])
        return o
    F=lambda p:cv(p,0,1.25);Rr=lambda p:cv(p,4.5,LN,True)
    sym=lambda P:P+[[-x,y] for x,y in reversed(P) if x>1e-6]
    ol=dict(grille=sym(F(GR)[1:-1]),lamp=F(LP),intake=F(IN),
      drl=[[F([(.428,.7505),(.52,.7600),(.65,.7750),(.774,.7890)]),.0205,.009,1]]+[[F([(.722+.004*k,.7020-.0265*k),(.782,.7030-.0265*k)]),.0195,.009,1] for k in range(3)],
      mods0=F([(.495,.716),(.615,.722),(.625,.7225),(.705,.729)]),vane=[[F([(.602,.548),(.566,.300)]),.022,.004]],finl=[[F([(.535,.6720),(.62,.6790),(.705,.6860)]),.007,[.62,.64,.68]],[F([(.560,.6500),(.63,.6530),(.705,.6590)]),.005,[.34,.35,.38]]],
      tl=Rr(TL),out=Rr(OU),band=Rr(BD),plate=Rr(PL),diff=Rr(DF),
      light=[[Rr([(.455,.905),(.55,.9095),(.67,.911),(.768,.920),(.793,.898),(.797,.815),(.745,.809)]),.011],[Rr([(.52,.868),(.63,.842),(.725,.815)]),.009],[Rr([(.56,.892),(.60,.856)]),.014,.014],[Rr([(.63,.892),(.67,.845)]),.014,.014],[Rr([(.70,.895),(.735,.832)]),.014,.014]],
      refl=[Rr([(.645,.548),(.790,.551)])],hatch=Rr([(0,.672),(.50,.676),(.60,.686),(.655,.712),(.678,.755),(.684,.81),(.683,.90),(.665,.978)]),pipes=Rr([(.545,.322)]))
    b0=ol['drl'][1][0]
    for k in range(3):ol['drl'][1+k][0]=[[round(b0[0][0]-.004*k,4),round(.7020-.0265*k,4)],[round(b0[1][0]-.006*k,4),round(.7030-.0265*k,4)]]
    # the edge between side and top: where the skin leans over by about 45 degrees
    T=[]
    ya=np.arange(.6,1.065,.005)
    for a in np.arange(1.05,4.75,.12):
        d=f(np.c_[np.full(len(ya),a),ya]);sl=np.gradient(d,.005);k=np.where((sl<-.95)&(ya>.74))[0];T.append((round(a,2),round(float(at(a)[1]),2),round(float(ya[k[0]]),3) if len(k) else None))
    print(T);json.dump(dict(WC=WC,WY=WY,o=ol,LN=float(LN),G=[int(round(v*1e4)) for v in np.clip(G,-.4,.2).ravel()],na=na,ny=ny,H=[int(round(v*1e4)) for v in H.ravel()],nh=H.shape,K=[int(round(v*1e4)) for v in K.ravel()],nk=K.shape,zk=float(ZK[0])),open('/tmp/work/grey/fit.json','w'));print(json.dumps(ol)[:3000]);print('hood c',np.round(H[0][::4],3),'x.6',np.round(H[20][::4],3),'deck c',np.round(K[0][::3],3),'x.75',np.round(K[25][::3],3))
