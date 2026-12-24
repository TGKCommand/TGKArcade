from ms import *
import ctypes
R=ctypes.CDLL('/tmp/work/rsq8/s/rc.so')
def cast(o,d):
    o=np.ascontiguousarray(o,float);d=np.ascontiguousarray(d,float);b=np.zeros(len(o));VV=np.ascontiguousarray(V);TT=np.ascontiguousarray(T.astype(np.int64));p=lambda a:a.ctypes.data_as(ctypes.c_void_p);R.cast(p(VV),p(TT),ctypes.c_long(len(TT)),p(o),p(d),ctypes.c_long(len(o)),p(b));b[b>1e8]=np.nan;return b
W=[[-1.78,.995],[-1.48,1.018],[-1.0,1.006],[-.4,.998],[.35,.998],[.95,1.004],[1.42,1.018],[1.70,1.012]]
zc,b,n,zcR,bR,nR=1.70,.74,2.8,-1.78,.66,2.9
w=PC(*np.array(W).T,extrapolate=False);wf=lambda z:w(np.clip(z,-1.78,1.70))
pl=[]
for i in range(161):q=i/160*np.pi/2;pl.append((wf(zc)*np.sin(q)**(2/n),zc+b*max(0,np.cos(q))**(2/n)))
for i in range(1,201):z=zc+(zcR-zc)*i/200;pl.append((wf(z),z))
for i in range(1,161):q=i/160*np.pi/2;pl.append((wf(zcR)*max(0,np.cos(q))**(2/nR),zcR-bR*np.sin(q)**(2/nR)))
pl=np.array(pl,float);s=np.r_[0,np.cumsum(np.hypot(*np.diff(pl,axis=0).T))];LN=s[-1]
def at(a):
    a=np.asarray(a,float);sg=np.where(a<0,-1,1);sg=np.where(np.abs(a)>LN,-sg,sg);a=np.abs(a);a=np.where(a>LN,2*LN-a,a);return np.stack([sg*np.interp(a,s,pl[:,0]),np.interp(a,s,pl[:,1])],-1)
def nrm(a):p=at(a-.03);q=at(a+.03);d=q-p;l=np.hypot(d[...,0],d[...,1]);return np.stack([-d[...,1]/l,d[...,0]/l],-1)
def aOfZ(z):i=np.argmax(pl[:,1]<=z);return s[i]
if __name__=='__main__':
    A=np.linspace(0,LN,int(round(LN/.015))+1);Y=np.arange(.22,1.36,.01);aa,yy=np.meshgrid(A,Y,indexing='ij');D=[]
    for sg in(1,-1):
        p=at(aa.ravel());N=nrm(aa.ravel());N[aa.ravel()<1e-6]=[0,1];N[aa.ravel()>LN-1e-6]=[0,-1];k=np.array([sg,1]);p=p*k;N=N*k;o=np.c_[p[:,0]+N[:,0]*.5,yy.ravel(),p[:,1]+N[:,1]*.5];h=cast(o,np.c_[-N[:,0],0*N[:,0],-N[:,1]]);D.append((.5-h).reshape(aa.shape))
    np.savez('/tmp/work/rsq8/mraw.npz',A=A,Y=Y,L=D[1],R=D[0],LN=LN);d=np.nanmean(D,axis=0);print('LN',LN,'asym mm',1000*np.nanmedian(np.abs(D[0]-D[1])))
    z=np.nan_to_num(d,nan=-.3);im=((np.clip(z,-.12,.08)+.12)/.2*255).astype('u1').T[::-1];im=cv2.applyColorMap(cv2.resize(im,None,fx=5,fy=7,interpolation=0),cv2.COLORMAP_TURBO);H=im.shape[0]
    for v in np.arange(0,LN,.25):x=int(v/.015*5);cv2.line(im,(x,0),(x,H),(255,255,255),1);cv2.putText(im,'%.2f'%v,(x+2,12),0,.4,(255,255,255));cv2.putText(im,'z%.2f'%at(v)[1],(x+2,H-4),0,.38,(255,255,255))
    for v in np.arange(.3,1.35,.1):j=int((v-.22)/.01*7);cv2.line(im,(0,H-j),(im.shape[1],H-j),(200,200,200),1);cv2.putText(im,'%.1f'%v,(2,H-j-2),0,.4,(255,255,255))
    cv2.imwrite('/tmp/work/rsq8/m.jpg',im)
