import numpy as np,sys,glob,warnings;warnings.filterwarnings('ignore')
from scipy.io import wavfile as W
from scipy.signal import butter,sosfiltfilt,resample_poly
def ld(f):
    sr,x=W.read(f);x=x.astype(float);x=x if x.ndim==1 else x[:,0]
    if sr!=48000:x=resample_poly(x,48000,sr)
    return x/np.abs(x).max()
def met(x,rpm,sr=48000):
    x=x[sr//2:sr//2+3*sr] if len(x)>4*sr else x[len(x)//10:]
    P=120/rpm*sr;o=[]
    for a,b in[(60,400),(400,1500),(1500,4000),(4000,10000)]:
        y=sosfiltfilt(butter(4,[a,b],'band',fs=sr,output='sos'),x)
        cs=[]
        for i in range(0,len(y)-int(5*P),int(P*3)):
            s=y[i:i+int(2*P)];best=0
            for l in range(int(P*.94),int(P*1.06)+1,1 if b>1500 else 2):
                t=y[i+l:i+l+len(s)]
                if len(t)<len(s):break
                best=max(best,s@t/np.sqrt((s@s)*(t@t)+1e-12))
            cs.append(best)
        o.append(round(float(np.median(cs)),2))
    X=np.abs(np.fft.rfft(x*np.hanning(len(x))))**2;fr=np.fft.rfftfreq(len(x),1/sr);B=[63,125,250,500,1000,2000,4000,8000]
    v=np.array([10*np.log10(X[(fr>c/1.41)&(fr<c*1.41)].sum()+1e-9) for c in B]);v-=10*np.log10(X.sum())
    return o,np.round(v).astype(int).tolist(),round(20*np.log10(np.abs(x).max()/x.std()),1)
if __name__=='__main__':
    for a in sys.argv[1:]:
        f,r=a.rsplit('@',1);print(f.split('/')[-1][:34].ljust(35),r,*met(ld(f),float(r)))
