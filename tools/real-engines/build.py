"""The real engines: takes the wav with the cut-out stretches (order and times in defs.cjs) and writes assets/engines/real-*.mp3 and real.js.
   python3 tools/real-engines/build.py <wav> <data.json>"""
import sys,json,subprocess,hashlib,os
import numpy as np
from scipy.io import wavfile
from scipy.signal import butter,sosfilt
sr,W=wavfile.read(sys.argv[1]);J=json.load(open(sys.argv[2]));A=json.load(open(sys.argv[3])) if len(sys.argv)>3 else J;assert sr==48000;W=W.astype(np.float64)/32000
at=[];n=0
pos0={}
for f,a,z in A['cuts']: l=int((z-a)*sr+.5);pos0[(f,a,z)]=(n,l);n+=l       # the wav holds the cuts of the third file, in its order
at=[pos0[tuple(c)] for c in J['cuts']]
assert n==len(W),(n,len(W))
H=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../assets/engines/');D={};B36='0123456789abcdefghijklmnopqrstuvwxyz'
def b36(x):
    s='';x=int(x)
    while True:
        s=B36[x%36]+s;x//=36
        if not x:return s
def rms(x): return float(np.sqrt(np.mean(x*x))) or 1.
def write(name,parts):
    x=np.zeros((int(.25*sr),2));x[int(.05*sr)]=.95;pos=[]
    for p in parts: pos.append(len(x)/sr);x=np.vstack([x,p,np.zeros((int(.12*sr),2))])
    t='/tmp/_re.wav';wavfile.write(t,sr,(np.clip(x,-1,1)*32767).astype(np.int16))
    subprocess.run(['ffmpeg','-v','error','-y','-i',t,'-c:a','libmp3lame','-b:a','192k','-map_metadata','-1','-id3v2_version','0',H+'real-%s.mp3'%name],check=True);return pos
for k,e in J['out'].items():
    ids=[];[ids.append(r['c']) for r in e['on']+e['off']+[e['loop']] if r['c'] not in ids]
    P={i:W[at[i][0]:at[i][0]+at[i][1]] for i in ids};s=.9/max(1e-6,max(abs(p).max() for p in P.values()));P={i:p*s for i,p in P.items()};pos=dict(zip(ids,write(k,[P[i] for i in ids])))
    def run(r,lv):
        x=P[r['c']];o=[]
        for q in r['p']:
            lev=lambda a,z:rms(x[max(0,int(a*sr)):int(z*sr)]);g=lv/lev(q[0],q[-1]);d=[];l=0
            for t in q: v=round(t*1e4);d.append(b36(v-l));l=v
            o.append({'p':'.'.join(d),'g':round(g,4),'e':'.'.join(b36(round(1000*g*lev(max(q[0]-.03,t-.06),t+.06))) for t in q)})
        return {'a':round(pos[r['c']],4),'n':r['end'],'tail':r['tail'],'p':o}
    L=e['loop'];x=P[L['c']][int(L['a']*sr):int(L['end']*sr)]
    D[k]={'main':e['main'],'top':e['top'],'idle':e['idle'],'on':[run(r,.2) for r in e['on']],'off':[run(r,.105) for r in e['off']],'loop':{'a':round(pos[L['c']]+L['a'],4),'n':round(L['end']-L['a'],4),'g':round(.065/rms(x),4)}}
# the valve: only the air, the engine under it filtered out
T=[]
so=butter(2,1300,'hp',fs=sr,output='sos')
for c in J['hks']:
    x=W[at[c][0]:at[c][0]+at[c][1]].mean(1);x=sosfilt(so,sosfilt(so,x));x=x[int(.14*sr):int(.345*sr)].copy();f=int(.004*sr);x[:f]*=np.linspace(0,1,f);g=int(.06*sr);x[-g:]*=np.cos(np.linspace(0,np.pi/2,g))**2;w=int(.03*sr);l=np.sqrt(np.convolve(x*x,np.ones(w)/w,'same').max());T.append((l,x))
T.sort(key=lambda q:-q[0]);T=T[:4];pos=write('hks',[np.stack([x*.15/l]*2,1) for l,x in T])
D['hks']=[{'a':round(p,4),'n':.204,'g':round((.13 if i<2 else .1)/.15,3)} for i,p in enumerate(pos)]
v=hashlib.sha1(b''.join(open(H+'real-%s.mp3'%k,'rb').read() for k in D)).hexdigest()[:8]
s=open(os.path.dirname(os.path.abspath(__file__))+'/real.src.js').read().replace('@@DATA@@',json.dumps(D,separators=(',',':'))).replace('@@V@@',v)
open(H+'real.js','w').write(s);print({k:os.path.getsize(H+'real-%s.mp3'%k) for k in D},len(s))
