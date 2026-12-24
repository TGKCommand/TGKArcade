import numpy as np,scipy.io.wavfile as W,sys
from numpy.fft import rfft
def feat(x,s):
    # 24 log bands x 40 frames of 15 ms, log level
    n=int(.015*s);x=x[:n*40];x=np.pad(x,(0,n*40-len(x)));fr=np.abs(rfft(x.reshape(40,n)*np.hanning(n),4096,axis=1))**2;f=np.fft.rfftfreq(4096,1/s);e=np.geomspace(150,11000,25);M=np.array([fr[:,(f>=a)&(f<b)].sum(1) for a,b in zip(e,e[1:])]).T
    return np.sqrt(M/M.max())**.6
import subprocess
def table(d):
    k=list(d);print(' '*11+' '.join(f'{b[:8]:>8}' for b in k))
    for a in k:print(f'{a:11}'+' '.join(f'{np.corrcoef(d[a].ravel(),d[b].ravel())[0,1]:8.2f}' for b in k))
if __name__=='__main__':
    v=['stock','sharp','trumpet','sequential','big50','flutter']
    old={}
    for n in v:
        x=np.fromfile(f'w/ob_{n}.f32',np.float32);old[n]=feat(x[48000:],48000)
    print('live');table(old)
    new={n:feat(np.fromfile('w/solo_%s.f32'%({'stock':'i5'}.get(n,n)),np.float32),48000) for n in v[:-1]};print('new');table(new)
    print('new stock');table({n:feat(np.fromfile(f'w/solo_{n}.f32',np.float32),48000) for n in('v8','i5','v6')})
