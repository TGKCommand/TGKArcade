import numpy as np,cv2,json,base64
b64=lambda b:base64.b64encode(b).decode();SM=['hiker','female','man','photo'];H=dict(hiker=1.79,female=1.70,man=1.34,photo=1.30,crowd=None);O={'m':{},'t':{}}
sm=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def geo(n,l,cell):
    d=np.load(f'{n}_{l}.npz');v,ix,uv=d['v'].astype('f8'),d['ix'],d['uv'].astype('f8');y0=REF[n][0];sc=REF[n][1];p=np.stack([-v[:,2],v[:,1]-y0,v[:,0]],1)*sc
    hd=p[:,1]>.86*(p[:,1].max());c=REF[n][2];p[:,0]-=c[0];p[:,2]-=c[1]
    k=np.round(p*2000).astype(int);_,inv=np.unique(k,axis=0,return_inverse=True);inv=inv.ravel();N=np.zeros((inv.max()+1,3));a,b,q=p[ix[:,0]],p[ix[:,1]],p[ix[:,2]];fn=np.cross(b-a,q-a)
    for j in range(3):np.add.at(N,inv[ix[:,j]],fn)
    N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-12;N=N[inv];h=p[:,1]/p[:,1].max()
    w={'hiker':.40*sm(.60,.78,h)+.55*sm(.84,.89,h),'female':.40*sm(.60,.76,h)+.55*sm(.82,.87,h),'man':.22*sm(.45,.68,h)+.7*sm(.74,.80,h),'photo':.5*sm(.32,.55,h),'crowd':0*h}[n]
    if cell is not None:uv=(uv+np.array(cell))/2
    R=8 if n=='crowd' else 4
    print(n,l,'bbox',p.min(0).round(2),p.max(0).round(2))
    return dict(r=R,n=len(p),p=b64(np.round(p/R*32767).clip(-32767,32767).astype('<i2').tobytes()),q=b64(np.round(N*127).astype('i1').tobytes()),u=b64(np.round(uv*65535).clip(0,65535).astype('<u2').tobytes()),w=b64(np.round(w*255).astype('u1').tobytes()),i=b64(ix.astype('<u2').tobytes()))
REF={}
for n in SM+['crowd']:
    v=np.load(f'{n}_0.npz')['v'];y0=v[:,1].min();top=v[:,1].max();s=4.7 if n=='crowd' else H[n]/(top-y0);p=np.stack([-v[:,2],v[:,1]-y0,v[:,0]],1)*s;hd=p[:,1]>(.55 if n=='photo' else .86)*p[:,1].max();c=((p[hd].min(0)+p[hd].max(0))/2)[[0,2]] if n!='crowd' else ((p.min(0)+p.max(0))/2)[[0,2]];REF[n]=(y0,s,c)
def jpg(im,q):return b64(cv2.imencode('.jpg',im,[cv2.IMWRITE_JPEG_QUALITY,q])[1].tobytes())
for l,S in((0,512),(1,192)):
    A=np.zeros((2*S,2*S,3),'u1');M=np.zeros((2*S,2*S,3),'u1')
    for k,n in enumerate(SM):
        x,y=k%2,k//2;A[y*S:y*S+S,x*S:x*S+S]=cv2.imread(f'{n}_{l}.png');M[y*S:y*S+S,x*S:x*S+S]=cv2.imread(f'{n}_{l}_m.png');O['m'][f'{n}{l}']=geo(n,l,(x,y))
    O['t'][f's{l}']=jpg(A,84);O['t'][f'k{l}']=jpg(cv2.resize(M,(S,S),interpolation=cv2.INTER_AREA),80);O['m'][f'crowd{l}']=geo('crowd',l,None);O['t'][f'c{l}']=jpg(cv2.imread(f'crowd_{l}.png'),82)
js='/* (RALLY 4, STAFF PREVIEW ONLY) people at the stage: made from the models Jon had generated in Tripo (hiker, woman with phone, man in a chair, photographer, a group), reduced and baked by tools/rally-v1/people. p: place, q: which way it faces, u: where in the picture, w: how far it turns with a passing car */\nwindow.TGKPeople = '+json.dumps(O,separators=(',',':'))+';\n';open('/home/claude/rel/tools/rally-v1/rally_people_data.js','w').write(js);print(len(js),{k:len(v) for k,v in O['t'].items()})
