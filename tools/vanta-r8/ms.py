import sys;sys.path.insert(0,'/tmp/work/r8n/s')
from view import *
from scipy.interpolate import PchipInterpolator as PC
XS=.885;YS=.895;PITCH=0;ZF,ZR=1.04,-1.36;WZ=1.33
def zmap(z):
    g=np.linspace(-3,3,3001);sl=lambda t:.5+.5*np.tanh(t/.18);mid=2*WZ/(ZF-ZR);s=mid*sl(ZF-.12-g)*sl(g-ZR-.12)+.84*(1-sl(ZF-.12-g))+.90*(1-sl(g-ZR-.12))
    c=np.r_[0,np.cumsum((s[1:]+s[:-1])/2*(g[1]-g[0]))];f=lambda q:np.interp(q,g,c);k=2*WZ/(f(ZF)-f(ZR));return (f(z)-f(ZF))*k+WZ
def tt():
    Y,T,U=car('c0');Y=Y*[-1,1,-1];V=Y*(4.5/np.ptp(Y[:,2]))*[1,1,1];V[:,1]-=V[:,1].min();V[:,2]-=(V[:,2].max()+V[:,2].min())/2;V=V.copy();V[:,2]=zmap(V[:,2]);V[:,0]*=XS;V[:,1]*=YS;V[:,1]-=(V[:,2]+WZ)*PITCH;V[:,0]-=.005+.0045*V[:,2];V[:,1]+=.013*V[:,0];return V,T,U
V,T,U=tt();T0=T
c=V[T].mean(1)
T=T[~((c[:,2]<-1.60)&(c[:,1]>1.60)&(np.abs(c[:,0])>.50))] if 0 else T
if __name__=='__main__':
    print('z',V[:,2].min(),V[:,2].max(),'x',V[:,0].min(),V[:,0].max())
    for y in((.44,.48),(.56,.60),(.66,.70),(.76,.79),(.86,.89),(.91,.94),(.96,.98),(1.0,1.02),(1.05,1.07),(1.2,1.22)):
        m=(V[:,1]>y[0])&(V[:,1]<y[1]);o=[]
        for q in np.arange(-2.5,2.55,.1):
            k=m&(np.abs(V[:,2]-q)<.015);r=V[k,0];o.append('%.1f:%.3f/%.3f'%(q,r.max(),-r.min()) if k.any() else '%.1f:-'%q)
        print(y,' '.join(o))
    o='/tmp/work/r8n/'
    for ax,b in(('side',(-2.65,2.65,-.02,1.85)),('front',(-1.15,1.15,.1,1.82)),('rear',(-1.15,1.15,.1,1.82)),('top',(-1.15,1.15,-2.65,2.65))):
        for cl in(0,1):cv2.imwrite(o+f'w_{ax}{cl}.jpg',view(V,T,U,ax,b,330 if ax in('side','top') else 700,cl)[0])
    t=[cv2.rotate(cv2.imread(o+f'w_top{c}.jpg'),cv2.ROTATE_90_CLOCKWISE) for c in(0,1)]
    cv2.imwrite(o+'w1.jpg',np.vstack([cv2.imread(o+'w_side0.jpg'),cv2.imread(o+'w_side1.jpg')]+t))
