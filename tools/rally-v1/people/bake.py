import numpy as np,cv2,sys,time,json
import fast_simplification as fs,xatlas
from scipy.spatial import cKDTree
def load(n):
    P=np.fromfile(n+'.pos','<f4').reshape(-1,3);U=np.fromfile(n+'.uv','<f4').reshape(-1,2);I=np.fromfile(n+'.idx','<u4').reshape(-1,3);T=cv2.imdecode(np.fromfile(n+'.img','u1'),1);T=cv2.GaussianBlur(T,(0,0),1.2)
    h,w=T.shape[:2];C=T[np.clip(U[:,1]*h,0,h-1).astype(int),np.clip(U[:,0]*w,0,w-1).astype(int)]
    # weld
    q=np.round(P*32768).astype(np.int64);key=(q[:,0]+40000)*(1<<36)+(q[:,1]+40000)*(1<<18)+(q[:,2]+40000);_,f,inv=np.unique(key,return_index=True,return_inverse=True);J=inv[I].astype(np.int32);J=J[(J[:,0]!=J[:,1])&(J[:,1]!=J[:,2])&(J[:,0]!=J[:,2])]
    return P,C,P[f],J
def bake(V,F,tree,C,S,kn=4):
    at=xatlas.Atlas();at.add_mesh(V.astype('f4'),F.astype('u4'));po=xatlas.PackOptions();po.resolution=S;po.padding=2;po.bilinear=True;at.generate(pack_options=po);vm,ix,uv=at[0];sc=np.array([at.width,at.height])/max(at.width,at.height);uv=uv*sc
    v=V[vm];pos=np.zeros((S,S,3),'f4');ms=np.zeros((S,S),bool)
    for t in ix:
        a,b,c=uv[t]*S-.5;x0,y0=np.floor(np.minimum(np.minimum(a,b),c)-1).astype(int);x1,y1=np.ceil(np.maximum(np.maximum(a,b),c)+1).astype(int);x0=max(x0,0);y0=max(y0,0);x1=min(x1,S-1);y1=min(y1,S-1)
        d=(b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1])
        if abs(d)<1e-9 or x1<x0 or y1<y0:continue
        X,Y=np.meshgrid(np.arange(x0,x1+1),np.arange(y0,y1+1));w1=((X-a[0])*(c[1]-a[1])-(c[0]-a[0])*(Y-a[1]))/d;w2=((b[0]-a[0])*(Y-a[1])-(X-a[0])*(b[1]-a[1]))/d;w0=1-w1-w2;m=(w0>-.02)&(w1>-.02)&(w2>-.02)
        if not m.any():continue
        p=w0[m][:,None]*v[t[0]]+w1[m][:,None]*v[t[1]]+w2[m][:,None]*v[t[2]];pos[Y[m],X[m]]=p;ms[Y[m],X[m]]=True
    d,k=tree.query(pos[ms],k=kn,workers=2);w=1/(d+(1e-4 if kn<9 else 4e-3));w/=w.sum(1,keepdims=True);im=np.zeros((S,S,3),'f4');im[ms]=(C[k]*w[...,None]).sum(1)
    return v,ix,uv,im,ms,pos
def dilate(im,ms,n=8):
    im=im.copy();m=ms.copy()
    for _ in range(n):
        k=np.ones((3,3),'f4');s=cv2.filter2D(np.where(m[...,None],im,0).astype('f4'),-1,k,borderType=cv2.BORDER_CONSTANT);c=cv2.filter2D(m.astype('f4'),-1,k,borderType=cv2.BORDER_CONSTANT);nw=(~m)&(c>0);
        if s.ndim==2:s=s[...,None]
        im[nw]=(s[nw]/c[nw][:,None]);m|=nw
    im[~m]=im[m].mean(0);return im
def mask(n,im,pos,ms):
    hsv=cv2.cvtColor(im.clip(0,255).astype('u1'),cv2.COLOR_BGR2HSV).astype(int);H,S,V=hsv[...,0],hsv[...,1],hsv[...,2];y=pos[...,1]+.49;b=np.zeros(im.shape,'f4')
    if n=='female':J=((H<8)|(H>172))&(S>120)&(y>.45)&(y<.815);T=(y<.50)&(y>.075)&(S<70)
    elif n=='man':J=(H>18)&(H<34)&(S>130)&(y>.30);T=(y<.47)&(y>.14)&(S<95)&(pos[...,0]>.02)&(V<105)
    elif n=='photo':J=(H>22)&(H<52)&(S>45)&(y>.28)&(V<150);T=(y<.36)&(y>.06)&(S<95)
    elif n=='hiker':J=(y>.47)&(y<.80)&(V<95)&(S<130);T=(H>95)&(H<125)&(S>50)&(y<.52)&(y>.07)
    else:return b
    J=J&ms;T=T&ms&~J;b[...,2]=J*255;b[...,1]=T*255;return cv2.GaussianBlur(b,(0,0),.8)
if __name__=='__main__':
    cfg={'hiker':(3000,512,520,192),'female':(3200,512,600,192),'man':(4200,512,760,192),'photo':(4200,512,760,192),'crowd':(20000,1280,3600,512)}
    for n in sys.argv[1:] or cfg:
        t=time.time();P,C,W,J=load(n);tree=cKDTree(P);out={}
        for lod,(tri,S) in enumerate([cfg[n][:2],cfg[n][2:]]):
            if lod==0:V0,F0=fs.simplify(W,J,target_count=60000 if n!='crowd' else 200000,agg=5)
            V,F=fs.simplify(V0,F0,target_count=tri,agg=7)
            v,ix,uv,im,ms,pos=bake(V,F,tree,C.astype('f4'),S,4 if lod==0 else 40);np.savez(f'{n}_{lod}.npz',v=v,ix=ix,uv=uv);m=mask(n,im,pos,ms);cv2.imwrite(f'{n}_{lod}.png',dilate(im,ms).clip(0,255).astype('u1'));cv2.imwrite(f'{n}_{lod}_m.png',dilate(m,ms).clip(0,255).astype('u1'));print(n,lod,'tris',len(ix),'verts',len(v),'%.0fs'%(time.time()-t),flush=True)
