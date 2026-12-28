import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import trees as TM
from trees import *
S='/tmp/work/src/%s/1k/%s_1k.gltf'
# cut-outs: the leaf pictures come without their own mask, so it is read from what is around them
def mask(p,how):
    im=cv2.cvtColor(cv2.imread(p),cv2.COLOR_BGR2RGB)
    if how=='black': a=np.clip((im.max(2).astype(int)-26)*12,0,255)
    elif how=='arm': r=cv2.imread(p.replace('_diff_','_arm_'));a=np.where(r[...,1]<222,255,0)
    TM._T[p]=np.ascontiguousarray(np.dstack([im,a.astype(np.uint8)]))
TX='/tmp/work/src/%s/1k/textures/%s_diff_1k.jpg'
mask(TX%('fir_sapling_medium','fir_sapling_medium_twigs'),'black');mask(TX%('tree_small_02','tree_small_02_leaves'),'black')
# the sapling's bark and little stems sit in the dark-safe left strip: keep them solid
for n in ('fir_sapling_medium','fir_sapling_medium_twigs'),: 
    t=TM._T[TX%n];t[:,:150,3]=255
t=TM._T[TX%('tree_small_02','tree_small_02_leaves')]
SETS=[('pine_tree_01','pine',lambda s:s.endswith('bark'),lambda s:'twig' in s,lambda s:'trunk' in s),('fir_tree_01','fir',lambda s:s.endswith('bark'),lambda s:'twig' in s,lambda s:'trunk' in s),('fir_sapling_medium','sap',lambda s:s.endswith('branches'),lambda s:'twigs' in s,None),('tree_small_02','leaf',lambda s:s.endswith('branches'),lambda s:'leaves' in s,lambda s:s.endswith('trunk'))]
IW,IH,NV=256,512,3
imp=np.zeros((4*IH,8*IW,4),np.float32);bra=np.zeros((1024,2048,4),np.float32);BW,BH=512,256;out=[];it=0;bt=0;tiles=[]
only=sys.argv[1:] 
for f,nm,iB,iT,iTr in SETS:
    if only and nm not in only: continue
    P=gl.load(S%(f,f));ms=[]
    for p in P:
        if p['mesh'] not in ms: ms.append(p['mesh'])
    for i,m in enumerate(ms):
        Q=[p for p in P if p['mesh']==m]
        for q in Q:
            y0=0
        if iTr is None:      # a sapling's stem is part of its branches: the longest upright piece
            b=[p for p in Q if iB(p['mat'])][0];l=cc.comps(b);h=np.array([np.ptp(b['pos'][l==k][:,1]) for k in range(l.max()+1)]);k=h.argmax();ft=l[b['idx'][:,0]]==k
            tr=dict(b,mat='trunk',idx=b['idx'][ft]);vs=np.unique(tr['idx']);mp=np.zeros(len(b['pos']),np.uint32);mp[vs]=np.arange(len(vs));tr.update(pos=b['pos'][vs],nrm=b['nrm'][vs],uv=b['uv'][vs],idx=mp[tr['idx']].astype(np.uint32));vs=np.unique(b['idx'][~ft]);mp[vs]=np.arange(len(vs));bb=dict(b,pos=b['pos'][vs],nrm=b['nrm'][vs],uv=b['uv'][vs],idx=mp[b['idx'][~ft]].astype(np.uint32));Q=[q for q in Q if q is not b]+[tr,bb];iTr2=lambda s:s=='trunk'
        else: iTr2=iTr
        t=tree(Q,nm+'_'+'abc'[i],iB,iT,iTr2)
        allp=t['TR']+t['DD']+t['B']+t['TW'];pp=np.concatenate([p['pos'][::7] for p in allp]);R0=float(np.quantile(np.hypot(pp[:,0],pp[:,2]),.9995))*1.03;hh=t['H']*1.02;views=[]
        for v in range(NV):
            a=v*np.pi*2/NV;Rm=np.array([[np.cos(a),0,-np.sin(a)],[0,1,0],[np.sin(a),0,np.cos(a)]])
            sc=IH/(hh+.15);w=2*R0*sc
            # stretch sideways to fill the tile
            W0=int(np.ceil(w));x=shot(allp,Rm,0,hh/2-.05,sc,W0,IH,3,.9);x=cv2.resize(x.astype(np.float32),(IW,IH),interpolation=cv2.INTER_AREA)
            r,c=divmod(it,8);imp[r*IH:(r+1)*IH,c*IW:(c+1)*IW]=x;views.append(it);it+=1
        # branch pictures: three branches of each tree, from above and from the side
        L_=sorted(t['br'],key=lambda z:-z['n']);pick=[L_[int(len(L_)*q)] for q in ({'pine':(.06,.3),'fir':(.04,.25),'sap':(.06,.3)}[nm] if nm!='leaf' else (.05,.3))];mine=[]
        if i>0: pick=[]
        for z in pick:
            X=np.array([z['dir'][0],0,z['dir'][1]]);tv=z['tip']-z['a'];tv=tv/np.linalg.norm(tv);X3=tv;S0=np.cross(X3,np.array([0,1.,0]));S0/=np.linalg.norm(S0);U3=np.cross(S0,X3);sp=sub(t,z['m']);pc=np.concatenate([q['pos'][np.unique(q['idx'])] for q in sp if len(q['idx'])]);al=(pc-z['a'])@X3;e=float(np.quantile(al,.997))
            for kind in (0,1):
                up=-S0 if kind==0 else U3;tw=U3 if kind==0 else S0;la=(pc-z['a'])@up;hw=float(np.quantile(np.abs(la),.99));hw=max(hw,.25)
                sc=BW/e;Hh=int(np.ceil(2*hw*sc));c=z['a']+X3*e/2;x=shot(sp,np.array([X3,up,tw]),c@X3,c@up,sc,BW,Hh,3,9.0);x=cv2.resize(x.astype(np.float32),(BW,BH),interpolation=cv2.INTER_AREA)
                x[...,3]=np.clip((x[...,3]-.22)/.45,0,1);r,cc_=divmod(bt,4);bra[r*BH:(r+1)*BH,cc_*BW:(cc_+1)*BW]=x;tiles.append([round(e,3),round(hw,3)]);mine.append(bt);bt+=1
        if i==0: first=mine
        mine=first;cards=[]
        for z in t['br']:
            a=z['a'];tp=z['tip'];d=tp-a;ln=np.linalg.norm(d);tp=a+d/ln*max(ln,z['e']*1.02);m0=z['mid'];ka=float(t['ao'](a[None]+d*.25)[0]);kt=float(t['ao'](tp[None])[0]);cards.append([round(float(v),2) for v in (*a,*m0,*tp,z['w'],ka,kt)])
        out.append(dict(name=t['name'],H=round(hh,2),R=round(R0,2),ys=[round(float(v),2) for v in t['ys']],cx=[round(float(v),3) for v in t['cen'][:,0]],cz=[round(float(v),3) for v in t['cen'][:,1]],r=[round(v,3) for v in t['rad']],views=views,tiles=mine,cards=cards))
        del t,allp,pp
    del P
import pickle;tag=('snow' if TM.SNOW else '_'.join(only) or 'all')
np.savez_compressed('/tmp/work/bake/trees_%s.npz'%tag,imp=(np.clip(imp,0,1)*255+.5).astype(np.uint8),bra=(np.clip(bra,0,1)*255+.5).astype(np.uint8));json.dump(dict(trees=out,tiles=tiles),open('/tmp/work/bake/trees_%s.json'%tag,'w'));print('ok',it,bt,sum(len(o['cards']) for o in out))
