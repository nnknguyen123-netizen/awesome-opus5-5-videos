# phủ màu: trải UV, chiếu ảnh trước và sau lên lưới, lấp chỗ khuất theo không gian
import sys,numpy as np,cv2,trimesh,xatlas,fast_simplification as fs,time,os
from scipy.spatial import cKDTree
from scipy import ndimage as nd
T=time.time(); P=lambda *a:print(f'{time.time()-T:.0f}s',*a,flush=True)
NT=0; S=3072
if not os.path.exists('w/uv.npz') or '-f' in sys.argv:
    Z0=np.load('w/ghep.npz'); v,f,n,g=(Z0[k] for k in('v','f','n','g')); sc=np.array([1.,.85,2.1])[g][:,None]
    at=xatlas.Atlas(); at.add_mesh((v*sc+g[:,None]*[9,0,0]).astype(np.float32),f.astype(np.uint32),n.astype(np.float32)); co=xatlas.ChartOptions(); co.max_iterations=2; po=xatlas.PackOptions(); po.resolution=S; po.padding=4; at.generate(co,po); r,F,uv=at[0]; np.savez('w/uv.npz',v=v[r],n=n[r],f=F,uv=uv,g=g[r]); P('uv',len(r),len(F),at.utilization)
Z=np.load('w/uv.npz'); v,n,F,uv=(Z[k] for k in('v','n','f','uv'))
def ras(p,F,W,H,att,z=None):
    # quét tam giác, trả thuộc tính nội suy
    out=np.zeros((H,W,att.shape[1]),np.float32); zb=np.full((H,W),-1e9,np.float32); A=p[F]
    lo=np.floor(A.min(1)).astype(int); hi=np.ceil(A.max(1)).astype(int)
    for t in range(len(F)):
        x0,y0=max(lo[t,0],0),max(lo[t,1],0); x1,y1=min(hi[t,0]+1,W),min(hi[t,1]+1,H)
        if x1<=x0 or y1<=y0: continue
        a,b,c=A[t]; D=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])
        if abs(D)<1e-12: continue
        X,Y=np.meshgrid(np.arange(x0,x1)+.5,np.arange(y0,y1)+.5); u=((X-a[0])*(c[1]-a[1])-(Y-a[1])*(c[0]-a[0]))/D; w=((b[0]-a[0])*(Y-a[1])-(b[1]-a[1])*(X-a[0]))/D; M=(u>=-.02)&(w>=-.02)&(u+w<=1.02)
        if not M.any(): continue
        q=(1-u-w)[...,None]*att[F[t,0]]+u[...,None]*att[F[t,1]]+w[...,None]*att[F[t,2]]
        if z is not None:
            zz=(1-u-w)*z[F[t,0]]+u*z[F[t,1]]+w*z[F[t,2]]; s=zb[y0:y1,x0:x1]; M&=zz>s; s[M]=zz[M]
        else: zb[y0:y1,x0:x1][M]=1
        out[y0:y1,x0:x1][M]=q[M]
    return out,zb
def rm(im,u,o=1):
    return np.stack([nd.map_coordinates(im[...,c],[u[:,1],u[:,0]],order=o,mode='nearest') for c in range(im.shape[2])],1) if im.ndim==3 else nd.map_coordinates(im,[u[:,1],u[:,0]],order=o,mode='nearest')
def view(k):
    im=cv2.imread(f'w/{k}4.png').astype(np.float32); a=cv2.imread(f'w/{k}.png',-1)[:,104:536,3]; a=cv2.resize(a,None,fx=4,fy=4,interpolation=cv2.INTER_CUBIC)>150; ys,xs=np.where(a); s=1 if k=='front' else -1
    x=v[:,0]*s; p=np.stack([(863 if s>0 else 1728-863)+x*1400,2808-v[:,1]*1400],1).astype(np.float32)
    hs=cv2.cvtColor(im.astype(np.uint8),cv2.COLOR_BGR2HSV); YY,XX=np.mgrid[:a.shape[0],:a.shape[1]]; bad=(YY>195)&(YY<425)&(np.abs(XX-863)>(108 if k=='front' else 118))&(np.abs(XX-863)<235)&(hs[...,2]>78)&(hs[...,1]<95); bad=nd.binary_dilation(bad,iterations=4)
    e=nd.binary_erosion(a,iterations=5)&~bad; ix=nd.distance_transform_edt(~e,return_distances=False,return_indices=True); im=im[tuple(ix)]
    return im,a,p,s
