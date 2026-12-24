from mold import *
Z=np.load('/tmp/work/qt/mraw.npz');d=np.nanmean([Z['L'],Z['R']],0);A,Y=Z['A'],Z['Y'];ha=A[1]
def row(a,y0,y1,st):print(a,'z%.2f x%.2f'%(at(a)[1],at(a)[0]),*['%.2f:%.0f'%(y,1000*np.nanmedian(d[max(0,int(a/ha)-1):int(a/ha)+2,int(round((y-Y[0])/.01))])) for y in np.arange(y0,y1,st)])
for a in(.1,.36,.6,.75,.85,.95,1.05):row(a,.16,.88,.02)
for a in(1.2,2.3,2.8,3.3,3.6):row(a,.17,1.0,.03)
for a in(4.6,4.8,4.95,5.05,5.2,5.4,5.6,5.85):row(a,.16,1.04,.02)
def ax(x,y,r=0):
    j=int(round((y-Y[0])/.01));p=at(A)+nrm(A)*d[:,j:j+1];k=((A>4.5) if r else (A<1.45))&~np.isnan(d[:,j]);i=np.where(k)[0][np.argmin(np.abs(p[k,0]-x))];return round(float(A[i]),3),[round(float(v),2) for v in p[i]]
print(*[(q,ax(*q)) for q in((0,.80),(.3,.80),(.6,.80),(.75,.80),(.80,.80),(.42,.70),(.80,.70),(.835,.70),(.85,.5),(.39,.32),(.75,.32),(.33,.32),(.62,.5),(.80,.5))],sep='\n')
print(*[(q,ax(*q,1)) for q in((.40,.72),(.86,.72),(.85,.80),(.72,.95),(.66,.70),(.62,.45),(.33,.28),(.37,.31),(.58,.31),(.63,.24),(.83,.3),(.41,.25),(.535,.25))],sep='\n')
