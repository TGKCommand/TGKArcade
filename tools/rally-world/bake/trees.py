import gl,cc,numpy as np,ctypes,json,time,os,cv2
from scipy.spatial import cKDTree
from scipy.ndimage import gaussian_filter,map_coordinates
from numpy.ctypeslib import ndpointer as N_
L=ctypes.CDLL('/tmp/work/bake/ras.so')
def cp(a):return a.ctypes.data_as(ctypes.c_void_p)
_T={};SNOW=bool(os.environ.get('SNOW'))
def tex(p):
    if p not in _T:
        im=cv2.imread(p,cv2.IMREAD_UNCHANGED);im=cv2.cvtColor(im,cv2.COLOR_BGRA2RGBA if im.shape[2]==4 else cv2.COLOR_BGR2RGB)
        ap=p.replace('_diff_','_alpha_')
        if ap!=p and os.path.exists(ap): a=cv2.imread(ap,0);im=np.dstack([im[...,:3],a])
        _T[p]=np.ascontiguousarray(im)
    return _T[p]
def shot(parts,R,cx,cy,sc,W,H,ss=3,deep=0):
    """R rows: screen right, screen up, toward the camera. sc: pixels per metre"""
    W2,H2=W*ss,H*ss;Z=np.full(W2*H2,-1e9,np.float32);C=np.zeros(W2*H2*4,np.uint8);NN=np.zeros(W2*H2*3,np.float32)
    for q in parts:
        p=q['pos']@R.T.astype(np.float32);P=np.empty_like(p);P[:,0]=(p[:,0]-cx)*sc*ss+W2/2;P[:,1]=H2/2-(p[:,1]-cy)*sc*ss;P[:,2]=p[:,2]
        n=np.ascontiguousarray(q['nrm']@R.T.astype(np.float32));t=tex(q['tex']);I=np.ascontiguousarray(q['idx']);V=q.get('v');P=np.ascontiguousarray(P);uv=np.ascontiguousarray(q['uv'])
        L.ras(cp(P),cp(n),cp(uv),cp(I),ctypes.c_int(len(I)),cp(t),ctypes.c_int(t.shape[1]),ctypes.c_int(t.shape[0]),ctypes.c_int(t.shape[2]),ctypes.c_int(W2),ctypes.c_int(H2),cp(Z),cp(C),cp(NN),ctypes.c_float(0),cp(V) if V is not None else None)
    C=C.reshape(H2,W2,4).astype(np.float32);A=C[...,3:]/255
    # a little depth shading: what lies far behind the front is darker
    NN=NN.reshape(H2,W2,3);lit=.80+.20*np.clip(NN[...,1:2]*.6+NN[...,2:3]*.5,0,1)
    if deep: z=np.where(Z.reshape(H2,W2)>-1e8,Z.reshape(H2,W2),np.nan);m=np.nan_to_num(z,nan=0.);w=(~np.isnan(z)).astype(np.float32);k=int(9*ss)|1;loc=cv2.blur(m.astype(np.float32),(k,k))/np.maximum(cv2.blur(w,(k,k)),1e-3);lit=lit*np.clip(1.0+np.nan_to_num(z-loc)*deep,.42,1.45)[...,None].astype(np.float32)
    base=(C[...,:3]/255)**2.2
    if SNOW:      # snow lies on what faces the sky, thicker where more of the tree is open to it
        uv_=np.asarray(R)[:,1];s_=NN[...,0]*uv_[0]+NN[...,1]*uv_[1]+NN[...,2]*uv_[2];n_=cv2.resize(np.random.default_rng(4).random((H2//9+2,W2//9+2)).astype(np.float32),(W2,H2),interpolation=cv2.INTER_LINEAR);s_=np.clip((s_*.75+n_*.75-.38)/.34,0,1)[...,None];lum=np.clip(base.mean(2,keepdims=True)*7,.35,1);base=base*(1-s_*.92)+np.array([.80,.85,.93],np.float32)*lum**.5*s_*.92
    col=base*lit*A
    a=cv2.resize(A,(W,H),interpolation=cv2.INTER_AREA);c=cv2.resize(col,(W,H),interpolation=cv2.INTER_AREA);c=c/np.maximum(a[...,None],1e-4)
    # colour runs on past the edge, so no dark fringe
    c=c*(a[...,None]>.02);w=(a>.02).astype(np.float32);cc_,ww=c.copy(),w.copy()
    for k in (3,7,15,31,63):
        b=cv2.blur(cc_*ww[...,None],(k,k));bw=cv2.blur(ww,(k,k));m=(ww<.5)&(bw>1e-4);cc_[m]=(b/np.maximum(bw[...,None],1e-6))[m];ww[m]=1
    return np.dstack([np.clip(cc_,0,1)**(1/2.2),a])
def ao_grid(tw,cell=.2):
    c=tw['c'];lo=c.min(0)-1;hi=c.max(0)+1;n=np.ceil((hi-lo)/cell).astype(int);D=np.zeros(n,np.float32);ix=((c-lo)/cell).astype(int);np.add.at(D,tuple(ix.T),tw['ar']);D=gaussian_filter(D/cell**3,.8)
    T=np.zeros_like(D);dirs=[(0,1,0,2.),(1,1,0,1),(-1,1,0,1),(0,1,1,1),(0,1,-1,1),(1,0,0,.6),(-1,0,0,.6),(0,0,1,.6),(0,0,-1,.6)];g=np.stack(np.meshgrid(*[np.arange(k) for k in n],indexing='ij')).astype(np.float32);s=0
    for d in dirs:
        v=np.array(d[:3],np.float32);v/=np.linalg.norm(v);o=np.zeros_like(D)
        for k in range(1,14): o+=map_coordinates(D,[g[i]+v[i]*k*1.0 for i in range(3)],order=1,mode='constant')
        T+=d[3]*np.exp(-o*cell*.42);s+=d[3]
    T/=s;return lambda p:map_coordinates(T,((p-lo)/cell-.5).T,order=1,mode='nearest')
def tree(P,name,isB,isT,isTr):
    t0=time.time();B=[p for p in P if isB(p['mat'])];TW=[p for p in P if isT(p['mat'])];TR=[p for p in P if isTr(p['mat'])];DD=[p for p in P if 'dead' in p['mat']]
    b=B[0];l=cc.comps(b);n=l.max()+1
    trp=np.concatenate([p['pos'] for p in TR]);H=max(trp[:,1].max(),max(q['pos'][:,1].max() for q in TW))
    ys=np.linspace(0,trp[:,1].max(),11);cen=[];rad=[]
    for k,y in enumerate(ys):
        m=np.abs(trp[:,1]-y)<(ys[1]*.35);q=trp[m] if m.sum()>8 else trp[np.argsort(np.abs(trp[:,1]-y))[:30]];c=(q[:,[0,2]].max(0)+q[:,[0,2]].min(0))/2 if k<1 else np.median(q[:,[0,2]],0);cen.append(c);rad.append(float(np.median(np.hypot(*(q[:,[0,2]]-c).T))))
    cen=np.array(cen);ax=lambda y:np.array([np.interp(y,ys,cen[:,0]),np.interp(y,ys,cen[:,1])]).T
    r=np.hypot(*(b['pos'][:,[0,2]]-ax(b['pos'][:,1])).T);rmin=np.full(n,9.);np.minimum.at(rmin,l,r);rmax=np.zeros(n);np.maximum.at(rmax,l,r)
    main=np.where((rmin<.38)&(rmax>.45))[0];lab=np.full(n,-1);lab[main]=main
    for it in range(4):
        kd=cKDTree(b['pos'][lab[l]>=0]);src=lab[l[lab[l]>=0]]
        for k in np.where(lab<0)[0]:
            q=b['pos'][l==k];d,i=kd.query(q);j=d.argmin()
            if d[j]<.12*(it+1) or it==3: lab[k]=src[i[j]]
    vl=lab[l];kd=cKDTree(b['pos'])
    for q in TW:
        c=q['pos'][q['idx']];q['c']=c.mean(1);q['ar']=np.linalg.norm(np.cross(c[:,1]-c[:,0],c[:,2]-c[:,0]),axis=1)/2;d,i=kd.query(q['c'],workers=2);q['ml']=vl[i]
    tw=dict(c=np.concatenate([q['c'] for q in TW]),ar=np.concatenate([q['ar'] for q in TW]));ao=ao_grid(tw)
    for q in B+TW+TR+DD: q['v']=np.ascontiguousarray((.30+.85*ao(q['pos'])).astype(np.float32))
    br=[]
    for m in main:
        q=b['pos'][l==m];rr=np.hypot(*(q[:,[0,2]]-ax(q[:,1])).T);a=q[rr.argmin()];tc=np.concatenate([w['c'][w['ml']==m] for w in TW]);
        if len(tc)<60: continue
        h=tc-a;dirh=h[:,[0,2]].mean(0);ln=np.linalg.norm(dirh)
        if ln<.05: continue
        dirh/=ln;al=h[:,0]*dirh[0]+h[:,2]*dirh[1];e=np.quantile(al,.985);tipm=al>np.quantile(al,.93);tip=tc[tipm].mean(0);md=tc[(al>e*.4)&(al<e*.6)];mid=md.mean(0) if len(md) else (a+tip)/2
        side=np.abs(-h[:,0]*dirh[1]+h[:,2]*dirh[0]);br.append(dict(m=int(m),a=a,mid=mid,tip=tip,e=float(e),dir=dirh,w=float(np.quantile(side,.97)),n=len(tc)))
    print(name,'H',round(float(H),1),'mains',len(main),'cards',len(br),'len',np.round(np.quantile([x['e'] for x in br],[.1,.5,.9]),2),'w',np.round(np.median([x['w'] for x in br]),2),'r0',round(rad[0],2),round(time.time()-t0,1),'s',flush=True)
    return dict(name=name,H=float(H),ys=ys,cen=cen,rad=rad,br=br,B=B,TW=TW,TR=TR,DD=DD,l=l,vl=vl,ao=ao,b=b)
def sub(t,m):
    out=[]
    b=t['b'];f=t['vl'][b['idx'][:,0]]==m;out.append(dict(b,idx=b['idx'][f],v=None))
    for w in t['TW']: out.append(dict(w,idx=w['idx'][w['ml']==m],v=None))
    return out
