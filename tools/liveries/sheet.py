import cv2,sys,numpy as np
out,cols,w=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]);t=[]
for f in sys.argv[4:]:
    i=cv2.imread(f);i=cv2.resize(i,(w,int(i.shape[0]*w/i.shape[1])),interpolation=3);cv2.putText(i,f.split('/')[-1][:-4],(8,22),0,.55,(0,0,255),2);t.append(i)
while len(t)%cols:t.append(t[0]*0)
cv2.imwrite(out,np.vstack([np.hstack(t[k:k+cols]) for k in range(0,len(t),cols)]))
