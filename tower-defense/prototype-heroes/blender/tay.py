"""Hạ màu đỏ gắt ở bàn tay trần về màu da. python tay.py <thư mục web nguồn json/bin> <thư mục có <tên>-mau.jpg> <tên> ..."""
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import numpy as np,cv2; from chung import doc; from ras import ras
W,D=sys.argv[1].rstrip('/')+'/',sys.argv[2]
for t in sys.argv[3:]:
    m,P=doc(t,W); d=dict(P)['than']; ix=[i for i,b in enumerate(m['bones']) if b['name'][:4]=='hand' or b['name'][:5]=='wrist']; w=(d['w']*np.isin(d['i'],ix)).sum(1)/255.; I=cv2.imread(f'{D}/{t}-mau.jpg'); S=I.shape[0]
    q,z=ras((d['u']/65535.*S).astype('f4'),d['f'].astype(int),S,S,w[:,None].astype('f4')); k=np.where(z>-1e8,q[...,0],0).astype('f4'); k=cv2.dilate(k,np.ones((5,5))); h=cv2.cvtColor(I.astype('f4')/255,cv2.COLOR_BGR2HSV); H=np.where(h[...,0]>180,h[...,0]-360,h[...,0]); r=np.clip((H+25)/8,0,1)*np.clip((24-H)/8,0,1)*np.clip((h[...,1]-.42)/.12,0,1)*np.clip((h[...,2]-.22)/.12,0,1); k=cv2.GaussianBlur((k>.45)*r.astype('f4'),(0,0),S/1000)
    s=h.copy(); s[...,0]=np.clip(H+7,14,24); s[...,1]=np.minimum(h[...,1]*.62,.50); s[...,2]=np.clip(h[...,2]*1.12,0,1); o=cv2.cvtColor(s,cv2.COLOR_HSV2BGR)*255; cv2.imwrite(f'{D}/{t}-mau.jpg',(I*(1-k[...,None])+o*k[...,None]).clip(0,255).astype('u1'),[1,93]); print(t,round(float((k>.5).mean()),4))
