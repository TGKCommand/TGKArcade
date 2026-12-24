# exhaust responses, one per engine family: the measured responses, with their ringing evened out so the engine's average tone matches recordings of real engines
import numpy as np,json,base64
sr=24000;B=json.load(open('ir.json'));D={k:np.frombuffer(base64.b64decode(v),'<i2').astype(float) for k,v in B.items()};D={k:v/np.sqrt((v**2).sum()) for k,v in D.items()}
O=[31,63,125,250,500,1000,2000,4000,8000,12000]
F={ # family: source engine, mix of a/b/c, target tone (dB per octave band)
 'v8t':('sentinel',(.62,.8,0),[-34,-20,-7,-3,-7,-12,-16,-22,-31,-40]),
 'i5':('kestrel',(1,.35,.15),[-36,-24,-8,-3,-6,-10,-14,-19,-28,-38]),
 'v6t':('corvid',(.85,.6,0),[-36,-22,-7,-3,-6,-11,-15,-21,-30,-40]),
 'na8':('ronin',(1,.15,.3),[-36,-24,-10,-3,-5,-9,-13,-18,-26,-36]),
 'v10':('phantom',(1,0,.45),[-40,-28,-13,-5,-3,-8,-12,-17,-25,-35])}
N=16384;fr=np.fft.rfftfreq(N,1/sr)
def sm(P,w):   # smooth a power spectrum over w octaves
    c=np.r_[0,np.cumsum(P)];lo=np.clip((fr*2**(-w/2)/fr[1]).astype(int),0,len(P)-1);hi=np.clip((fr*2**(w/2)/fr[1]).astype(int)+1,lo+1,len(P));return (c[hi]-c[lo])/(hi-lo)
out={}
for k,(car,m,T) in F.items():
    h=np.zeros(1700)
    for q,g in zip('abc',m):
        x=D[q][:1700];h[:len(x)]+=g*x*np.exp(-np.arange(len(x))/sr/.016)
    x=np.fromfile(f'w/src_{car}.f32','<f4').astype(float);S=np.mean([abs(np.fft.rfft(x[i:i+N]*np.hanning(N)))**2 for i in range(0,len(x)-N,N//2)],0)
    H=abs(np.fft.rfft(h,N))**2;td=np.interp(np.log2(np.maximum(fr,20)),np.log2(O),T)-10*np.log10(np.maximum(fr,20)/1000)   # band level to density
    E=td-10*np.log10(sm(S,.5)*sm(H,.17)+1e-20);E=np.clip(E-np.median(E[(fr>200)&(fr<4000)]),-34,22);E[fr<35]=E[np.argmax(fr>=35)]-20
    # minimum phase
    L=np.r_[E,E[-2:0:-1]]*np.log(10)/20;c=np.fft.ifft(L).real;c[1:N//2]*=2;c[N//2+1:]=0;Q=np.exp(np.fft.fft(c));y=np.fft.ifft(np.fft.fft(h,N)*Q).real[:1600];y[-500:]*=np.cos(np.linspace(0,np.pi/2,500))**2
    y/=abs(y).max();out[k]=base64.b64encode((y*32000).astype('<i2').tobytes()).decode();e=np.cumsum(y[::-1]**2)[::-1];print(k,'T20 ms',np.argmax(e<e[0]*.01)/24)
json.dump(out,open('ir2.json','w'))
