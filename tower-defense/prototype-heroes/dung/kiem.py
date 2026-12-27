# đại kiếm: đùn từ ảnh mẫu đã duyệt. Trục kiếm = +Y, chuôi ở gốc
import numpy as np,cv2
from scipy import ndimage as nd
from scipy.spatial import Delaunay
TOP=[(22,217),(130,180),(240,147),(370,122),(376,134),(450,143),(700,150),(1000,156),(1280,160),(1345,162),(1385,145),(1392,120),(1420,140),(1460,158),(1520,155),(1570,150),(1585,140),(1580,110),(1560,80),(1517,64),(1553,52),(1560,38),(1600,55),(1640,85),(1674,122),(1645,125),(1650,160),(1660,185),(1685,205),(1710,204),(1692,228),(1698,245),(1735,262)]
BOT=[(1735,322),(1715,326),(1690,335),(1715,362),(1690,372),(1660,390),(1665,420),(1685,452),(1640,480),(1600,505),(1577,522),(1560,500),(1530,488),(1570,480),(1600,455),(1610,420),(1605,400),(1585,405),(1545,405),(1510,410),(1490,438),(1478,405),(1440,408),(1410,443),(1400,410),(1370,398),(1200,383),(900,370),(600,360),(420,350),(360,357),(250,325),(130,275)]
def build(L=1.25):
    im=cv2.rotate(cv2.imread('w/kiem4.png'),cv2.ROTATE_90_CLOCKWISE); H,W=im.shape[:2]; P=np.array(TOP+BOT,float)
    m=np.zeros((H,W),np.uint8); cv2.fillPoly(m,[P.astype(np.int32)],1); d=nd.distance_transform_edt(m)
    # điểm viền dày + điểm trong
    Q=[]; 
    for a,b in zip(P,np.roll(P,-1,0)): n=max(1,int(np.linalg.norm(b-a)/22)); Q+=[a+(b-a)*i/n for i in range(n)]
    E=np.array(Q); gx,gy=np.meshgrid(np.arange(20,W,20),np.arange(20,H,20)); g=np.stack([gx.ravel(),gy.ravel()],1); g=g[d[g[:,1],g[:,0]]>9]; V=np.concatenate([E,g]).astype(float); T=Delaunay(V).simplices; c=V[T].mean(1).astype(int); T=T[m[c[:,1].clip(0,H-1),c[:,0].clip(0,W-1)]>0]
    ax0,ax1=np.array([22,217.]),np.array([1735,292.]); u=(ax1-ax0)/np.linalg.norm(ax1-ax0); n=np.array([-u[1],u[0]]); s=L/np.linalg.norm(ax1-ax0); y=(ax1-V)@u*s; x=(V-ax1)@n*s; D=d[V[:,1].astype(int).clip(0,H-1),V[:,0].astype(int).clip(0,W-1)].copy(); D[:len(E)]=0
    guard=np.clip((V[:,0]-1380)/120,0,1); lum=im[...,::-1].mean(-1); t=np.minimum(D*s*.42,.014)*(1-guard)+np.minimum(D*s*.9,.034)*guard+.0025
    A=T[:,[0,1,2]]; X=np.stack([x,y],1); q=X[A]; a_,b_=q[:,1]-q[:,0],q[:,2]-q[:,0]; k=a_[:,0]*b_[:,1]-a_[:,1]*b_[:,0]<0; A=A.copy(); A[k]=A[k][:,::-1]
    N=len(V); v=np.concatenate([np.column_stack([x,y,t]),np.column_stack([x,y,-t])]); F=np.concatenate([A,A[:,::-1]+N]); ne=len(E); r=np.arange(ne); b=(r+1)%ne; F=np.concatenate([F,np.stack([r,r+N,b],1),np.stack([b,r+N,b+N],1)]); uv=np.concatenate([V,V])/[W,H]
    # cán quấn da và chuôi
    def lathe(prof,u0,u1,v0,v1,seg=16):
        vv=[];uu=[];f=[]
        for i,(yy,rr,k) in enumerate(prof):
            for j in range(seg+1): a=2*np.pi*j/seg; vv.append((rr*np.cos(a),yy,rr*np.sin(a))); w=abs(2*j/seg-1); uu.append(((u0+(u1-u0)*k)/W,(v0+(v1-v0)*w)/H))
        for i in range(len(prof)-1):
            for j in range(seg): a=i*(seg+1)+j; b=a+seg+1; f+=[(a,a+1,b),(a+1,b+1,b)]
        return np.array(vv),np.array(uu),np.array(f)
    parts=[(v,uv,F)]; r=.021; pr=[(.01-.36*i/18,r*(1+.07*(i%2)),abs((i/9)%2-1)) for i in range(19)]; parts.append(lathe(pr,1745,1925,266,312)); 
    pr=[(-.34,.02,0),(-.352,.036,.2),(-.365,.038,.4),(-.38,.03,.5),(-.395,.042,.6),(-.42,.046,.7),(-.445,.034,.85),(-.47,.012,.95),(-.49,.001,1)]; parts.append(lathe(pr,1600,1700,190,250))
    o=0;VV=[];UU=[];FF=[]
    for a,b,c in parts: VV.append(a);UU.append(b);FF.append(c+o);o+=len(a)
    VV,UU,FF=np.concatenate(VV),np.concatenate(UU),np.concatenate(FF); import trimesh; nn=np.array(trimesh.Trimesh(VV,FF,process=False).vertex_normals)
    return VV,UU,FF,nn,im
if __name__=='__main__':
    import trimesh; from PIL import Image
    v,uv,f,n,im=build(); print(len(f),v.min(0),v.max(0)); I=im[...,::-1]; hs=cv2.cvtColor(im,cv2.COLOR_BGR2HSV); e=I*((hs[...,1]>150)&(hs[...,2]>150))[...,None]; e[:,1690:]=0
    mt=trimesh.visual.material.PBRMaterial(baseColorTexture=Image.fromarray(I),emissiveTexture=Image.fromarray(e.astype(np.uint8)),emissiveFactor=[1,1,1],metallicFactor=.5,roughnessFactor=.4)
    trimesh.Trimesh(v-[0,.4,0],f,vertex_normals=n,process=False,visual=trimesh.visual.TextureVisuals(uv=np.stack([uv[:,0],1-uv[:,1]],1),material=mt)).export('w/kiem.glb')
