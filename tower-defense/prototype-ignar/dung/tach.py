# tách nền xám phẳng, ghi PNG trong suốt
import sys,numpy as np,cv2
from scipy import ndimage as nd
im=cv2.imread(sys.argv[1]).astype(np.float32); H,W,_=im.shape
for i,n in enumerate(['front','back']):
    a=im[:,i*640:(i+1)*640]; bg=cv2.GaussianBlur(np.repeat(np.median(np.concatenate([a[:,:40],a[:,-40:]],1),1,keepdims=True),640,1),(0,0),9)
    d=np.abs(a-bg).max(-1); m=d>22; lab,k=nd.label(m); s=nd.sum(m,lab,range(1,k+1)); m=lab==1+np.argmax(s); m=nd.binary_fill_holes(m)&~((d<9)); 
    lab,k=nd.label(m); s=nd.sum(m,lab,range(1,k+1)); m=lab==1+np.argmax(s); al=cv2.GaussianBlur(m.astype(np.float32),(0,0),.7)
    ys,xs=np.where(m); print(n,xs.min(),xs.max(),ys.min(),ys.max(),m.mean().round(3)); cv2.imwrite(f'w/{n}.png',np.dstack([a,al*255]).astype(np.uint8))
