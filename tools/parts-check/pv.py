import cv2,json,sys,numpy as np
out,cars,slots,cols=sys.argv[1],sys.argv[2].split(','),sys.argv[3].split(','),int(sys.argv[4]);t=[]
for c in cars:
    for s in slots:
        for o,f in json.load(open(f'{out}/{c}_{s}.json')):
            i=cv2.resize(cv2.imread(f),(460,288),interpolation=3);cv2.putText(i,f'{c} {o}',(6,20),0,.6,(0,0,255),2);t.append(i)
while len(t)%cols:t.append(t[0]*0)
cv2.imwrite(sys.argv[5],np.vstack([np.hstack(t[k:k+cols]) for k in range(0,len(t),cols)]))
