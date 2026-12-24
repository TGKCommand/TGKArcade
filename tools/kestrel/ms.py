import sys;sys.path.insert(0,'/tmp/work/ttrs/s')
from view import *
from scipy.interpolate import PchipInterpolator as PC
XS=1.0;ZF,ZR=1.08,-1.18
def zmap(z):
    g=np.linspace(-2.6,2.6,2601);sl=lambda t:.5+.5*np.tanh(t/.18)
    mid=(2.54)/(ZF-ZR);s=mid*sl(ZF-.12-g)*sl(g-ZR-.12)+.90*(1-sl(ZF-.12-g))+.90*(1-sl(g-ZR-.12))
    c=np.r_[0,np.cumsum((s[1:]+s[:-1])/2*(g[1]-g[0]))];f=lambda q:np.interp(q,g,c);k=2.54/(f(ZF)-f(ZR));return (f(z)-f(ZF))*k+1.27
def tt():
    Y,T,U=car('tt');V=Y*(4.35/np.ptp(Y[:,2]))*[-1,1,-1];V[:,1]-=V[:,1].min();V[:,2]-=(V[:,2].max()+V[:,2].min())/2;V=V.copy();V[:,2]=zmap(V[:,2]);V[:,0]*=XS;return V,T,U
V,T,U=tt();T0=T
c=V[T].mean(1)
wing=(c[:,2]<-1.47)&(c[:,1]>.935+np.clip(c[:,2]+1.62,0,.2)*.55)
T=T[~wing]
if __name__=='__main__':
    print('z',V[:,2].min(),V[:,2].max(),'x',V[:,0].min(),V[:,0].max())
    for y in((.3,.36),(.45,.5),(.6,.65),(.7,.74),(.78,.82),(.86,.89),(.92,.94),(1.0,1.03),(1.1,1.12)):
        m=(V[:,1]>y[0])&(V[:,1]<y[1]);o=[]
        for q in np.arange(-2.2,2.25,.1):
            k=m&(np.abs(V[:,2]-q)<.015);r=V[k,0];o.append('%.1f:%.3f/%.3f'%(q,r.max(),-r.min()) if k.any() else '%.1f:-'%q)
        print(y,' '.join(o))
    o='/tmp/work/ttrs/'
    for ax,b in(('side',(-2.3,2.3,-.02,1.42)),('front',(-1.1,1.1,-.02,1.42)),('rear',(-1.1,1.1,-.02,1.42)),('top',(-1.1,1.1,-2.3,2.3))):
        for cl in(0,1):cv2.imwrite(o+f'w_{ax}{cl}.jpg',view(V,T,U,ax,b,330 if ax in('side','top') else 600,cl)[0])
    t=[cv2.rotate(cv2.imread(o+f'w_top{c}.jpg'),cv2.ROTATE_90_CLOCKWISE) for c in(0,1)]
    cv2.imwrite(o+'w1.jpg',np.vstack([cv2.imread(o+'w_side0.jpg'),cv2.imread(o+'w_side1.jpg')]+t))
