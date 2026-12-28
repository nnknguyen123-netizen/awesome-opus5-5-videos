# python bongkhe.py <tên> [vũ khí...]: nướng bóng khe cho thân, trộn nhẹ vào ảnh màu, ghi kênh R của ảnh pbr
import sys; from chung import *; import cv2
t=sys.argv[1]; S0=int(os.environ.get('CO','2048')); m,P=doc(t); d=P[0][1]; a=ao(d,[],1024,40,.22); a=cv2.bilateralFilter(a.astype('f4'),5,.2,2); np.savez_compressed(f'{LAM}{t}-ao.npz',a=(a*255).clip(0,255).astype('u1'))
im=cv2.imread(f'{T3}{t}/mau.jpg').astype('f4'); p=cv2.imread(f'{T3}{t}/pbr.jpg'); up=lambda s:cv2.resize(a,(s,s),interpolation=cv2.INTER_CUBIC).clip(0,1); cav=np.clip((up(im.shape[0])-.22)/.6,0,1)**.8
# da mặt giữ sáng: chỗ màu da chỉ đậm nhẹ
hs=cv2.cvtColor(im.astype('u1'),cv2.COLOR_BGR2HSV); da=cv2.GaussianBlur(((hs[...,0]<20)&(hs[...,1]>45)&(hs[...,1]<170)&(hs[...,2]>110)).astype('f4'),(0,0),5); k=.5-.22*da; im*=(1-k+k*cav)[...,None]; cv2.imwrite(f'{LAM}{t}-mau.jpg',cv2.resize(im.clip(0,255).astype('u1'),(S0,S0),interpolation=cv2.INTER_AREA),[1,86])
p[...,2]=(up(p.shape[0])*255); cv2.imwrite(f'{LAM}{t}-pbr.jpg',cv2.resize(p,(S0//2,S0//2),interpolation=cv2.INTER_AREA),[1,86]); print(t,'bóng khe',a.mean().round(2))
