# turns the simulated exhaust and intake pressures into what a microphone behind the car hears: python3 mk.py engine...
import numpy as np,sys,warnings,json,subprocess;warnings.filterwarnings('ignore')
import scipy.io.wavfile as W
from scipy.signal import butter,sosfilt,sosfiltfilt,fftconvolve,resample_poly,lfilter
fs=44100;LIB='/tmp/work/esim/engine-sim/es/sound-library/'
def ir(n,T,tau):
    s,x=W.read(LIB+n+'.wav');x=x.astype(float);x=x[:,0] if x.ndim>1 else x;i=max(0,np.argmax(abs(x)>.02*abs(x).max())-6);x=x[i:i+int(T*fs)]*np.exp(-np.arange(min(len(x)-i,int(T*fs)))/fs/tau);n=int(.3*len(x));x[-n:]*=np.cos(np.linspace(0,np.pi/2,n))**2;return x/np.sqrt((x**2).sum())
A,B,C=ir('new/minimal_muffling_01',.16,.030),ir('new/minimal_muffling_02',.14,.028),ir('sharp/sharp_01',.10,.02)
def mix(m,st=1.):
    n=max(len(A),len(B),len(C));h=np.zeros(n)
    for x,g in zip((A,B,C),m):h[:len(x)]+=g*x
    if st!=1:h=np.interp(np.arange(int(n*st))/st,np.arange(n),h)
    # take most of the ringing notes out of it, and keep its shape: what is left is a quick, crisp answer
    N=32768;H=abs(np.fft.rfft(h,N))**2;f=np.fft.rfftfreq(N,1/fs);D=10*np.log10(smooth(H,f,.06)+1e-12);D=np.clip(-.75*(D-10*np.log10(smooth(H,f,.8)+1e-12)),-14,14);h=np.fft.ifft(np.fft.fft(h,N)*minph(D,N)).real[:int(.14*fs)];k=int(.05*fs);h[-k:]*=np.cos(np.linspace(0,np.pi/2,k))**2
    return h/np.sqrt((h**2).sum())
