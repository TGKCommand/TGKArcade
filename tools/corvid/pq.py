from mold import *
Z=np.load('/tmp/work/rs5/mraw.npz');d=np.nanmean([Z['L'],Z['R']],0);A,Y=Z['A'],Z['Y'];ha=A[1]
def row(a,y0,y1,st):print(a,'z%.2f'%at(a)[1],*['%.2f:%.0f'%(y,1000*np.nanmedian(d[max(0,int(a/ha)-1):int(a/ha)+2,int(round((y-.12)/.01))])) for y in np.arange(y0,y1,st)])
for a in(4.9,5.1,5.3,5.5,5.7,5.88):row(a,.14,1.06,.02)
for a in(0,.3,.5,.6,.7,.85,1.0,1.1):row(a,.14,.84,.02)
for a in(1.2,1.5,1.8,2.3,2.7,3.1,3.4,4.3,4.6):row(a,.17,1.0,.03)
def ax(x,y,r=0):
    j=int(round((y-Y[0])/.01));p=at(A)+nrm(A)*d[:,j:j+1];k=((A>4.6) if r else (A<1.5))&~np.isnan(d[:,j]);i=np.where(k)[0][np.argmin(np.abs(p[k,0]-x))];return round(float(A[i]),3),[round(float(v),2) for v in p[i]]
print('fr',[(q,ax(*q)) for q in((0,.70),(.2,.70),(.383,.70),(.50,.712),(.62,.74),(.74,.77),(.85,.792),(.86,.70),(.835,.645),(.6,.62),(.85,.48),(.87,.27),(.522,.566),(.407,.25),(.559,.19))])
print('re',[(q,ax(*q,1)) for q in((.80,.40),(.84,.23),(.60,.39),(.69,.22),(.806,.876),(.77,.733),(.468,.727),(.30,.60),(.486,.38),(.632,.21),(.8,.95),(.7,.96))])
