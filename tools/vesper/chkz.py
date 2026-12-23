from mold import *
import json
exec(open('car.py').read().split('RSXV=')[0].replace("J['","J_['") if 0 else open('car.py').read().split('TZa=')[0])
D=np.load('/tmp/work/grey/fit.npz');from scipy.interpolate import RectBivariateSpline as RB
f=RB(D['A'],D['Y'],D['G']);a=np.linspace(0,LN,1401);t=PC(_a[:,0],_a[:,1])(a);d=f.ev(a,t);p=at(a);n=nrm(a);z=p[:,1]+n[:,1]*d;x=p[:,0]+n[:,0]*d
dz=np.diff(z);bad=np.where(dz>0)[0];print('non-monotone',len(bad),[(round(a[i],2),round(x[i],3),round(z[i],3),round(dz[i]*1000,2)) for i in bad[::6]])
for q in np.arange(4.7,5.75,.08):i=int(q/LN*1400);print(round(q,2),'x %.3f z %.3f y %.3f'%(x[i],z[i],t[i]),end=' | ')
