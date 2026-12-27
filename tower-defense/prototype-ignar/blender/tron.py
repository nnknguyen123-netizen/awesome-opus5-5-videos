import numpy as np,cv2,shutil
W0='/lam/doi/web/'; import os; G='goc/'; os.makedirs(G,exist_ok=True)
for k in('mau','pbr'):
    if not os.path.exists(G+k+'.jpg'): shutil.copy(W0+f'ig-{k}.jpg',G+k+'.jpg')
A=np.load('ao.npz'); Z=np.load('to.npz'); t,c=A['t'].clip(0,1),A['c'].clip(0,1)
k=(c<.06)&(np.arange(2048)[None]<1400)&(np.arange(2048)[:,None]>75); k=cv2.dilate(k.astype('u1'),np.ones((41,41))); c=np.where(k>0,cv2.inpaint((cv2.resize(c,(512,512))*255).astype('u1'),cv2.resize(k,(512,512)),5,cv2.INPAINT_TELEA)[np.arange(2048)[:,None]//4,np.arange(2048)[None]//4]/255.,c).astype('f4'); c=cv2.GaussianBlur(c,(0,0),2)
m=cv2.imread(G+'mau.jpg').astype('f4'); p=cv2.imread(G+'pbr.jpg'); H=m.shape[0]; a=cv2.resize(t,(H,H)); cav=np.clip((a-.25)/.6,0,1)**.8; m*=(.5+.5*cav)[...,None]; cv2.imwrite('ra_ig-mau.jpg',m.clip(0,255),[1,90])
p2=p.copy(); p2[...,2]=(cv2.resize(t,p.shape[:2][::-1])*255).clip(0,255); cv2.imwrite('ra_ig-pbr.jpg',p2,[1,90]); print('pbr R gốc',p[...,2].mean(),p[...,2].std(),H)
C=Z['C'][...,::-1]*(.26+.84*np.clip((c-.12)/.75,0,1))[...,None]; al=(Z['AL']*255).astype('u1'); al=cv2.GaussianBlur(al,(0,0),.8)
cv2.imwrite('ra_ig-vai.webp',np.dstack([C.clip(0,255).astype('u1'),al]),[cv2.IMWRITE_WEBP_QUALITY,88])
E=cv2.resize(Z['EM'][...,::-1],(1024,1024),interpolation=cv2.INTER_AREA); cv2.imwrite('ra_ig-vaisang.jpg',E,[1,88])
h=cv2.GaussianBlur(Z['HT'].astype('f4'),(0,0),.8); gx=cv2.Sobel(h,5,1,0)*1.1; gy=cv2.Sobel(h,5,0,1)*1.1; n=np.dstack([-gx,-gy,np.ones_like(h)]); n/=np.linalg.norm(n,axis=2,keepdims=True); n=cv2.resize(n,(1024,1024),interpolation=cv2.INTER_AREA); n[...,1]*=-1; cv2.imwrite('ra_ig-vainoi.jpg',((n[...,::-1]*.5+.5)*255).clip(0,255),[1,90])
r=np.dstack([Z['MT']*255,Z['RG']*255,c*255]); cv2.imwrite('ra_ig-vaipbr.jpg',cv2.resize(r,(1024,1024),interpolation=cv2.INTER_AREA).clip(0,255),[1,88])