def minph(E,N):
    L=np.r_[E,E[-2:0:-1]]*np.log(10)/20;c=np.fft.ifft(L).real;c[1:N//2]*=2;c[N//2+1:]=0;return np.exp(np.fft.fft(c))
def smooth(P,fr,w):
    c=np.r_[0,np.cumsum(P)];lo=np.clip((fr*2**(-w/2)/fr[1]).astype(int),0,len(P)-1);hi=np.clip((fr*2**(w/2)/fr[1]).astype(int)+1,lo+1,len(P));return (c[hi]-c[lo])/(hi-lo)
O=[31,63,125,250,500,1000,2000,4000,8000,16000]
F=dict(v8t=((.7,.7,0),[-32,-17,-6,-4,-7,-11,-14,-19,-26,-36],.5,.10,.05),i5=((1,.3,.2),[-34,-20,-8,-4,-6,-9,-12,-16,-23,-33],.6,.11,.08),v6t=((.8,.5,.1),[-34,-19,-7,-4,-6,-10,-13,-18,-25,-35],.55,.10,.06),na8=((1,.1,.4),[-36,-22,-10,-4,-5,-8,-11,-15,-22,-32],.65,.10,.16),v10=((1,0,.6),[-38,-25,-13,-6,-4,-7,-10,-14,-21,-31],.7,.09,.18))
bp=lambda x,a,b,o=2:sosfilt(butter(o,[a,b],'band',fs=fs,output='sos'),x)
lp=lambda x,f,o=1:sosfilt(butter(o,f,fs=fs,output='sos'),x);hp=lambda x,f,o=1:sosfilt(butter(o,f,'high',fs=fs,output='sos'),x)
def smooth(P,fr,w):
    c=np.r_[0,np.cumsum(P)];lo=np.clip((fr*2**(-w/2)/fr[1]).astype(int),0,len(P)-1);hi=np.clip((fr*2**(w/2)/fr[1]).astype(int)+1,lo+1,len(P));return (c[hi]-c[lo])/(hi-lo)
def psd(x,N=16384):return np.mean([abs(np.fft.rfft(x[i:i+N]*np.hanning(N)))**2 for i in range(0,len(x)-N,N//2)],0)
def run(e):
    m,T,ed,tb,ind=F[e];rng=np.random.default_rng(5);S={}
    for k in('on','off'):
        x=np.fromfile(f'sw/{e}_{k}.f32','<f4').reshape(-1,4).astype(float);q=x[:,3].copy();ph=np.cumsum(q/120/fs);S[k]=[hp(x[:,0],18),hp(x[:,1],18),x[:,2]-lp(x[:,2],8),q,ph]
    r=S['on'][3];red=r.max();mid=(r>.5*red)&(r<.9*red);g=[1/S['on'][i][mid].std() for i in(0,1)];gd=[1/np.diff(S['on'][i][mid]).std() for i in(0,1)];gi=1/np.diff(S['on'][2][mid]).std()
    raw={}
    for k in S:
        out=[]
        for i in(0,1):
            f=S[k][i]*g[i];d=np.r_[0,np.diff(S[k][i])]*gd[i];env=np.sqrt(np.maximum(lp(f*f+d*d,900),0));n=bp(rng.standard_normal(len(f)),900,11000,1);out.append(ed*d+(1-ed)*.6*f+tb*1.2*n*env)
        it=np.r_[0,np.diff(S[k][2])]*gi;it=bp(it+.25*bp(rng.standard_normal(len(it)),400,5000,1)*np.sqrt(np.maximum(lp(it*it,600),0)),120,3500,1)*ind*4;raw[k]=(out,it)
    if len(raw['on'][0])==2 and e=='i5':
        for k in raw:raw[k][0][1]=raw[k][0][0]
    hL,hR=mix(m),mix((m[0]*.9,m[1]*1.1,m[2]*1.1),1.04);res={}
    for k in raw:
        (a,b),it=raw[k];n=len(a);L=fftconvolve(.85*a+.4*b,hL)[:n]+it;R=fftconvolve(.85*b+.4*a,hR)[:n]+it;res[k]=[L,R]
    P=psd(res['on'][0]);fr=np.fft.rfftfreq(16384,1/fs);td=np.interp(np.log2(np.maximum(fr,20)),np.log2(O),T)-10*np.log10(np.maximum(fr,20)/1000);E=td-10*np.log10(smooth(P,fr,.4)+1e-20);E-=np.median(E[(fr>200)&(fr<4000)]);E=np.clip(E,-24,24);print(e,'eq',np.round(np.interp(O,fr,E)))
    N=16384;Lg=np.r_[E,E[-2:0:-1]]*np.log(10)/20;c=np.fft.ifft(Lg).real;c[1:N//2]*=2;c[N//2+1:]=0;eq=np.fft.ifft(np.exp(np.fft.fft(c))).real[:3000]
    lv=lambda q:(.35+.65*(q/red)**.8)
    ref=None
    for k in('on','off'):
        q=S[k][3];n=len(q);Y=[fftconvolve(y,eq)[:n] for y in res[k]]
        # the road and whatever stands beside it answer softly
        dl=[(.0041,.16,5000),(.0093,.11,3500),(.0172,.08,2600),(.0291,.05,2000)];Z=[Y[0].copy(),Y[1].copy()]
        for j,(t,gg,f) in enumerate(dl):
            for c_ in(0,1):
                s=int((t*(1+.13*(c_^(j&1))))*fs);Z[c_][s:]+=gg*lp(Y[c_^1 if j&1 else c_],f)[:-s]
        w=int(.12*fs);p=np.sqrt(np.convolve(Z[0]**2+Z[1]**2,np.ones(w)/w,'same')/2)
        if k=='on':c1=np.interp(np.linspace(q.min(),q.max(),60),*(lambda o:(q[o][::400],p[o][::400]))(np.argsort(q)));grid=np.linspace(q.min(),q.max(),60);ref=(grid,c1)
        base=np.interp(q,*ref);gain=lv(q)/base;ratio=np.clip(np.median(p/base),.10,.30) if k=='off' else 1
        if k=='off':gain=lv(q)*ratio/np.maximum(p,1e-9);print('   off/on',round(float(np.median(p/base)),3))
        gain=lp(np.r_[np.full(4000,gain[0]),gain],4)[4000:];Z=np.array(Z)*gain;S[k].append(Z)
    pk=max(abs(S[k][5]).max() for k in S);meta={}
    for k in S:
        z=(S[k][5]/pk*.93).T;W.write(f'sw/{e}_{k}.wav',fs,(z*32767).astype('<i2'));ph=S[k][4];step=441;meta[k]=[round(float(v),3) for v in ph[::step]]
    json.dump(dict(red=red,on=meta['on'],off=meta['off'],n={k:len(S[k][4]) for k in S}),open(f'sw/{e}.json','w'))
    from met import met
    for u in(.35,.55,.8,.95):
        q=S['on'][3];i=np.argmax(q>u*red);s=S['on'][5][0][i-fs//3:i+fs//3];s=resample_poly(s,160,147);print('  ',round(u*red),*met(s/abs(s).max(),u*red))
if __name__=='__main__':
    for e in sys.argv[1:]:run(e)
