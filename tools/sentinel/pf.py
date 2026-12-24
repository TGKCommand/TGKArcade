from mold import *
z=np.arange(-2.5,1.15,.05)
def top(x):o=np.c_[np.full(len(z),x),np.full(len(z),3.),z];return 3-cast(o,np.tile([0,-1.,0],(len(z),1)))
for x in(0.,.3,.55):print(x,' '.join('%.2f:%.3f'%(a,b) for a,b in zip(z,top(x))))
Z=np.load('/tmp/work/rs7/mraw.npz');d=np.nanmean([Z['L'],Z['R']],0);A,Y=Z['A'],Z['Y']
def nose(x,y):
    j=int(round((y-Y[0])/.01));p=at(A)+nrm(A)*d[:,j:j+1];k=(A<1.6)&~np.isnan(d[:,j]);i=np.where(k)[0][np.argmin(np.abs(p[k,0]-x))];return A[i],p[i]
for x,y in((.0001,.75),(.2,.75),(.35,.75),(.437,.755),(.55,.775),(.65,.79),(.75,.81),(.85,.83),(.93,.84)):print(x,y,nose(x,y))
print('LN',LN,'a(z)',[(zz,round(aOfZ(zz),3)) for zz in(1.86,1.6,1.475,1.2,.9,.5,0,-.5,-1,-1.475,-1.75,-1.95,-2.2)])
