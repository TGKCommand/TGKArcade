from mold import *
from scipy.ndimage import gaussian_filter as g2
O='/tmp/work/rs7/'
def tops(X,ZZ):
    x,z=np.meshgrid(X,ZZ,indexing='ij');H=[]
    for s in(1,-1):o=np.c_[s*(x.ravel()+1e-4),np.full(x.size,3.),z.ravel()];H.append(3-cast(o,np.tile([0,-1.,0],(x.size,1))))
    return np.nanmean(H,0).reshape(x.shape)
X=np.arange(0,1.05,.01);Z=np.arange(1.0,2.5,.01);H=tops(X,Z);np.save(O+'hraw.npy',H)
f=g2(np.nan_to_num(H,nan=.8),(.7,2.2));k=2;c=np.zeros_like(f);c[k:-k]=(f[2*k:]-2*f[k:-k]+f[:-2*k])/(.02)
f=g2(np.nan_to_num(H,nan=.8),(2.2,.7));c2=np.zeros_like(f);c2[:,k:-k]=(f[:,2*k:]-2*f[:,k:-k]+f[:,:-2*k])/(.02)
def im(c):
    v=(np.clip(c/.35,-1,1)*127+128).astype('u1')[:,::-1];v=cv2.applyColorMap(cv2.resize(v,(950,700)),cv2.COLORMAP_JET)
    for i in range(0,10):y=int(i*.1/1.05*700);cv2.line(v,(0,y),(950,y),(255,)*3,1);cv2.putText(v,'x%.1f'%(i*.1),(2,y+14),0,.45,(255,)*3)
    for i in range(0,8):x=int(950-i*.2/1.5*950);cv2.line(v,(x,0),(x,700),(255,)*3,1);cv2.putText(v,'z%.1f'%(1+.2*i),(x-45,690),0,.45,(255,)*3)
    return v
cv2.imwrite(O+'hc.jpg',np.hstack([im(c),im(c2)]))

Zk=np.arange(-2.56,-1.2,.01);np.save(O+'kraw.npy',tops(X,Zk))
