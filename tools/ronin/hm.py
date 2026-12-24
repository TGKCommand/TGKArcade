import sys;sys.path.insert(0,'/tmp/work/r4/s')
import numpy as np,cv2
exec(open('/tmp/work/r4/s/view.py').read())
V,T,U=car('c0');k=6.72;V=np.c_[-V[:,0]*k,(V[:,1]+.1105)*k*.975,-V[:,2]*k]
def cam(yaw,pit,box,ppm,clay):
    a=np.radians(yaw);b=np.radians(pit);R=np.array([[np.cos(a),0,-np.sin(a)],[0,1,0],[np.sin(a),0,np.cos(a)]]);Q=np.array([[1,0,0],[0,np.cos(b),-np.sin(b)],[0,np.sin(b),np.cos(b)]]);W=(V-np.array([0,.85,1.5]))@R.T@Q.T
    return view(np.ascontiguousarray(W),T,U,'front',box,ppm,clay)[0]
if __name__=='__main__':
    o=[cam(y,p,(-1.1,1.1,-.75,.75),400,c) for y,p,c in((0,50,1),(0,50,0),(-35,25,1),(-35,25,0))]
    cv2.imwrite('/tmp/work/r4/hm.jpg',np.vstack([np.hstack(o[:2]),np.hstack(o[2:])]))
