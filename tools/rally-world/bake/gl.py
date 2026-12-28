# reads a glTF as data only -> list of (material name, pos, nrm, uv, idx, node offset, mesh name)
import json,os,numpy as np
CT={5123:np.uint16,5125:np.uint32,5126:np.float32,5121:np.uint8}
def load(p):
    d=os.path.dirname(p);j=json.load(open(p));bufs=[np.memmap(os.path.join(d,b['uri']),dtype=np.uint8,mode='r') for b in j['buffers']]
    def acc(i):
        a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];n={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[a['type']];t=CT[a['componentType']]
        o=v.get('byteOffset',0)+a.get('byteOffset',0);sz=a['count']*n*np.dtype(t).itemsize
        assert not v.get('byteStride') or v['byteStride']==n*np.dtype(t).itemsize
        r=np.frombuffer(bufs[v['buffer']][o:o+sz].tobytes(),dtype=t);return r.reshape(-1,n) if n>1 else r
    out=[]
    for nd in j['nodes']:
        if 'mesh' not in nd: continue
        m=j['meshes'][nd['mesh']]
        for q in m['primitives']:
            A=q['attributes'];pos=acc(A['POSITION']).astype(np.float32)
            if 'scale' in nd: pos=pos*np.array(nd['scale'],np.float32)
            N=acc(A['NORMAL']).astype(np.float32)
            if 'rotation' in nd:
                x,y,z,w=nd['rotation'];R=np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]],np.float32)
                pos=pos@R.T;N=N@R.T
            mt=j['materials'][q['material']]
            tx=mt.get('pbrMetallicRoughness',{}).get('baseColorTexture');uri=j['images'][j['textures'][tx['index']]['source']]['uri'] if tx else None
            out.append(dict(mesh=m['name'],node=nd.get('name'),mat=mt['name'],alpha=mt.get('alphaMode'),tex=os.path.join(d,uri) if uri else None,pos=pos,nrm=N,uv=(acc(A['TEXCOORD_0']).astype(np.float32) if 'TEXCOORD_0' in A else np.c_[np.arctan2(N[:,0],N[:,2])*.16,pos[:,1]*.6].astype(np.float32)),idx=acc(q['indices']).astype(np.uint32).reshape(-1,3),t=nd.get('translation',[0,0,0])))
    return out
