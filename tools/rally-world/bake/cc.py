import numpy as np
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
def comps(p,dec=4):
    n=len(p['pos']);q=np.round(p['pos'],dec);_,inv=np.unique(q.view([('',q.dtype)]*3).ravel(),return_inverse=True);inv=inv.ravel();I=inv[p['idx']]
    g=coo_matrix((np.ones(len(I)*2,np.int8),(np.r_[I[:,0],I[:,1]],np.r_[I[:,1],I[:,2]])),shape=(n,n));k,l=connected_components(g,False);l=l[inv];_,l=np.unique(l,return_inverse=True);return l.ravel()
