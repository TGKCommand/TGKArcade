from mold import *
from scipy.ndimage import gaussian_filter as g2
O='/tmp/work/rs6/'
Z0=np.load(O+'mraw.npz');A0,Y0=Z0['A'],Z0['Y'];d0=np.nanmean([Z0['L'],Z0['R']],0);bad=np.abs(Z0['L']-Z0['R'])>.03;ok=~np.isnan(d0)&(d0>-.30)&(d0<.14)&~bad
print(A0[1]-A0[0],Y0[1]-Y0[0],d0.shape)
d=np.where(ok,d0,np.nan);w=(~np.isnan(d)).astype(float);sa=.03/(A0[1]-A0[0]);sy=.006/(Y0[1]-Y0[0])
f=g2(np.nan_to_num(d)*w,(sa,sy))/np.maximum(g2(w,(sa,sy)),1e-3);f[w<.5]=np.nan
np.save(O+'ds.npy',f)
hy=Y0[1]-Y0[0];ha=A0[1]-A0[0];k=int(round(.012/hy));c=np.full_like(f,np.nan);c[:,k:-k]=(f[:,2*k:]-2*f[:,k:-k]+f[:,:-2*k])/(k*hy)
k2=int(round(.03/ha));c2=np.full_like(f,np.nan);c2[k2:-k2]=(f[2*k2:]-2*f[k2:-k2]+f[:-2*k2])/(k2*ha)
def im(c,s):
    v=(np.clip(np.nan_to_num(c)/s,-1,1)*127+128).astype('u1').T[::-1];v=cv2.resize(v,(1900,620),interpolation=1);v=cv2.applyColorMap(v,cv2.COLORMAP_JET)
    for a in np.arange(0,LN,.5):x=int((a-A0[0])/(A0[-1]-A0[0])*1900);cv2.line(v,(x,0),(x,620),(255,255,255),1);cv2.putText(v,f'{a:.1f}',(x+2,612),0,.45,(255,255,255),1)
    for y in np.arange(.2,1.2,.1):q=int(620-(y-Y0[0])/(Y0[-1]-Y0[0])*620);cv2.line(v,(0,q),(1900,q),(200,200,200),1);cv2.putText(v,f'{y:.1f}',(2,q-2),0,.45,(255,255,255),1)
    return v
cv2.imwrite(O+'cr.jpg',np.vstack([im(c,.5),im(c2,.35)]))
