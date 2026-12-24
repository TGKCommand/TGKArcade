from mold import *
Z=np.load('/tmp/work/rs6/mraw.npz');d=np.nanmean([Z['L'],Z['R']],0);A,Y=Z['A'],Z['Y'];ha=A[1]
for a in(5.35,5.6,5.8,6.0,6.2):
    print(a,*['%.2f:%.0f'%(y,1000*np.nanmedian(d[int(a/ha)-1:int(a/ha)+2,int(round((y-.14)/.01))])) for y in np.arange(.16,1.04,.02)])
for a in(0,.3,.5,.6,.7,.85,1.0,1.15):
    print(a,*['%.2f:%.0f'%(y,1000*np.nanmedian(d[int(a/ha):int(a/ha)+3,int(round((y-.14)/.01))])) for y in np.arange(.16,.88,.02)])
for a in(2.4,2.7,3.0,3.5,3.8,4.6):
    print(a,*['%.2f:%.0f'%(y,1000*np.nanmedian(d[int(a/ha):int(a/ha)+3,int(round((y-.14)/.01))])) for y in np.arange(.2,1.08,.03)])
def ax(x,y,r=0):
    j=int(round((y-Y[0])/.01));p=at(A)+nrm(A)*d[:,j:j+1];k=((A>4.9) if r else (A<1.6))&~np.isnan(d[:,j]);return round(float(A[np.where(k)[0][np.argmin(np.abs(p[k,0]-x))]]),3)
print('chev',[(q,ax(*q,1)) for q in((.80,.49),(.814,.487),(.887,.25),(.70,.396),(.80,.25),(.53,.775),(.36,.65))],'fr',[(q,ax(*q)) for q in((.61,.64),(.91,.69),(.59,.58),(.93,.60),(.486,.27),(.674,.2))])
