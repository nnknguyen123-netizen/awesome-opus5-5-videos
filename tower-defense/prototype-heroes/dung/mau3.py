# python mau3.py <tên>: trải UV, chiếu ảnh trước/sau, lấp chỗ khuất, làm vân nổi, kim loại, phần tự sáng
import os,sys,json,time; os.chdir('/hy'); sys.path.insert(0,'chay')
import numpy as np,cv2,trimesh,xatlas; from scipy.spatial import cKDTree; from scipy import ndimage as nd; from PIL import Image
from ve import KIEU
S=2560; U=1400.; CX=1152.; FY=2840.
def ras(p,F,W,H,att,z=None):
    # quét tam giác theo lô có cùng cỡ khung bao, nhanh hơn vòng lặp từng tam giác
    out=np.zeros((H,W,att.shape[1]),np.float32); zb=np.full(H*W,-1e9,np.float32); A=p[F].astype(np.float64); lo=np.floor(A.min(1)).astype(int); hi=np.ceil(A.max(1)).astype(int)+1; n=np.maximum(hi-lo,1); D=(A[:,1,0]-A[:,0,0])*(A[:,2,1]-A[:,0,1])-(A[:,1,1]-A[:,0,1])*(A[:,2,0]-A[:,0,0]); ok=np.abs(D)>1e-12; sz=np.stack([2**np.ceil(np.log2(n[:,0])),2**np.ceil(np.log2(n[:,1]))],1).astype(int); fo=out.reshape(-1,att.shape[1]); PX=[];ZZ=[];TT=[];B1=[];B2=[]
    for wh in np.unique(sz[ok],axis=0):
        T=np.where(ok&(sz==wh).all(1))[0]; gx,gy=np.meshgrid(np.arange(wh[0]),np.arange(wh[1])); gx,gy=gx.ravel(),gy.ravel()
        for q in np.array_split(T,max(1,len(T)*len(gx)//3000000+1)):
            X=lo[q,0:1]+gx; Y=lo[q,1:2]+gy; a,b,c=A[q,0],A[q,1],A[q,2]; dx,dy=X+.5-a[:,0:1],Y+.5-a[:,1:2]; d=D[q][:,None]; u=(dx*(c[:,1]-a[:,1])[:,None]-dy*(c[:,0]-a[:,0])[:,None])/d; w=((b[:,0]-a[:,0])[:,None]*dy-(b[:,1]-a[:,1])[:,None]*dx)/d; M=(u>=-.02)&(w>=-.02)&(u+w<=1.02)&(X>=0)&(Y>=0)&(X<W)&(Y<H); i,k=np.nonzero(M); PX.append(Y[i,k]*W+X[i,k]); TT.append(q[i]); B1.append(u[i,k]); B2.append(w[i,k])
    PX,TT,B1,B2=map(np.concatenate,(PX,TT,B1,B2)); f=F[TT]; w0=1-B1-B2; zz=w0*z[f[:,0]]+B1*z[f[:,1]]+B2*z[f[:,2]] if z is not None else np.zeros(len(PX)); o=np.lexsort((zz,PX)); last=np.r_[PX[o][1:]!=PX[o][:-1],True]; o=o[last]; f=F[TT[o]]; fo[PX[o]]=w0[o,None]*att[f[:,0]]+B1[o,None]*att[f[:,1]]+B2[o,None]*att[f[:,2]]; zb[PX[o]]=zz[o]; return out,zb.reshape(H,W)
def rm(im,u,o=1): return np.stack([nd.map_coordinates(im[...,c],[u[:,1],u[:,0]],order=o,mode='nearest') for c in range(im.shape[2])],1) if im.ndim==3 else nd.map_coordinates(im,[u[:,1],u[:,0]],order=o,mode='nearest')
def phu(v,n,F,uv,views,yk,P,S,U,CX,FY,occ=.012,keep=None,dau=None,flo=1.):
    """views: [(ảnh BGRA, dấu)]. Trả ảnh màu, mặt nạ, vị trí theo điểm ảnh"""
    q,zb=ras(uv*S,F,S,S,np.concatenate([v,n],1)); m=zb>-1e8; pos=q[m][:,:3]; nor=q[m][:,3:]; nor/=np.maximum(np.linalg.norm(nor,axis=1,keepdims=True),1e-6); C=np.zeros((len(pos),3)); Wt=np.zeros(len(pos)); VW=[]; iou=[]
    for I,s in views:
        a=I[...,3]>150; H,W=a.shape; e=nd.binary_erosion(a,iterations=6); ix=nd.distance_transform_edt(~e,return_distances=False,return_indices=True); im=I[...,:3].astype(np.float32)[tuple(ix)]
        pj=lambda p:np.stack([CX+p[:,0]*s*U,FY-p[:,1]*U],1).astype(np.float32); p=pj(v); _,zz=ras(p/2,F,W//2,H//2,v[:,2:3],z=v[:,2]*s); sil=zz>-1e8; a2=a[::2,::2][:H//2,:W//2]; i0=(a2&sil).sum()/(a2|sil).sum(); u=pj(pos)
        vis=pos[:,2]*s>rm(np.where(sil,zz,-9).astype(np.float32),u/2,0)-occ
        sd=lambda b:np.clip(128+4*(nd.distance_transform_edt(b)-nd.distance_transform_edt(~b)),0,255).astype(np.uint8); A,B=sd(sil),sd(a2); fl=np.zeros((*A.shape,2),np.float32); gy,gx=np.mgrid[:A.shape[0],:A.shape[1]].astype(np.float32); D=cv2.DISOpticalFlow_create(2)
        for sg in(28,16,9):
            w2=cv2.remap(B,gx+fl[...,0],gy+fl[...,1],cv2.INTER_LINEAR); df=D.calc(A,w2,None); ed=(np.abs(A.astype(int)-128)<110).astype(np.float32)[...,None]; df=cv2.GaussianBlur(df*ed,(0,0),sg)/np.maximum(cv2.GaussianBlur(ed,(0,0),sg),.03)[...,None]; fl+=np.clip(df,-6,6)
        fl*=flo; w2=cv2.remap(a2.astype(np.uint8),gx+fl[...,0],gy+fl[...,1],cv2.INTER_NEAREST)>0; iou.append((round(float(i0),3),round(float((w2&sil).sum()/(w2|sil).sum()),3)))
        if keep: fl*=(1-np.exp(-np.maximum(np.maximum(0,gy-keep[0])/12,np.maximum(0,np.abs(gx-CX/2)-keep[1])/10)**2))[...,None]
        u=u+2*rm(fl,u/2); w=np.clip((nor[:,2]*s-.12)/.6,0,1)**2*vis; C+=rm(im,u)*w[:,None]; Wt+=w; VW.append((w.astype(np.float32),u.astype(np.float32),im,s)); P('chiếu',iou[-1])
    lw=np.where(Wt<.3)[0]; col=C/np.maximum(Wt,1e-6)[:,None]; K=np.array([1,yk,1.]); am=lambda y:np.full(len(y),.08*L_) if dau is None else .022+(.08*L_-.022)*np.clip((dau-y)/.1,0,1); gap=lambda d,y:am(y)-np.abs(d%(2*am(y))-am(y)); B=np.zeros((len(lw),3)); bw=np.zeros(len(lw)); rng=np.random.default_rng(0); L_=pos[:,1].max()-pos[:,1].min()
    for w,u,im,s in VW:
        src=np.where(w>.3)[0]; src=src[rng.random(len(src))<min(1,300000/len(src))]; d,i=cKDTree(pos[src]*K).query(pos[lw]*K,workers=4); j=src[i]; dl=pos[lw]-pos[j]; ds=np.hypot(dl[:,0],dl[:,2]); sd=np.where(np.abs(nor[lw][:,0])>.15,np.sign(nor[lw][:,0]),np.sign(nor[j][:,0])); uu=u[j]+np.stack([-sd*s*gap(ds,pos[lw][:,1])*U,-dl[:,1]*U],1); q=1/(d+.002*L_)**3; B+=rm(im,uu)*q[:,None]; bw+=q
    B/=bw[:,None]; k=np.clip((Wt[lw]-.03)/.27,0,1)[:,None]; col[lw]=col[lw]*k+B*(1-k); P('lấp',round(len(lw)/len(pos),3)); t=np.zeros((S,S,3),np.float32); t[m]=col; ix=nd.distance_transform_edt(~m,return_distances=False,return_indices=True); return t[tuple(ix)].clip(0,255),m,pos,tuple(ix)
def chat(t,kieu,mem=None):
    """mem: 1 ở da, tóc, bàn tay (không kim loại, vân nhẹ). Trả màu, nổi, pbr, sáng"""
    hs=cv2.cvtColor(t.astype(np.uint8),cv2.COLOR_BGR2HSV).astype(np.float32); h,s,v=hs[...,0],hs[...,1],hs[...,2]; ss=lambda a,b,x:np.clip((x-a)/(b-a),0,1); mem=np.zeros(h.shape,np.float32) if mem is None else mem; em=np.zeros(h.shape,np.float32)
    for h0,h1,s0,v0 in kieu.get('sang',[]): em=np.maximum(em,((h>=h0)&(h<=h1))*ss(s0,s0+40,s)*ss(v0,v0+45,v))
    em=cv2.GaussianBlur(em*(1-mem),(0,0),1.2); vang=((h>=11)&(h<=32))*ss(70,120,s)*ss(70,130,v); thep=ss(70,35,s)*ss(50,95,v); da=((h<=22))*ss(60,100,s)*ss(200,120,v)
    me=(1-mem)*(1-em)*np.maximum(kieu.get('vang',.0)*vang,kieu.get('thep',.0)*thep); me=cv2.GaussianBlur(me.astype(np.float32),(0,0),2); ro=np.clip(.72-.34*me-.10*v/255+.08*mem,.3,.9)
    lum=cv2.GaussianBlur(cv2.cvtColor(t.astype(np.uint8),cv2.COLOR_BGR2GRAY).astype(np.float32),(0,0),1.5); hh=np.clip(lum-cv2.GaussianBlur(lum,(0,0),12),-45,45)*(1-em)*(1-.6*mem); gx=cv2.Sobel(hh,cv2.CV_32F,1,0,ksize=3)/8; gy=cv2.Sobel(hh,cv2.CV_32F,0,1,ksize=3)/8; nm=np.dstack([-gx*.15,-gy*.15,np.ones_like(gx)]); nm/=np.linalg.norm(nm,axis=2,keepdims=True); rgb=t[...,::-1]
    return [Image.fromarray(a.round().clip(0,255).astype(np.uint8)) for a in(rgb,(nm*.5+.5)*255,np.dstack([ro*0,ro*255,me*255]),rgb*em[...,None])]
def main(t):
    T0=time.time(); P=lambda *a:print(f'{time.time()-T0:.0f}s',*a,flush=True); Z=np.load(f't/{t}/ghep.npz'); v,f,n,g=(Z[k] for k in('v','f','n','g')); sc=np.array([1.,.8,2.1])[g][:,None]
    at=xatlas.Atlas(); at.add_mesh((v*sc+g[:,None]*[9,0,0]).astype(np.float32),f.astype(np.uint32),n.astype(np.float32)); co=xatlas.ChartOptions(); co.max_iterations=1; po=xatlas.PackOptions(); po.resolution=S; po.padding=4; at.generate(co,po); r,F,uv=at[0]; v,n,g=v[r],n[r],g[r]; F=F.astype(int); P('uv',len(r),round(at.utilization,3)); np.savez(f't/{t}/uv.npz',v=v,n=n,f=F,uv=uv,g=g,yn=Z['yn'],yb=Z['yb'])
    vw=[(cv2.imread(f't/{t}/{k}4.png',-1),s) for k,s in(('front',1),('back',-1))]; yn=float(Z['yn']); J=json.load(open(f't/{t}/khop.json')); c,m,pos,ix=phu(v,n,F,uv,vw,2.2,P,S,U,CX,FY,keep=((FY-(yn+.08)*U)/2,.1*U/2),dau=yn+.04)
    k=KIEU[t]; wy=(FY-(J['wrl'][1]+J['wrr'][1])/2)/U; wx=abs(J['wrl'][0]-J['wrr'][0])/2/U; x,y=np.abs(pos[:,0]),pos[:,1]; ss=lambda a,b,q:np.clip((q-a)/(b-a),0,1); soft=np.maximum(ss(yn+.03,yn+.07,y),ss(wx-.06,wx-.03,x)*ss(wy+.03,wy,y)*k.get('taytran',1)); M=np.zeros((S,S),np.float32); M[m]=soft; M=M[ix]; A=chat(c,k,M)
    for a,q,b in zip(A,(93,91,88,88),('mau','noi','pbr','sang')): a.save(f't/{t}/{b}.jpg',quality=q)
    mt=trimesh.visual.material.PBRMaterial(baseColorTexture=A[0],normalTexture=A[1],metallicRoughnessTexture=A[2],emissiveTexture=A[3],emissiveFactor=[1,1,1],metallicFactor=1.,roughnessFactor=1.); trimesh.Trimesh(v,F,vertex_normals=n,process=False,visual=trimesh.visual.TextureVisuals(uv=np.stack([uv[:,0],1-uv[:,1]],1),material=mt)).export(f't/{t}/xem.glb'); P('xong',t)
if __name__=='__main__': [main(a) for a in sys.argv[1:]]
