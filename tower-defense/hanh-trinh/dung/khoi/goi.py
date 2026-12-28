# python goi.py <thư mục .npy của ve.py> <tệp ra không đuôi, vd web/khoi-no> <cột> <khung,...> : ghép các khung thành một ảnh webp
import sys,json,numpy as np; from PIL import Image
VAO,RA,C=sys.argv[1],sys.argv[2],int(sys.argv[3]); K=[int(a) for a in sys.argv[4].split(',')]; M=8.; A=[np.load(f'{VAO}/k{k:02d}.npy').astype('f4') for k in K]; n=A[0].shape[0]; H=-(-len(K)//C); O=np.zeros((H*n,C*n,4),'f4')
y,x=np.mgrid[:n,:n]/(n-1)*2-1; vien=np.clip((1-np.maximum(abs(x),abs(y)))/.05,0,1)[...,None]  # mép ảnh luôn trong suốt
for i,a in enumerate(A): O[i//C*n:i//C*n+n,i%C*n:i%C*n+n]=np.where(a[...,3:]<.006,0,a)*vien
O[...,:3]=(np.clip(O[...,:3],0,M)/M)**(1/3); O[...,3]=np.clip(O[...,3],0,1); Image.fromarray((O*255+.5).astype('u1'),'RGBA').save(RA+'.webp',quality=86,method=6,exact=True,alpha_quality=90)
json.dump(dict(cot=C,hang=H,khung=K,max=M,co=5.2,tam=1.55),open(RA+'.json','w')); print(O.shape)
