# python goi.py <thư mục .npy của ve.py> <tệp ra không đuôi, vd web/khoi-no> <cột> <khung,...|a-b> [kiểu, như khi.py] : ghép các khung thành một ảnh webp. Kiểu cháy hoài: 8 khung cuối trộn dần vào đầu để lặp không giật
import sys,json,numpy as np; from PIL import Image
VAO,RA,C=sys.argv[1],sys.argv[2],int(sys.argv[3]); KI=sys.argv[5] if len(sys.argv)>5 else 'no'; q=sys.argv[4].split('-'); K=list(range(int(q[0]),int(q[1])+1)) if len(q)>1 else [int(a) for a in q[0].split(',')]; CO,CAO,TAM=dict(no=(5.2,5.2,1.55),cot=(3.4,6.8,2.75),chay=(2.1,2.8,1.08),loc=(3.5,5.0,2.1),phun=(2.2,5.5,2.6))[KI]; LAP=KI in('chay','loc','phun'); M=8.; A=[np.load(f'{VAO}/k{k:02d}.npy').astype('f4') for k in K]; h,n=A[0].shape[:2]
if LAP: N=len(A)-8; A=[A[i]*((i+1)/9)+A[N+i]*(1-(i+1)/9) if i<8 else A[i] for i in range(N)]; K=K[:N]
H=-(-len(K)//C); O=np.zeros((H*h,C*n,4),'f4')
y,x=np.mgrid[:h,:n].astype('f4'); y,x=y/(h-1)*2-1,x/(n-1)*2-1; vien=np.clip((1-np.maximum(abs(x),abs(y)))/.05,0,1)[...,None]  # mép ảnh luôn trong suốt
for i,a in enumerate(A): O[i//C*h:i//C*h+h,i%C*n:i%C*n+n]=np.where(a.max(-1,keepdims=True)<.006,0,a)*vien
O[...,:3]=(np.clip(O[...,:3],0,M)/M)**(1/3); O[...,3]=np.clip(O[...,3],0,1); Image.fromarray((O*255+.5).astype('u1'),'RGBA').save(RA+'.webp',quality=86,method=6,exact=True,alpha_quality=90)
json.dump(dict(cot=C,hang=H,khung=K,max=M,co=CO,cao=CAO,tam=TAM,lap=LAP),open(RA+'.json','w')); print(O.shape)
