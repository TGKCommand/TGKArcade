import sys;sys.path.insert(0,'/tmp/work/grey/s')
from view import *
def two():
    Y,T,U=car('two');s=4.54/.4683;V=Y*s;V[:,1]-=V[:,1].min();V[:,2]-=(V[:,2].max()+V[:,2].min())/2
    k=2.68/2.71;V=V*[k,k*.965,k];V[:,2]-=.045*k;return V,T,U
