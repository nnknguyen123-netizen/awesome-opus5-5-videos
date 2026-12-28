# python vada.py <tên> : tô lại da mặt bên bị lặp mắt miệng. VUNG: ((y0,y1,z0,z1,nhoè), (|x|,y) chỗ lấy màu ở mặt trước, độ sáng hoặc màu, ngưỡng hướng ra trước, |x| từ đó tô hết, |x| tối đa)
import sys,os; os.chdir('/tmp/claude-0/s/382149440108/scratchpad/hy'); sys.path.insert(0,'chay')
import numpy as np,cv2; from mau3 import ras
exec(open('chay/vung.py').read())
def va(t):
    Z=np.load(f't/{t}/uv.npz'); v,n,f,uv=Z['v'],Z['n'],Z['f'],Z['uv']; g=f't/{t}/'; g0=g+'mau0.jpg'
    if not os.path.exists(g0): cv2.imwrite(g0,cv2.imread(g+'mau.jpg'),[1,95]); [cv2.imwrite(g+k+'0.jpg',cv2.imread(g+k+'.jpg'),[1,93]) for k in ('noi','sang','pbr')]
    for k in ('noi','sang','pbr'):
        if not os.path.exists(g+k+'0.jpg'): cv2.imwrite(g+k+'0.jpg',cv2.imread(g+k+'.jpg'),[1,93])
    T=cv2.imread(g0).astype(np.float32); T0=T.copy(); S=T.shape[0]; N,E,B=[cv2.imread(g+k+'0.jpg').astype(np.float32) for k in ('noi','sang','pbr')]
    q,zb=ras((uv*S).astype(np.float32),f,S,S,np.c_[v,n].astype(np.float32)); m=zb>-1e8; m=cv2.dilate(m.astype(np.uint8),np.ones((3,3)))>0
    ii=cv2.distanceTransformWithLabels((zb<=-1e8).astype(np.uint8),cv2.DIST_L2,5,labelType=cv2.DIST_LABEL_PIXEL)[1]; lut=np.zeros(ii.max()+1,int); k0=np.where(zb.ravel()>-1e8)[0]; lut[ii.ravel()[k0]]=k0; q=q.reshape(-1,6)[lut[ii]]
    x,y,z=np.abs(q[...,0]),q[...,1],q[...,2]; nz=q[...,5]/np.maximum(np.linalg.norm(q[...,3:],axis=2),1e-6); ss=lambda a,b,u:(lambda s:s*s*(3-2*s))(np.clip((u-a)/(b-a),0,1)); nh=np.random.default_rng(0).normal(size=(S//4,S//4)).astype(np.float32); nh=cv2.resize(cv2.GaussianBlur(nh,(0,0),2),(S,S)); nh/=nh.std()
    for (y0,y1,z0,z1,e),(sx,sy),sang,ng,xk,xm in VUNG[t]:
        w=ss(y0-e,y0+e,y)*(1-ss(y1-e,y1+e,y))*ss(z0-e,z0+e,z)*(1-ss(z1-e,z1+e,z))*np.maximum(1-ss(ng-.12,ng+.12,nz),ss(xk,xk+.008,x))*(1-ss(xm,xm+.006,x)); r=(abs(x-sx)<.012)&(abs(y-sy)<.012)&(nz>.3)&(zb>-1e8); L=q[...,0]>0; c=np.where(L[...,None],*[np.median(T0[r&k],0) for k in (L,~L)]) if isinstance(sang,(float,int)) else np.array(sang[::-1],float); sg=sang if isinstance(sang,(float,int)) else 1
        col=c*sg*(1+.025*nh[...,None])*(1-.10*np.clip(-nz,0,1))[...,None]; w=w[...,None]; T=T*(1-w)+col*w; N=N*(1-w)+np.array([255,128,128])*w; E*=1-w; B=B*(1-w)+np.array([0,165,0])*w
    for k,a,u in (('mau',T,93),('noi',N,91),('sang',E,88),('pbr',B,88)): cv2.imwrite(g+k+'.jpg',a.clip(0,255).round().astype(np.uint8),[1,u])
if __name__=='__main__': [va(t) for t in sys.argv[1:]]
