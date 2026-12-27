import cv2,numpy as np
from scipy import ndimage as nd
O=[]
for n in('front','back'):
    im=cv2.imread(f'w/{n}4.png'); a=cv2.imread(f'w/{n}.png',-1)[:,104:536,3]; a=cv2.resize(a,None,fx=4,fy=4,interpolation=cv2.INTER_CUBIC).clip(0,255).astype(float); H,W=a.shape; Y,X=np.mgrid[:H,:W]; cx=863
    for part in('t','c'):
        m=a.copy()
        if part=='t':
            hd=np.zeros((H,W),np.uint8); cv2.fillPoly(hd,[np.array([[cx-235,0],[cx-235,300],[cx-190,395],[cx-150,425],[cx,470 if n=='front' else 400],[cx+150,425],[cx+190,395],[cx+235,300],[cx+235,0]])],1); m[hd>0]=0; m[1690:]=0
            r=(300,1700,0,1728)
        else:
            sk=np.zeros((H,W),np.uint8); cv2.fillPoly(sk,[np.array([[0,0],[W,0],[W,1500],[cx+400,1640],[cx+370,1625],[cx+230,1520],[cx+118,1470],[cx+118,1590],[cx,1690],[cx-118,1590],[cx-118,1470],[cx-230,1520],[cx-370,1625],[cx-400,1640],[0,1500]])],1); m[sk>0]=0; m[:1450]=0; m[(np.abs(X-cx)>480)]=0
            r=(1400,2880,cx-600,cx+600)
        lab,k=nd.label(m>128); s=nd.sum(m>128,lab,range(1,k+1)); keep=np.isin(lab,1+np.where(s>20000)[0]); m*=nd.binary_dilation(keep,iterations=2); q=np.dstack([im,m]).astype(np.uint8)[r[0]:r[1],r[2]:r[3]]; cv2.imwrite(f'w/{part}{n}.png',q); mm=q[...,3:]/255.; ys,xs=np.where(q[...,3]>0); print(part,n,xs.min()+r[2],xs.max()+r[2],ys.min()+r[0],ys.max()+r[0]); O.append(cv2.resize(q[...,:3]*mm+np.array([60,200,60])*(1-mm),(480,480)))
cv2.imwrite('w/tc.png',np.hstack(O).astype(np.uint8))
