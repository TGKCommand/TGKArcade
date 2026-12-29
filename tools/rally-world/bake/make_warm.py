import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
# broadleaf trees, bushes and aloes: far pictures as for the conifers; close by, the real trunk and limbs simplified, with clumps of leaves pictured from the scan. usage: make_warm.py <originals> <out>
import trees as TM
from trees import *
import bpy,pickle
SRC,OUT=sys.argv[1],sys.argv[2]
def P_(n):return f'{SRC}/{n}/1k/{n}_1k.gltf'
def cut(p):
    if p in TM._T:return
    im=cv2.cvtColor(cv2.imread(p),cv2.COLOR_BGR2RGB)
    if (im.max(2)<26).mean()>.12: a=np.clip((im.max(2).astype(int)-26)*12,0,255).astype(np.uint8);TM._T[p]=np.ascontiguousarray(np.dstack([im,a]))
    else: TM._T[p]=np.ascontiguousarray(im)
# name, which mesh, scale to height (m), limbs (share of small branches kept as limbs), clumps
SET=[('island_tree_01',0,7.5,46),('island_tree_02',0,6.2,40),('island_tree_03',0,5.4,46),('jacaranda_tree',0,13.0,70),('tree_small_02',0,8.0,44),('searsia_burchellii',0,3.6,34),('searsia_burchellii',1,2.7,26),('searsia_lucida',0,2.4,22),('quiver_tree_01',0,4.2,14),('quiver_tree_02',0,3.0,12)]
IW,IH,NV=256,512,3;imp=np.zeros((4*IH,8*IW,4),np.float32);A=np.zeros((2048,2048,4),np.float32);out=[];it=0;ct=0
def dec(p,nt):
    v,inv=np.unique(np.round(p['pos'],4),axis=0,return_inverse=True);I=inv.ravel()[p['idx']];ok=(I[:,0]!=I[:,1])&(I[:,1]!=I[:,2])&(I[:,0]!=I[:,2]);I=I[ok];uu=p['uv'][p['idx'][ok].ravel()]
    me=bpy.data.meshes.new('m');me.from_pydata(v.tolist(),[],I.tolist());ul=me.uv_layers.new(name='u');n=min(len(ul.data),len(uu));ul.data.foreach_set('uv',np.resize(uu,(len(ul.data),2)).ravel());ob=bpy.data.objects.new('o',me);bpy.context.collection.objects.link(ob);m=ob.modifiers.new('d','DECIMATE');m.ratio=min(1,nt/len(I));m.use_collapse_triangulate=True;e=ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh();e.calc_loop_triangles()
    vs=np.array([x.co[:] for x in e.vertices],np.float32);nn=np.array([x.normal[:] for x in e.vertices],np.float32);u2=e.uv_layers[0].data;V=[];T=[];seen={}
    for t in e.loop_triangles:
        for li,vi in zip(t.loops,t.vertices):
            q=u2[li].uv;k=(vi,round(q[0],2),round(q[1],2))
            if k not in seen: seen[k]=len(V);V.append((*vs[vi],*nn[vi],q[0]%1.0001,q[1]%1.0001))
            T.append(seen[k])
    bpy.data.objects.remove(ob);return np.array(V,np.float32).reshape(-1,8),np.array(T,np.int64)
