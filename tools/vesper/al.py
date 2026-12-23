import numpy as np
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
from scipy.spatial import cKDTree
from scipy.optimize import minimize
P=np.fromfile('P.f64').reshape(-1,3);I=np.fromfile('I.f64').astype(np.int64).reshape(-1,3);U=np.fromfile('U.f64').reshape(-1,2)
_,w=np.unique(np.round(P,5),axis=0,return_inverse=True);w=w.ravel();W=w[I];n=w.max()+1
c=coo_matrix((np.ones(len(W)*2),(np.r_[W[:,0],W[:,1]],np.r_[W[:,1],W[:,2]])),shape=(n,n));_,lab=connected_components(c,directed=False);tl=lab[W[:,0]];cnt=np.bincount(tl)
B=[]
for q in np.argsort(-cnt)[:12]:
    p=P[I[tl==q]].reshape(-1,3);B.append((q,cnt[q],p.min(0),p.max(0)));print(q,cnt[q],np.round(p.max(0)-p.min(0),3),np.round(p.min(0),3))
def pick(dim):
    return min(B,key=lambda b:np.abs(b[3]-b[2]-dim).sum())
rng=np.random.default_rng(1)
for name,dim in(('two',[.215,.155,.468]),('one',[.463,.168,.24]),('five',[.384,.138,.313]),('four',[.389,.142,.336])):
    q,_,lo,hi=pick(np.array(dim));T=I[tl==q];v,ix=np.unique(T,return_inverse=True);X=P[v]-(lo+hi)/2;T=ix.reshape(-1,3)
    S=X[rng.choice(len(X),9000,replace=False)];t=cKDTree(S)
    def cost(p):
        a,x0=p;nx=np.array([np.cos(a),0,-np.sin(a)]);M=S-2*(S@nx-x0)[:,None]*nx;d,_=t.query(M,distance_upper_bound=.03);return np.minimum(d,.008).mean()
    G=[(cost((a,0)),a) for a in np.linspace(-np.pi/2,np.pi/2,121)];G.sort()
    # the long axis decides between side-to-side and front-to-back symmetry
    best=None
    for _,a in G[:12]:
        r=minimize(cost,[a,0],method='Nelder-Mead',options=dict(xatol=1e-5,fatol=1e-8,initial_simplex=[[a,0],[a+.03,0],[a,.006]]));a_,x0=r.x;ln=np.ptp(X@np.array([np.sin(a_),0,np.cos(a_)]));wd=np.ptp(X@np.array([np.cos(a_),0,-np.sin(a_)]))
        if ln>wd and (best is None or r.fun<best[0]):best=(r.fun,a_,x0,ln,wd)
    f,a,x0,ln,wd=best;nx=np.array([np.cos(a),0,-np.sin(a)]);nz=np.array([np.sin(a),0,np.cos(a)]);Y=np.c_[X@nx-x0,X[:,1],X@nz]
    print(name,'sym err',round(f,5),'yaw',round(a,3),'L W H',np.round([ln,wd,np.ptp(X[:,1])],4),'H/L',round(np.ptp(X[:,1])/ln,3));np.savez(name+'.npz',Y=Y,T=T,U=U[v])
