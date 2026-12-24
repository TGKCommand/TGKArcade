from fitb import *
from scipy.ndimage import map_coordinates as mc
ds=np.where(ok,d0,np.nan)
ha=A0[1]-A0[0];hy=Y0[1]-Y0[0]
def smp(a,y):
    a=np.clip(np.abs(a),0,None);a=np.where(a>LN,2*LN-a,a);i=np.clip(np.round((a-A0[0])/ha).astype(int),0,len(A0)-1);v=(y-Y0[0])/hy;j=np.clip(np.floor(v).astype(int),0,len(Y0)-2);t=v-j;return ds[i,j]*(1-t)+ds[i,j+1]*t
def trace(P,srch=.022,win=.045,step=.05,sm=3):
    P=np.array(P,float);s_=np.r_[0,np.cumsum(np.hypot(*np.diff(P,axis=0).T))];n=max(3,int(s_[-1]/step)+1);t=np.linspace(0,s_[-1],n);C=np.c_[np.interp(t,s_,P[:,0]),np.interp(t,s_,P[:,1])];T_=np.gradient(C,axis=0);T_/=np.linalg.norm(T_,axis=1)[:,None];N=np.c_[-T_[:,1],T_[:,0]]
    u=np.arange(-win-srch,win+srch+.001,.004);out=[]
    for c,tt,nn in zip(C,T_,N):
        q=np.nanmedian([smp(c[0]+tt[0]*e+nn[0]*u,c[1]+tt[1]*e+nn[1]*u) for e in(-.045,-.03,-.015,0,.015,.03,.045)],0);b=None
        for o in np.arange(-srch,srch+.001,.002):
            v=u-o;k=(np.abs(v)<win)&~np.isnan(q)
            if k.sum()<14:continue
            M=np.c_[np.ones(k.sum()),v[k],np.maximum(0,v[k])];x,*_=np.linalg.lstsq(M,q[k],rcond=None);r=np.sqrt(np.mean((M@x-q[k])**2))
            if b is None or r<b[0]:b=(r,o,x[2])
        out.append(b or (np.nan,0,np.nan))
    o=np.array(out);bad_=np.isnan(o[:,2])
    if bad_.all():return None
    i=np.arange(n)
    for c in(1,2):o[bad_,c]=np.interp(i[bad_],i[~bad_],o[~bad_,c])
    from scipy.signal import medfilt
    for c in(1,2):
        if n>=5:o[:,c]=medfilt(np.pad(o[:,c],2,mode='edge'),5)[2:-2]
        o[:,c]=gf(o[:,c],sm,mode='nearest')
    return C+N*o[:,1:2],o[:,2],np.nanmedian(o[:,0])*1000
X=lambda P:P
C0=dict(
 shoulder=[(1.10,1.03),(1.34,1.08),(1.5,1.12),(2,1.148),(2.4,1.167),(3,1.176),(4,1.203),(4.94,1.209),(5.48,1.20),(6.0,1.222),(LN,1.225)],
 door=[(2.2,.400),(3.97,.492)],doorU=[(2.4,.455),(3.0,.505),(3.95,.555)],
 mid=[(2.4,.885),(3.0,.918),(3.97,.965)],mid2=[(2.3,1.02),(3.0,1.056),(4.1,1.10)],mid3=[(2.9,1.13),(4.0,1.155),(5.2,1.155)],
 bumpF=[(.63,.775),(1.12,.803)],bumpF2=[(.63,.652),(1.0,.67)],bumpF3=[(.63,.689),(1.05,.737)],
 noseT=[(0,.94),(.5,.937),(.67,.985),(.8,1.03)],lampT=[(.60,.925),(1.25,.97)],
 shelf=[(5.14,.675),(5.48,.717),(LN,.726)],shelfU=[(5.3,.755),(5.68,.768),(LN,.768)],shelfT=[(5.7,.79),(LN,.79)],
 duck=[(5.10,1.139),(5.5,1.142),(5.75,1.135),(5.9,1.165),(LN,1.18)],
 lit=[(5.40,1.047),(5.80,1.047),(6.0,1.01),(LN,1.01)],litB=[(5.2,.975),(5.8,.975),(6.0,1.01),(LN,1.012)],
 ringT=[(0,.90),(.48,.90)],ringS=[(.49,.90),(.62,.785),(.50,.50)])
if __name__=='__main__':
    for k,P in C0.items():
        r=trace(P)
        if r is None:print(k,None);continue
        C,j,e=r;s=max(1,len(j)//9);print(k,'rms %.1fmm'%e,[(round(float(c[0]),2),round(float(c[1]),3),round(float(q),2)) for c,q in list(zip(C,j))[::s]])
