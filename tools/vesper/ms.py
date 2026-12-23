import sys;sys.path.insert(0,'/tmp/work/grey/s')
from cars import *
from scipy.optimize import least_squares
from scipy.interpolate import PchipInterpolator as PC
XS=1.095
V,T,U=two();V=V*[XS,1,1]
c=V[T].mean(1);mir=(np.abs(c[:,0])>.80)&(c[:,1]>.915)&(c[:,2]>.36)&(c[:,2]<.72)
T=T[~mir]
def sil(y0,y1):
    # half width against z, both sides averaged
    z=np.arange(-2.27,2.19,.02);o=[]
    m=(V[:,1]>y0)&(V[:,1]<y1)
    for q in z:
        k=m&(np.abs(V[:,2]-q)<.012);r=k&(V[:,0]>0);l=k&(V[:,0]<0);o.append((V[r,0].max() if r.any() else np.nan,-V[l,0].min() if l.any() else np.nan))
    return z,np.array(o)
if __name__=='__main__':
    z,o=sil(.40,.86)
    for y in((.17,.22),(.3,.4),(.45,.55),(.6,.7),(.76,.84),(.9,.95),(1.0,1.03)):
        z,o=sil(*y);print(y,' '.join('%.1f:%.3f/%.3f'%(a,b,c) for a,(b,c) in zip(z[::10],o[::10])))
    for y in(.2,.3,.45,.6,.65,.75,.85,.95,1.02):
        k=np.abs(V[:,1]-y)<.012;f=[];
        for x in(0,.2,.4,.5,.6,.7,.8,.85):
            q=k&(np.abs(np.abs(V[:,0])-x)<.015);f.append('%.2f:%.3f/%.3f'%(x,V[q,2].max(),V[q,2].min()) if q.any() else '-')
        print(y,' '.join(f))
