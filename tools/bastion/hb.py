import numpy as np
def solve(P,TZ,TY,wb,zk,sr,cr,l1,l2,r,m,z0,x0,z1,x1):
    P=np.array(P);pf=lambda z:np.interp(z,P[:,0],P[:,1]);bl=lambda z:np.interp(z,TZ,TY);o=[]
    for z in np.linspace(z0,z1,6):
        X=np.interp(-z,[-z0,-z1],[x0,x1]);E2=r
        for _ in range(40):
            E0=X+E2+m;q=(E0/wb)**2;y=pf(z-sr*q)-cr*q;E2=max(.006,min(r,.75*(y-bl(z))+.004))
        h=max(-.05,y-bl(z));o.append([round(float(z),3),round(float(E0+l1*h+l2*h*abs(h)),4)]);print(z,'y%.3f E0 %.3f E2 %.3f hb %.4f'%(y,E0,E2,o[-1][1]))
    return o
if __name__=='__main__':
    exec(open('/tmp/work/rsq8/s/car.py').read());solve(P,TZ,TY,.86,-.2,.10,.055,.33,.36,.06,.06,-1.84,.60,-2.24,.665)
