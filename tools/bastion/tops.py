import sys;sys.path.insert(0,'/tmp/work/rsq8/s')
from mold import *
def top(x,z):
    x=np.atleast_1d(x).astype(float);h=[]
    for s in(1,-1):h.append(3-cast(np.c_[s*(x+1e-4),np.full(len(x),3.),np.broadcast_to(z,x.shape)],np.tile([0,-1.,0],(len(x),1))))
    return np.nanmean(h,0)
X=np.array([0,.2,.4,.5,.6,.7,.75,.8,.85,.9,.94,.98]);print('z   ',X)
for z in np.r_[np.arange(2.4,.95,-.1),np.arange(.9,-2.45,-.15)]:print('%.2f'%z,np.round(top(X,z),3))
for a in(0,.3,.5,.7,.9,1.1,1.3,1.5,1.7,2,2.5,3,3.5,4,4.5,4.8,5,5.2,5.4,5.6,5.8,6,6.2):print('a%.1f'%a,at(a).round(3))