for n,mi,H,nc in SET:
    t0=time.time();P=gl.load(P_(n));ms=[]
    for p in P:
        if p['mesh'] not in ms: ms.append(p['mesh'])
    P=[p for p in P if p['mesh']==ms[mi]]
    for p in P: cut(p['tex'])
    lo=min(p['pos'][:,1].min() for p in P);hi=max(p['pos'][:,1].max() for p in P);base=np.concatenate([p['pos'] for p in P]);b0=base[base[:,1]<lo+.06*(hi-lo)];c0=np.median(b0,0);k=H/(hi-lo)
    for p in P: p['pos']=((p['pos']-np.array([c0[0],lo,c0[2]],np.float32))*k).astype(np.float32)
    leaf=[p for p in P if 'leav' in p['mat'] or 'leaf' in p['mat'] or 'twig' in p['mat']];wood=[p for p in P if p not in leaf]
    if not leaf: # aloe in one piece: what is high and green counts as leaf
        p=wood[0];y=p['pos'][p['idx']].mean(1)[:,1];leaf=[dict(p,idx=p['idx'][y>H*.62])];wood=[dict(p,idx=p['idx'][y<=H*.70])]
    for q in leaf: c=q['pos'][q['idx']];q['c']=c.mean(1);q['ar']=np.linalg.norm(np.cross(c[:,1]-c[:,0],c[:,2]-c[:,0]),axis=1)/2
    C_=np.concatenate([q['c'] for q in leaf]);ar=np.concatenate([q['ar'] for q in leaf]);ao=ao_grid(dict(c=C_,ar=ar),cell=max(.12,H/45))
    for q in P: q['v']=np.ascontiguousarray((.36+.80*ao(q['pos'])).astype(np.float32))
    for q in leaf+wood: q['v']=np.ascontiguousarray((.36+.80*ao(q['pos'])).astype(np.float32))
    pp=np.concatenate([p['pos'][::9] for p in P]);R0=float(np.quantile(np.hypot(pp[:,0],pp[:,2]),.9995))*1.03;hh=H*1.02;views=[]
    for v in range(NV):
        a=v*np.pi*2/NV;Rm=np.array([[np.cos(a),0,-np.sin(a)],[0,1,0],[np.sin(a),0,np.cos(a)]]);sc=IH/(hh+.15);x=shot(P,Rm,0,hh/2-.05,sc,int(np.ceil(2*R0*sc)),IH,3,.9);r,c=divmod(it,8);imp[r*IH:(r+1)*IH,c*IW:(c+1)*IW]=cv2.resize(x.astype(np.float32),(IW,IH),interpolation=cv2.INTER_AREA);views.append(it);it+=1
    # clumps of leaves
    rng=np.random.default_rng(3);S_=C_[rng.choice(len(C_),min(len(C_),9000),p=ar/ar.sum(),replace=len(C_)<9000)];_,lab,cen=cv2.kmeans(S_.astype(np.float32),nc,None,(3,20,.01),2,cv2.KMEANS_PP_CENTERS);kd=cKDTree(cen);sz=[];
    for j in range(nc): d=S_[lab.ravel()==j]-cen[j];sz.append(np.quantile(np.linalg.norm(d,axis=1),.92) if len(d)>3 else .1)
    sz=np.array(sz);cnt=np.bincount(lab.ravel(),minlength=nc);pick=np.argsort(-cnt)[[1,min(5,nc-1)]];tiles=[]
    TS=256;V=[];T=[];AC=[]
    for j in pick:
        c=cen[j];s=sz[j]*1.12;parts=[]
        for q in leaf: m=np.linalg.norm(q['c']-c,axis=1)<s*1.02;parts.append(dict(q,idx=q['idx'][m],v=None))
        out_=c-np.array([0,H*.45,0]);out_[1]*=.4;out_/=np.linalg.norm(out_)+1e-6;up=np.array([0,1.,0]);rt=np.cross(up,out_);rt/=np.linalg.norm(rt)+1e-6;U=np.cross(out_,rt);x=shot([q for q in parts if len(q['idx'])],np.array([rt,U,out_]),c@rt,c@U,TS/(2*s),TS,TS,3,6.);x[...,3]=np.clip((x[...,3]-.2)/.45,0,1);yy,xx=np.mgrid[0:TS,0:TS]/(TS-1)*2-1;x[...,3]*=np.clip((1.02-np.hypot(xx,yy))*9,0,1);r,cc_=divmod(ct,8);A[r*TS:(r+1)*TS,cc_*TS:(cc_+1)*TS]=x;tiles.append((cc_,r));ct+=1
    vv=[];ti=[]
    for j in range(nc):
        c=cen[j];s=sz[j]*1.18;o=c-np.array([0,H*.45,0]);o[1]*=.5;o/=np.linalg.norm(o)+1e-6;rt=np.cross([0,1.,0],o);rt/=np.linalg.norm(rt)+1e-6;U=np.cross(o,rt);tl=tiles[j%2];k0=float(ao(c[None])[0])
        for q,(a_,b_) in enumerate(((rt,U),(o,U),(rt,o))):
            if q==2 and j%2: continue
            fl=1 if rng.random()<.5 else -1;w0=len(vv)
            for sx,sy in ((-1,-1),(1,-1),(1,1),(-1,1)):
                p=c+a_*sx*s+b_*sy*s;nr=o*.8+np.array([0,.45,0])+(a_*sx+b_*sy)*.35;nr/=np.linalg.norm(nr);vv.append((*p,*nr,(tl[0]+.5+.49*sx*fl)*TS/2048,(tl[1]+.5-.49*sy)*TS/2048,.42+.72*k0*(1+.12*sy),.03+.02*c[1]/H))
            ti+=[w0,w0+1,w0+2,w0,w0+2,w0+3]
    # limbs
    wt=[]
    for q in wood:
        big=q
        if len(q['idx'])>60000 or 'branch' in q['mat']:
            l=cc.comps(q,3);b=np.bincount(l);ext=np.zeros(len(b));mn=np.full((len(b),3),1e9);mx=-mn;np.minimum.at(mn,l,q['pos']);np.maximum.at(mx,l,q['pos']);ext=np.linalg.norm(mx-mn,axis=1);keep=np.argsort(-ext)[:60];f=np.isin(l[q['idx'][:,0]],keep);big=dict(q,idx=q['idx'][f])
        if len(big['idx'])<8: continue
        a,b=dec(big,260 if 'branch' in q['mat'] else 300)
        if len(b)<=4500: wt.append((a,b,q['tex']))      # (thousands of loose twigs cannot be simplified: the clumps stand for them)
    for a,b,tx in wt:
        r,c=4+ (len(out)//4)%4,len(out)%4;im=cv2.cvtColor(cv2.imread(tx),cv2.COLOR_BGR2RGB).astype(np.float32)/255
        k9=f'{n}';bx=TM.__dict__.setdefault('_bt',{})
        if tx not in bx: i=len(bx);bx[tx]=(i%8,5+i//8);A[(5+i//8)*256:(6+i//8)*256,(i%8)*256:(i%8+1)*256]=np.dstack([cv2.resize(im,(256,256),interpolation=cv2.INTER_AREA),np.ones((256,256),np.float32)])
        bc,br=bx[tx];w0=len(vv);kk=ao(a[:,:3])
        for j in range(len(a)): vv.append((*a[j,:6],(bc+.01+.98*min(1,a[j,6]))/8,(br+.01+.98*min(1,a[j,7]))/8,.45+.6*float(kk[j]),0.))
        ti+=(b+w0).tolist()
    vv=np.array(vv,np.float32);wp=np.concatenate([p['pos'] for p in wood]);wm=(wp[:,1]>H*.05)&(wp[:,1]<H*.14);r1=float(np.median(np.hypot(wp[wm][:,0],wp[wm][:,2]))) if wm.sum()>5 else .1;out.append(dict(name=n+str(mi),H=round(hh,2),R=round(R0,2),views=views,r1=round(r1,3),v=vv,x=np.array(ti,np.int64)));print(n,mi,'R',round(R0,2),'tris',len(ti)//3,'verts',len(vv),'trunk',round(r1,2),round(time.time()-t0,1),'s',flush=True);del P
pickle.dump(dict(trees=out,imp=(np.clip(imp,0,1)*255+.5).astype(np.uint8),near=(np.clip(A,0,1)*255+.5).astype(np.uint8)),open(OUT+'/warm.pkl','wb'));print('ok',it,ct)
