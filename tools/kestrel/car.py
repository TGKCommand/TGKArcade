import json,numpy as np
J=json.load(open('/tmp/work/ttrs/fit.json'));o=J['o']
from car0 import YT
from mold import at,LN
_a=np.array(YT);T=lambda a:float(np.interp(a,_a[:,0],_a[:,1]))
_A=np.linspace(0,LN,4000);_z=at(_A)[:,1];aZ=lambda z:float(_A[np.argmax(_z<=z)])
Zs=[-2.0,-1.9,-1.7,-1.5,-1.27,-.9,-.4,0,.5,.8,.95,1.27,1.6,1.8,1.95]
belt=[[z,round(min(T(aZ(z)),.926)+.022,4)] for z in Zs]
TZ=[-2.12,-2.06]+[b[0] for b in belt]+[2.08,2.13];TY=[.93,.93]+[b[1] for b in belt]+[.70,.694]
wz_=[[-2.12,.66],[-2.0,.74],[-1.85,.83],[-1.7,.90],[-1.27,.955],[-.8,.935],[-.3,.922],[.3,.92],[.8,.93],[1.27,.945],[1.6,.92],[1.85,.80],[2.05,.70],[2.13,.66]]
TW=[round(float(np.interp(z,*np.array(wz_).T)),3) for z in TZ]
P=[[-1.58,.952],[-1.4,1.045],[-1.2,1.140],[-1.0,1.217],[-.8,1.288],[-.6,1.337],[-.4,1.361],[-.25,1.365],[-.1,1.353],[.05,1.320],[.16,1.280],[.30,1.217],[.50,1.119],[.70,1.010],[.84,.930],[.90,.895]]
RSXV=dict(z0=-2.12,z1=2.13,roofMax=1.365,sb=1,darkRoof=0,clad=0,wb=.80,wr=.60,wbZf=.42,wbZr=-1.1,hoodZ=.9,TZ=TZ,TW=TW,TY=TY,RZ=[p[0] for p in P],RY=[p[1] for p in P],zones=dict(A=.16,B=0.0,C=-1.10,D=-1.14),seams=[.70,-.66],floorRise=dict(fz=1.76,fl=.25,fh=.05,rz=-1.74,rl=.32,rh=.12),floor0=.16,halfw=.965,mirror=dict(z0=.30,z1=.46,y0=.955,y1=1.025),garX=dict(tipY=.266,dual=[-.42,.42],quad=[-.49,-.35,.35,.49]),archR=.424,wingZ=-1.80)
g=dict(a0=0,da=.035,y0=.145,dy=.0125,na=J['na'],ny=J['ny'],v=J['G'])
from mold import W,zc,b,n,zcR,bR,nR
KV=dict(yb=.16,len=4.23,zc=zc,b=b,n=n,zcR=zcR,bR=bR,nR=nR,lg=1,W=W,F=[[.16,0],[.8,-.05]],D=[[.16,0],[.95,-.05]],R=[[.16,0],[.95,0]],Y=[[0,.672],[1.65,.86]],YT=YT,
 hood=[[.88,.965],[1.1,.957],[1.4,.921],[1.7,.858],[1.9,.784],[2.06,.690]],ridge=[.62,.95,.38,2.0],ridgeOut=[1.95,2.05],rh=.001,shoulder=[[1.70,.77],[1.27,.82],[.5,.845],[-.4,.865],[-1.2,.86],[-1.7,.845]],rock=[[.72,.27],[0,.31],[-.7,.345]],bump=[[.5,.585],[.72,.6],[.95,.618],[1.42,.632]],strake=[[.38,.24],[.8,.24],[1.45,.25]],shelf=.6,lip=.86,
 anc=[.235,.258,.36,.39,.58,.86],mus=[0,0,.24,.6,.9],A=[0]*6,fc=[.00001,.44,0],musF=0,roF=0,hp=4.8,hpF=3.2,rw2=.045,hoodC=[.40,.021,.03],
 grille=o['grille'],gr=.018,gf=[.034,[.040,.041,.045]],lamp=o['lamp'],drl=o['drl'],mods=[[o['mods0'][0][0],o['mods0'][0][1],o['mods0'][1][0]-o['mods0'][0][0],.020,.010]],intake=o['intake'],vane=o['vane'],acc=[],
 zC=.86,cg=.64,cr=-1.56,cx=.66,hl=[.50,.62,0,.032],mir=[.945,.985,.36,.9],hnd=[[-.48,.768]],sill=.258,seamR=[[-.37,.258],[-.50,.42],[-.61,.59],[-.672,.72],[-.678,.80],[-.665,.88]],deckL=[[.578,-1.845],[.608,-1.76],[.626,-1.66],[.640,-1.55]],seams=[.70,-.66],sa=1.1,
 cab=dict(p=P,wb=.80,hb=[[-1.9,.55],[-1.58,.63],[-1.4,.672],[-1.1,.742],[-.7,.775],[0,.782],[.4,.772],[.62,.742],[.86,.69]],zk=-.2,sf=.06,sr=.10,cr=.055,l1=.33,l2=.36,r=.055,rp=.04,ws=.18,rw=[-.86,-1.50,.045],dl=[.66,-1.24,-.82],bp=[[-.64,-.70,.05]],fin=-.80),
 t=dict(join=0,lamp=o['tl'],lr=.030,light=[],lipB=o['lipB'],plate=o['plate'],out=o['out'],diff=o['diff'],fins=[.0,.195],pipes=[[.428,.266,.074,.057,.9]],refl=o['refl'],hatch=o['hatch'],pB=1,fh=.05,dr=.026,osty='mesh',hon=1,vanes=o['vanes']),
 kit=dict(sty='mot',ty=.016,ff=.16,fd=.34,rd=.105,rr=.30,ox=.020,stp=-.06,smo=1,hard=1,rrw=.24,bandA=.96),
 mold=dict(ro=.014,wc=J['WC'],wy=list(J['WY']),g=g,h=dict(x0=0,dx=.03,z0=J['zh'],dz=.03,nx=J['nh'][0],nz=J['nh'][1],v=J['H']),k=dict(a0=0,da=.03,na=J['nk'][0],y0=J['zk'],dy=.03,ny=J['nk'][1],v=J['K'])))
