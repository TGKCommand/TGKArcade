import numpy as np,ctypes,cv2,sys
L=ctypes.CDLL('/tmp/work/rsq8/s/ras.so');P=ctypes.c_void_p
TX=cv2.imread('/tmp/work/rsq8/tex0.jpeg')
def nrm(V,T):
    n=np.zeros_like(V);f=np.cross(V[T[:,1]]-V[T[:,0]],V[T[:,2]]-V[T[:,0]])
    for k in range(3):np.add.at(n,T[:,k],f)
    return n/np.maximum(1e-12,np.linalg.norm(n,axis=1))[:,None]
def view(V,T,U,ax,box,ppm,clay=0):
    # ax: side(+x), sidel, front(+z), rear(-z), top
    u,v,w={'side':(-V[:,2],V[:,1],V[:,0]),'sidel':(V[:,2],V[:,1],-V[:,0]),'front':(-V[:,0]*-1,V[:,1],V[:,2]),'rear':(-V[:,0],V[:,1],-V[:,2]),'top':(V[:,0],V[:,2],V[:,1])}[ax]
    x0,x1,y0,y1=box;W=int((x1-x0)*ppm);H=int((y1-y0)*ppm);A=np.ascontiguousarray(np.c_[(u-x0)*ppm,(y1-v)*ppm,w].astype(float));Z=np.full(W*H,-1e9);O=np.zeros((W*H,3));NO=np.zeros((W*H,3));N=nrm(V,T);TT=np.ascontiguousarray(T.astype(np.int64));UU=np.ascontiguousarray(U)
    c=lambda a:a.ctypes.data_as(P);L.ras(c(A),c(UU),c(N),c(TT),ctypes.c_long(len(TT)),c(TX),TX.shape[1],TX.shape[0],W,H,c(Z),c(O),c(NO))
    im=(O.reshape(H,W,3)/255)**.7*255;n=NO.reshape(H,W,3)
    if clay:s=.35+.45*np.clip(n@np.array([.35,.75,.55]),0,1)+.2*np.abs(n@{'side':[1,0,0],'sidel':[-1,0,0],'front':[0,0,1],'rear':[0,0,-1],'top':[0,1,0]}[ax]);im=np.repeat((s*230)[:,:,None],3,2)
    im[Z.reshape(H,W)<-1e8]=(60,40,30);im=np.ascontiguousarray(im.clip(0,255).astype('u1'))
    for g in np.arange(np.ceil(x0*10)/10,x1,.1):
        q=int((g-x0)*ppm);big=abs(g*2-round(g*2))<1e-6;cv2.line(im,(q,0),(q,H),(0,200,255) if big else (90,130,90),1)
        if ppm>=250 or big:cv2.putText(im,('%.1f'%(-g if ax=='side' else g if ax!='rear' else -g)),(q+2,H-4),0,.42,(0,255,255),1)
    for g in np.arange(np.ceil(y0*10)/10,y1,.1):
        q=int((y1-g)*ppm);cv2.line(im,(0,q),(W,q),(90,130,90),1);cv2.putText(im,'%.1f'%g,(2,q-2),0,.42,(0,255,255),1)
    return im,Z.reshape(H,W)
def car(n):D=np.load(f'/tmp/work/rsq8/{n}.npz');return D['Y'],D['T'],D['U']
