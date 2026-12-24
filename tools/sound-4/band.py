import scipy.io.wavfile as W,numpy as np
from scipy.signal import stft
def B(f,t0,t1):
    s,x=W.read(f);x=x[int(t0*s):int(t1*s),0]/32000.;F,T,Z=stft(x,s,nperseg=4096);P=(abs(Z)**2).mean(1);return [round(10*np.log10(P[(F>=a)&(F<b)].sum()+1e-12),1) for a,b in((300,1000),(1000,2000),(2000,3500),(3500,5500),(5500,8000),(8000,12000))]
for k in('none','stock','small','big'):
    for t in((1.45,2),(2.2,2.7),(4,4.55)):print(k,t,B(f'w/n_kestrel_{k}.wav',*t))