if not os.path.exists('w/pos.npz') or '-f' in sys.argv:
    q,zb=ras(uv*S,F,S,S,np.concatenate([v,n],1)); np.savez('w/pos.npz',q=q,m=zb>0); P('quét uv',(zb>0).mean())
Q=np.load('w/pos.npz'); q,m=Q['q'],Q['m']; pos=q[m][:,:3]; nor=q[m][:,3:]; nor/=np.linalg.norm(nor,axis=1,keepdims=True)
VW=[]; C=np.zeros((len(pos),3)); Wt=np.zeros(len(pos)); dbg=[]
for k in('front','back'):
    im,a,p,s=view(k); H,W=a.shape; dp,zb=ras(p/2,F,W//2,H//2,v[:,2:3]*s,z=v[:,2]*s); sil=zb>-1e8; dbg.append(np.dstack([a[::2,::2]*255,sil*255,sil*0]).astype(np.uint8)); print('khớp bóng',(a[::2,::2]&sil).sum()/(a[::2,::2]|sil).sum())
    # ánh xạ điểm -> ảnh
    x=v[:,0]*s; ax=np.polyfit(x,p[:,0],1); ay=np.polyfit(v[:,1],p[:,1],1); u=np.stack([np.polyval(ax,pos[:,0]*s),np.polyval(ay,pos[:,1])],1).astype(np.float32)
    vis=pos[:,2]*s>rm(np.where(sil,zb,-9).astype(np.float32),u/2,0)-.012
    sd=lambda b:np.clip(128+4*(nd.distance_transform_edt(b)-nd.distance_transform_edt(~b)),0,255).astype(np.uint8)
    A,Bb=sd(sil),sd(a[::2,::2]); fl=np.zeros((*A.shape,2),np.float32); gy,gx=np.mgrid[:A.shape[0],:A.shape[1]].astype(np.float32); D=cv2.DISOpticalFlow_create(2)
    for sg in(28,16,9): 
        w2=cv2.remap(Bb,gx+fl[...,0],gy+fl[...,1],cv2.INTER_LINEAR); df=D.calc(A,w2,None); edge=(np.abs(A.astype(int)-128)<110).astype(np.float32)[...,None]; df=cv2.GaussianBlur(df*edge,(0,0),sg)/np.maximum(cv2.GaussianBlur(edge,(0,0),sg),.03)[...,None]; fl+=np.clip(df,-6,6)
    w2=cv2.remap(a[::2,::2].astype(np.uint8),gx+fl[...,0],gy+fl[...,1],cv2.INTER_NEAREST)>0; print('sau nắn',(w2&sil).sum()/(w2|sil).sum(),np.abs(fl[sil]).max())
    hh=np.exp(-np.maximum(np.maximum(0,gy-195)/12,np.maximum(0,np.abs(gx-431)-112)/10)**2); fl*=(1-hh)[...,None]
    u=u+2*rm(fl,u/2); c=rm(im,u)
    w=np.clip((nor[:,2]*s-.12)/.6,0,1)**2*vis; C+=c*w[:,None]; Wt+=w; VW.append((w.astype(np.float32),u.astype(np.float32),im,s)); P(k,vis.mean(),(w>.02).mean())
cv2.imwrite('w/bong.png',np.hstack(dbg))
lw=np.where(Wt<.3)[0]; col=C/np.maximum(Wt,1e-6)[:,None]; K=A_=np.array([1,2.2,1.]); B=np.zeros((len(lw),3)); bw=np.zeros(len(lw)); rng=np.random.default_rng(0)
for w,u,im,s in VW:
    src=np.where(w>.3)[0]; src=src[rng.random(len(src))<min(1,350000/len(src))]; d,i=cKDTree(pos[src]*K).query(pos[lw]*K,workers=4); j=src[i]; dl=pos[lw]-pos[j]; ds=np.hypot(dl[:,0],dl[:,2]); sd=np.where(np.abs(nor[lw][:,0])>.15,np.sign(nor[lw][:,0]),np.sign(nor[j][:,0])); uu=u[j]+np.stack([-sd*s*np.minimum(ds,.16)*1400,-dl[:,1]*1400],1); c=rm(im,uu); q=1/(d+.004)**3; B+=c*q[:,None]; bw+=q
B/=bw[:,None]; k=np.clip((Wt[lw]-.03)/.27,0,1)[:,None]; col[lw]=col[lw]*k+B*(1-k); P('lấp',len(lw)/len(pos))
t=np.zeros((S,S,3),np.float32); t[m]=col; ix=nd.distance_transform_edt(~m,return_distances=False,return_indices=True); t=t[tuple(ix)]; cv2.imwrite('w/mau.png',t.clip(0,255).astype(np.uint8))
# lửa dung nham, kim loại, độ bóng
hsv=cv2.cvtColor(t.clip(0,255).astype(np.uint8),cv2.COLOR_BGR2HSV).astype(np.float32); py=np.zeros((S,S),np.float32); py[m]=pos[:,1]; py=py[tuple(ix)]; lava=np.clip((hsv[...,2]-165)/50,0,1)*np.clip((hsv[...,1]-165)/40,0,1)*((hsv[...,0]<26)); dau=np.clip((py-1.65)/.03,0,1)*np.clip((1.865-py)/.02,0,1)
from PIL import Image
rgb=t[...,::-1].clip(0,255); em=rgb*lava[...,None]; me=(1-dau)*.55*(1-lava)*np.clip(1-(hsv[...,1]-90)/120,.25,1); ro=np.clip(.62-.25*(hsv[...,2]/255)*(1-dau),.3,.8)+dau*.12
Image.fromarray(rgb.astype(np.uint8)).save('w/mau.jpg',quality=92); Image.fromarray(em.astype(np.uint8)).save('w/lua.jpg',quality=88); Image.fromarray(np.dstack([ro*0,ro*255,me*255]).astype(np.uint8)).save('w/pbr.jpg',quality=88)
lum=cv2.GaussianBlur(cv2.cvtColor(t.clip(0,255).astype(np.uint8),cv2.COLOR_BGR2GRAY).astype(np.float32),(0,0),1.6); hh=np.clip(lum-cv2.GaussianBlur(lum,(0,0),14),-45,45)*(1-lava*1.0)*(1-.55*dau); gx=cv2.Sobel(hh,cv2.CV_32F,1,0,ksize=3)/8; gy=cv2.Sobel(hh,cv2.CV_32F,0,1,ksize=3)/8; nm=np.dstack([-gx*.16,-gy*.16,np.ones_like(gx)]); nm/=np.linalg.norm(nm,axis=2,keepdims=True); Image.fromarray(((nm*.5+.5)*255).round().astype(np.uint8)).save('w/noi.jpg',quality=90)
mat=trimesh.visual.material.PBRMaterial(normalTexture=Image.open('w/noi.jpg'),baseColorTexture=Image.open('w/mau.jpg'),metallicRoughnessTexture=Image.open('w/pbr.jpg'),emissiveTexture=Image.open('w/lua.jpg'),emissiveFactor=[1,1,1],metallicFactor=1.,roughnessFactor=1.)
g=trimesh.Trimesh(v-[0,1,0],F,vertex_normals=n,process=False,visual=trimesh.visual.TextureVisuals(uv=np.stack([uv[:,0],1-uv[:,1]],1),material=mat)); g.export('w/ignar.glb'); P('xong')
