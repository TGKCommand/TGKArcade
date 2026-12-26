import cv2,numpy as np,base64
i=cv2.imread('im_STARTER_WM_IMG.png',-1).astype(int);b,g,r,a=[i[:,:,k] for k in range(4)]
teal=(g>130)&(r<120)&(a>200); white=(np.minimum(np.minimum(r,g),b)>150)&(a>200)
n,L,st,_=cv2.connectedComponentsWithStats(white.astype('u1'),connectivity=8)
keep=np.zeros_like(white)
for k in range(1,n):
    x,y,w,h,ar=st[k]
    if w<200 and ar>60 and y>30 : keep|=L==k
m=teal|keep
# soft edge: supersample smooth
M=cv2.resize((m*255).astype('u1'),(2048,322),interpolation=cv2.INTER_CUBIC);M=cv2.GaussianBlur(M,(0,0),2.2);M=np.clip((M.astype(float)-90)*255/75,0,255);M=cv2.resize(M.astype('u1'),(1024,161),interpolation=cv2.INTER_AREA)
ys,xs=np.where(M>40);print(xs.min(),xs.max(),ys.min(),ys.max(),n)
M=M[ys.min():ys.max()+1,xs.min():xs.max()+1];tx=np.where(teal)[1].max()-xs.min();print(M.shape,'tgk to',tx)
o=np.zeros(M.shape+(2,),'u1');from PIL import Image
im=Image.fromarray((M//17*17).astype('u1'));z=Image.merge('LA',(Image.new('L',im.size,255),im)).convert('RGBA');z=z.quantize(16);z.save('wm1.png');import os;print(os.path.getsize('wm1.png'))
c=np.full(M.shape,90,'u1');cv2.imwrite('wm1v.png',np.maximum(c,M))
T=cv2.resize((teal*255).astype('u1'),(2048,322),interpolation=cv2.INTER_CUBIC);T=cv2.GaussianBlur(T,(0,0),2.2);T=np.clip((T.astype(float)-90)*255/75,0,255);T=cv2.resize(T.astype('u1'),(1024,161),interpolation=cv2.INTER_AREA);ys,xs=np.where(T>40);T=T[ys.min():ys.max()+1,xs.min():xs.max()+1]
im=Image.fromarray((T//17*17).astype('u1'));z=Image.merge('LA',(Image.new('L',im.size,255),im)).convert('RGBA').quantize(16);z.save('wm2.png');print(T.shape,os.path.getsize('wm2.png'))
