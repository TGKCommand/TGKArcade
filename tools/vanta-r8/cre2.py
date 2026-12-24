import numpy as np

def hk(P,w,hs):
    P=np.array(P,float)[:,::-1];t=np.unique(np.r_[np.arange(P[-1,1],P[0,1],.05),P[:,1]])[::-1];return dict(p=[[round(float(np.interp(-z,-P[:,1],P[:,0])),4),round(float(z),4),round(float(np.interp(-z,-P[:,1],hs)),5)] for z in t],w=w)
# the ridge over each front wheel: from the lamp's inner corner to the mirror
_c=[(2.07,.500),(2.02,.512),(1.95,.535),(1.85,.575),(1.7,.632),(1.55,.670),(1.4,.700),(1.25,.730),(1.12,.757),(1.05,.772)]
_v=[(2.02,.300),(1.92,.328),(1.78,.367),(1.6,.414),(1.4,.465),(1.25,.503),(1.12,.535)]
of=lambda L,d:[(z,round(x+d,4)) for z,x in L]
from scipy.interpolate import PchipInterpolator as _PC, make_interp_spline as _MS
def stp(L,hs,h,prof,m,sg=1):
    z=np.array([q[0] for q in L])[::-1];x=np.array([q[1] for q in L])[::-1];hh=np.array(hs)[::-1];t=np.arange(.90,2.34,.015);c0=np.polyfit(z,x,3);cl=lambda v:float(np.polyval(c0,np.clip(v,z[0],z[-1]))+np.polyval(np.polyder(c0),np.clip(v,z[0],z[-1]))*(v-np.clip(v,z[0],z[-1])));return dict(w=.12,sg=sg,p=[[round(cl(v),5),round(float(v),4),round(float(h*_PC(np.r_[z[0]-.06,z,z[-1]+.03],np.r_[0,hh,0])(np.clip(v,z[0]-.06,z[-1]+.03))),5)] for v in t],q=prof,m=m)
_pr=[[-.110,0],[-.060,.20],[-.025,.62],[-.010,.92],[0,1.0],[.007,.90],[.018,.30],[.028,-.22],[.037,-.42],[.047,-.42],[.070,-.16],[.105,0]]
_mm=[-.060,-.035,-.018,-.008,-.002,.003,.008,.013,.019,.025,.032,.040,.052,.075]
HCO=[stp(_c,[0,.35,.75,1,1,1,1,.95,.75,.45],.019,_pr,_mm),stp(_v,[0,.15,.55,1,1,.85,.4],.012,_pr,_mm,-1)]
HC=[]
def ln(P,w,h,f=.08,step=.06):
    P=np.array(P,float);s_=np.r_[0,np.cumsum(np.hypot(*np.diff(P,axis=0).T))];t=np.unique(np.r_[np.arange(0,s_[-1],step),s_]);k=h*np.clip(t/max(f,1e-6),0,1)*np.clip((s_[-1]-t)/max(f,1e-6),0,1) if f else np.full(len(t),h);return dict(p=[[round(float(np.interp(v,s_,P[:,0])),4),round(float(np.interp(v,s_,P[:,1])),4),round(float(q),5)] for v,q in zip(t,k)],w=w)
LN_=5.6489
CR=[
 ln([(1.70,.792),(2.2,.772),(2.7,.760),(3.0,.757),(3.34,.757),(3.85,.768),(4.06,.766)],.032,.010,.25),   # the shoulder
 ln([(1.95,.745),(2.2,.738),(2.7,.724),(3.0,.720),(3.276,.720)],.032,-.008,.25),
 ln([(4.66,.482),(4.95,.480),(LN_-.0,.480)],.040,.011,0),      # the shelf over the rear bumper
]
TRK=[];CH=None;RG_=None
CT=[dict(w=.030,p=[[.498,.215,0],[.505,.250,.009],[.530,.36,.011],[.549,.44,.011],[.562,.505,.010],[.566,.545,.003],[.566,.56,0]])]
from car0 import YT as _YT0
_e=lambda d:(lambda a:float(np.interp(a,*np.array(_YT0).T))-d)
def ex_(ks,cols,y):
    o=[]
    for c,y_ in zip(cols,y):o.append([[round(float(a),4),round(float(y_(a) if callable(y_) else y_),4),round(float(np.interp(a,ks,c)),4)] for a in np.unique(np.r_[np.arange(ks[0],ks[-1],.05),ks])])
    return o
_k=[0,.35,.45,.55,.65,.75,.85,.95,1.1,1.25]
_R=[[-.052,-.047,-.053,-.068,-.088,-.098,-.100,-.098,-.070,-.040],
 [-.036,-.031,-.040,-.052,-.070,-.078,-.082,-.078,-.046,-.020],
 [-.022,-.018,-.012,-.022,-.040,-.038,-.034,-.030,-.010,.0],
 [-.012,-.008,.004,.004,-.016,-.014,-.010,-.008,.004,.006],
 [-.006,-.002,.014,.028,.012,.018,.021,.020,.016,.010],
 [-.004,0,.014,.026,-.004,-.002,.002,.006,.010,.008],
 [0,.002,.014,.022,-.002,-.002,0,.004,.006,.006],
 [.012,.014,.022,.026,.018,.016,.014,.012,.010,.006],
 [.014,.016,.022,.024,.018,.016,.012,.010,.006,.004],
 [-.018,-.016,-.012,-.010,-.014,-.016,-.018,-.02,-.02,-.02]]
FZ=[dict(w=[-2,-1,1.05,1.25],k=ex_(_k,_R,[_e(.010),_e(.036),.585,.545,.513,.497,.262,.238,.205,.150]))]
def tent(L,a,y,curv=False):
    sh=np.shape(a);a=np.ravel(np.broadcast_arrays(a,y)[0]).astype(float);y=np.ravel(np.broadcast_arrays(np.empty(sh),y)[1]).astype(float) if np.shape(y)!=sh else np.ravel(y).astype(float);o=np.zeros(len(a))
    for c in L:
        p=np.array(c['p']);w=c['w'];best=np.full(len(a),1e9);h=np.zeros(len(a))
        for A_,B_ in zip(p[:-1],p[1:]):
            d=B_[:2]-A_[:2]
            if d@d<1e-12:continue
            t=np.clip(((a-A_[0])*d[0]+(y-A_[1])*d[1])/(d@d),0,1);r=np.hypot(a-A_[0]-t*d[0],y-A_[1]-t*d[1]);k=r<best;best[k]=r[k];h[k]=(A_[2]+t*(B_[2]-A_[2]))[k]
        if curv:o+=np.where(best<w,2*h/w**2,0);continue
        o+=h*np.clip(1-np.sqrt(best**2+.0015**2)/w,0,1)**2
    return o.reshape(sh)
