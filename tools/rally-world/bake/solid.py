import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import gl,bpy,numpy as np,json,cv2,cc
S='/tmp/work/src/%s/1k/%s_1k.gltf'
L=[('rock_moss_set_01',None,340),('rock_moss_set_02',None,260),('boulder_01',None,340),('tree_stump_01',None,520),('tree_stump_02',None,520),('dead_tree_trunk',None,220),('dead_tree_trunk_02',None,520),('root_cluster_01',None,900),('rock_face_01',None,800),('rock_face_02',None,700),('dry_branches_medium_01',None,70),('bark_debris_01',[0],40)]
if len(sys.argv)>1 and sys.argv[1]=='dry': L=[('namaqualand_boulder_02',None,360),('namaqualand_boulder_03',None,340),('namaqualand_boulder_04',None,340),('namaqualand_boulder_05',None,340),('namaqualand_boulder_06',None,340),('namaqualand_boulders_01',None,220),('namaqualand_cliff_01',None,900),('namaqualand_cliff_02',None,1100),('dead_quiver_trunk',None,160),('dead_quiver_branch_01',None,90),('coast_rocks_05',None,700),('namaqualand_rocks_01',[0,1],90)]
out=[];tex=[]
for n,only,nt in L:
    P=gl.load(S%(n,n));ti=len(tex);tex.append(P[0]['tex'])
    for i,p in enumerate(P):
        if only and i not in only: continue
        me=bpy.data.meshes.new('m');v,inv=np.unique(np.round(p['pos'],5),axis=0,return_inverse=True);inv=inv.ravel();I=inv[p['idx']];ok=(I[:,0]!=I[:,1])&(I[:,1]!=I[:,2])&(I[:,0]!=I[:,2]);I=I[ok];me.from_pydata(v.tolist(),[],I.tolist());uvl=me.uv_layers.new(name='u');uu=p['uv'][p['idx'][ok].ravel()];
        if len(uvl.data)!=len(uu): print('skip uv mismatch',n,i,len(uvl.data),len(uu))
        uvl.data.foreach_set('uv',uu.ravel()[:len(uvl.data)*2]);ob=bpy.data.objects.new('o',me);bpy.context.collection.objects.link(ob);m=ob.modifiers.new('d','DECIMATE');m.ratio=min(1,nt/len(I));m.use_collapse_triangulate=True
        dg=bpy.context.evaluated_depsgraph_get();e=ob.evaluated_get(dg).to_mesh();e.calc_loop_triangles();e.corner_normals
        vs=np.array([x.co[:] for x in e.vertices],np.float32);nn=np.array([x.normal[:] for x in e.vertices],np.float32);ul=e.uv_layers[0].data;tri=[];seen={};V=[]
        for t in e.loop_triangles:
            for li,vi in zip(t.loops,t.vertices):
                k=(vi,round(ul[li].uv[0],3),round(ul[li].uv[1],3))
                if k not in seen: seen[k]=len(V);V.append((*vs[vi],*nn[vi],k[1],k[2]))
                tri.append(seen[k])
        V=np.array(V,np.float32);c=(V[:,:3].max(0)+V[:,:3].min(0))/2;V[:,0]-=c[0];V[:,2]-=c[2];V[:,1]-=V[:,1].min();out.append(dict(n=n,i=i,t=ti,v=V,x=np.array(tri,np.uint16),sz=np.ptp(V[:,:3],axis=0).round(2).tolist()));print(n,i,len(I),'->',len(tri)//3,len(V),out[-1]['sz'],flush=True);bpy.data.objects.remove(ob)
import pickle;pickle.dump((out,tex),open('/tmp/work/bake/solid%s.pkl'%('_dry' if len(sys.argv)>1 else ''),'wb'))
