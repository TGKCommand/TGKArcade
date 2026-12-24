import sys;exec(open('band.py').read().split("for k in")[0])
for f in('w/A_kestrel_big.wav','w/B_kestrel_big.wav'):
    print(f[2:],[[float(v) for v in B(f,*t)] for t in((.1,.5),(1.45,2),(2.3,2.8),(4,4.55),(5.5,6))])
import cv2;from scipy.signal import spectrogram;R=[]
def pic(x,s,n,w=512):
    q,t,S=spectrogram(np.r_[x,np.zeros(w)],s,nperseg=w,noverlap=w*7//8);S=10*np.log10(S[:int(10500/s*w)]+1e-3);S=np.clip((S-S.max()+60)/60,0,1);im=cv2.resize(cv2.applyColorMap((S[::-1]*255).astype(np.uint8),2),(900,220));cv2.putText(im,n,(5,20),0,.6,(255,)*3,1);R.append(im)
for n in('solo_seqA','soft_seqA','solo_seqB'):pic(np.fromfile(f'w/{n}.f32',np.float32).astype(float)*32000,48000,n)
for f in'AB':
    s,x=W.read(f'w/{f}_kestrel_big.wav');pic(x[:9*s,0].astype(float),s,f+' big 0-9s',2048)
cv2.imwrite('w/c.png',np.vstack(R))
