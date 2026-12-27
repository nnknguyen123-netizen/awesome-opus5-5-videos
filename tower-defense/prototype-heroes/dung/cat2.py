# python cat2.py <tên>: cắt đầu và thân trên theo khớp, ra t/<tên>/{dau,tren}_{front,back}.png
import os,sys,json; os.chdir('/hy')
import numpy as np,cv2; from scipy import ndimage as nd
def main(t):
    K=json.load(open(f't/{t}/khop.json')); g=lambda a:np.array(K[a][:2]); m=lambda a:(g(a+'l')+g(a+'r'))/2; sh,hi,kn=m('sh'),m('hi'),m('kn'); I=cv2.imread(f't/{t}/front4.png',-1); W=I.shape[1]; cx=W/2
    C=json.load(open(f't/{t}/cat.json')) if os.path.exists(f't/{t}/cat.json') else {}
    ys=C.get('co',sh[1]-.035*1400); yb=C.get('dai',hi[1]+.42*(kn[1]-hi[1])); wh=C.get('rong',.23*1400); O=[]
    for n in('front','back'):
        I=cv2.imread(f't/{t}/{n}4.png',-1).astype(np.float32); s=1 if n=='front' else -1; al=I[...,3]; H=I.shape[0]; Y,X=np.mgrid[:H,:W]
        d=al.copy(); d[Y>ys+.10*1400-np.clip(np.abs(X-cx)-.07*1400,0,1e9)*.55]=0; d[np.abs(X-cx)>wh]=0
        b=al.copy(); b[(Y>yb)&(np.abs(X-cx)<.27*1400)]=0; b[(Y<ys-.02*1400)&(np.abs(X-cx)<wh*1.2)]=0; b[Y>yb+.25*1400]=0
        for k,a in(('dau',d),('tren',b)):
            lab,c=nd.label(a>128); z=nd.sum(a>128,lab,range(1,c+1)); a=a*nd.binary_dilation(np.isin(lab,1+np.where(z>12000)[0]),iterations=2); yy,xx=np.where(a>128); y0,y1,x0,x1=yy.min(),yy.max(),xx.min(),xx.max(); q=np.dstack([I[...,:3],a])[max(0,y0-20):y1+20,max(0,x0-20):x1+20]; f=min(1,1100/max(q.shape[:2])); cv2.imwrite(f't/{t}/{k}_{n}.png',cv2.resize(q,None,fx=f,fy=f,interpolation=cv2.INTER_AREA).round().astype(np.uint8)); C[k+n]=[int(v) for v in(x0,x1,y0,y1)]; A=q[...,3:]/255; v=q[...,:3]*A+np.array([80,200,80])*(1-A); v=cv2.resize(v,(int(v.shape[1]*500/v.shape[0]),500)); O.append(v)
        yy,xx=np.where(al>128); C['than'+n]=[int(v) for v in(xx.min(),xx.max(),yy.min(),yy.max())]
    C.update(co=float(ys),dai=float(yb),rong=float(wh)); json.dump(C,open(f't/{t}/cat.json','w')); cv2.imwrite(f't/{t}/cat.jpg',np.hstack(O).astype(np.uint8)); print(t,{k:C[k] for k in('co','dai','rong')})
if __name__=='__main__': [main(a) for a in sys.argv[1:]]
