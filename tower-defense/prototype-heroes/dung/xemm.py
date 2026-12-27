# python xemm.py <ra.jpg> <thư mục t/...> : ảnh có màu năm góc + cận mặt
import sys,os; os.chdir('/hy'); sys.path.insert(0,'chay')
import numpy as np,cv2; from mau3 import ras,rm
d=sys.argv[2]; Z=np.load(d+'/uv.npz'); v,F,n,uv=Z['v'].astype(float),Z['f'].astype(int),Z['n'].astype(float),Z['uv']; t=cv2.imread(d+'/mau.jpg').astype(np.float32); S=t.shape[0]; O=[]
for a,k in((0,0),(40,0),(90,0),(180,0),(-30,1),(20,1)):
    b=np.radians(a); M=np.array([[np.cos(b),0,-np.sin(b)],[0,1,0],[np.sin(b),0,np.cos(b)]]); p=v@M.T; q=n@M.T; H=900; W=[520,480,300,520][[0,40,90,180].index(a)] if not k else 640; s=440/(v[:,1].max()/2) if not k else (1700 if v[:,1].max()>1.5 else 2600); cy=v[:,1].max()/2 if not k else v[:,1].max()-(.24 if v[:,1].max()>1.5 else .16); o,zb=ras(np.stack([p[:,0]*s+W/2,450-(p[:,1]-cy)*s],1),F,W,H,np.c_[q,uv],z=p[:,2]); g=zb>-1e8; l=np.clip(o[...,:3]@np.array([-.3,.45,.84]),0,1)*.55+.5; c=rm(t,o[g][:,3:]*S); im=np.full((H,W,3),70.); im[g]=np.clip(c*l[g][:,None],0,255); O.append(im)
cv2.imwrite(sys.argv[1],np.hstack(O).astype(np.uint8))
