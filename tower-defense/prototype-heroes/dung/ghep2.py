# python ghep2.py <tên>: ghép than + tren + dau thành một lưới (y=0 ở gót, cao 2.0)
import os,sys,json; os.chdir('/hy'); sys.path.insert(0,'chay')
import numpy as np,trimesh,fast_simplification as fs
from skimage import measure; from scipy import ndimage as nd; from scipy.spatial import cKDTree; from scipy.sparse import coo_matrix
U=1400.; CX=1152.; FY=2840.
def put(ply,box):
    m=trimesh.load(ply,process=False); cc=trimesh.graph.connected_components(m.face_adjacency,nodes=np.arange(len(m.faces)),min_len=2000); m.update_faces(np.concatenate(cc)); m.remove_unreferenced_vertices(); v=np.array(m.vertices); x0,x1,y0,y1=box; lo,hi=v.min(0),v.max(0); put.a=(lo,hi,box); sx=(x1-x0)/(hi[0]-lo[0]); sy=(y1-y0)/(hi[1]-lo[1]); s=(sx+sy)/2; print(ply,'tỉ lệ x/y',round(sx/sy,3))
    return [np.stack([((v[:,0]-lo[0])*sx+x0-CX)/U,(FY-((hi[1]-v[:,1])*sy+y0))/U,v[:,2]*s/U],1),np.array(m.faces),np.array(m.vertex_normals)]
def cut(p,k):
    v,f,n=p; f=f[k[f].all(1)]; u=np.unique(f); r=np.full(len(v),-1); r[u]=np.arange(len(u)); return [v[u],r[f],n[u]]
def big(p,k):
    v,f,n=p; m=trimesh.Trimesh(v,f,process=False); cc=trimesh.graph.connected_components(m.face_adjacency,nodes=np.arange(len(f)),min_len=k); return cut([v,f[np.concatenate(cc)],n],np.ones(len(v),bool))
def lang(p,it):
    v,f,n=p; e=np.concatenate([f[:,[0,1]],f[:,[1,2]],f[:,[2,0]]]); e=np.concatenate([e,e[:,::-1]]); H=coo_matrix((np.ones(len(e),np.float32),(e[:,0],e[:,1])),(len(v),)*2).tocsr(); H.data[:]=1; d=np.maximum(np.asarray(H.sum(1)).ravel(),1)[:,None]
    for _ in range(it):
        for k in (.55,-.565): v=v+k*((H@v)/d-v)
    return [v,f,np.array(trimesh.Trimesh(v,f,process=False).vertex_normals)]
def simp(p,t,it=0):
    v,f,n=lang(p,it) if it else p; a,b=fs.simplify(v.astype(np.float32),f.astype(np.int32),target_count=min(t,len(f)-1)); d,i=cKDTree(v).query(a,k=5,workers=4); m=n[i].mean(1); return a,b,(m/np.maximum(np.linalg.norm(m,axis=1,keepdims=True),1e-6)).astype(np.float32)
def zd(A,B,ys,r,h=.012):
    # lệch z giữa hai lưới, lấy trung vị của mặt trước và mặt sau
    o=[]
    for y in ys:
        for x in np.linspace(-r,r,7):
            a=A[(np.abs(A[:,1]-y)<h)&(np.abs(A[:,0]-x)<h)][:,2]; b=B[(np.abs(B[:,1]-y)<h)&(np.abs(B[:,0]-x)<h)][:,2]
            if len(a) and len(b): o.append((a.max()+a.min()-b.max()-b.min())/2)
    return np.median(o),np.percentile(np.abs(np.array(o)-np.median(o)),75)
def field(npy,a,dz=0.,kz=1.,zc=0.):
    """hàm lấy trường của một khối tại toạ độ chung"""
    G=np.load(npy).astype(np.float32); n=G.shape[0]-1; lo,hi,(x0,x1,y0,y1)=a; sx=(x1-x0)/(hi[0]-lo[0]); sy=(y1-y0)/(hi[1]-lo[1]); s=(sx+sy)/2; q=lambda u:(u+1.01)/2.02*n
    def f(X,Y,Z):
        z=((Z-dz)-zc)/kz+zc; C=np.stack(np.broadcast_arrays(q((X*U+CX-x0)/sx+lo[0]),q(hi[1]-((FY-Y*U)-y0)/sy),q(z*U/s))); return nd.map_coordinates(G,C.reshape(3,-1),order=1,cval=-1.).reshape(C.shape[1:])
    return f
def luoi(f,lo,hi,h):
    ax=[np.arange(a,b+h,h) for a,b in zip(lo,hi)]; G=f(ax[0][:,None,None],ax[1][None,:,None],ax[2][None,None,:]); v,F,_,_=measure.marching_cubes(G,0.); v=v*h+[a[0] for a in ax]; F=F[:,::-1]; m=trimesh.Trimesh(v,F,process=False); return [np.array(m.vertices),np.array(m.faces),np.array(m.vertex_normals)]
def main(t):
    K=json.load(open(f't/{t}/cat.json')); P=json.load(open(f't/{t}/khop.json')); Y=lambda p:(FY-p)/U; e=(P['earl'][1]+P['earr'][1])/2; s=(P['shl'][1]+P['shr'][1])/2; y1,y0=Y(e+K.get('ghep',[.45,.72])[0]*(s-e)),Y(e+K.get('ghep',[.45,.72])[1]*(s-e))
    C=put(f't/{t}/than.ply',K['thanfront']); a=put.a; D=put(f't/{t}/dau.ply',K['daufront']); b=put.a; top=C[0][:,1].max(); g=np.linspace(y0,min(y1+.12,top-.05),9); dz,er=zd(C[0],D[0],g,.07); D[0][:,2]+=dz; w=lambda v:np.ptp(np.percentile(v[(v[:,1]>y1)&(np.abs(v[:,0])<.05)][:,2],[1,99])); kz=float(np.clip(w(C[0])/w(D[0]),.9,1.12)); zc=float(np.median(D[0][:,2])); print('ghép',round(y0,3),round(y1,3),'z',round(dz,3),'±',round(er,3),'co',round(kz,3))
    fc=field(f't/{t}/than.npy',a); fd=field(f't/{t}/dau.npy',b,0.,1.); r=K['rong']/U
    # nắn chiều sâu phần đầu theo từng cột x để mặt trước và mặt sau trùng với thân tại dải nối, tắt dần lên trên
    mu_=K.get('mu'); my=(lambda y:np.interp(y,mu_[0],mu_[1])) if mu_ else (lambda y:y)   # nâng vành mũ: cao độ ra, cao độ gốc
    fb=lambda X,Yy,Z:fd(X,my(Yy),(Z-zc)/kz+zc-dz); xs=np.arange(-r-.03,r+.031,.004); ys=np.linspace(y0,y1,9); zs=np.arange(C[0][:,2].min()-.05,C[0][:,2].max()+.05,.002)
    def bia(f):
        g=f(xs[:,None,None],ys[None,:,None],zs[None,None,:])>0; k=g.any(2); a=np.where(k,zs[g.argmax(2)],np.nan); b=np.where(k,zs[len(zs)-1-g[:,:,::-1].argmax(2)],np.nan); return a,b
    (a0,a1),(b0,b1)=bia(fc),bia(fb)
    def trung(u):
        k=np.isfinite(u); m=np.array([np.median(q[w]) if w.any() else np.nan for q,w in zip(u,k)]); w=np.isfinite(m); return nd.gaussian_filter1d(np.interp(xs,xs[w],m[w]),1.5)
    ds,df=np.clip(trung(a0-b0),-.12,.12),np.clip(trung(a1-b1),-.12,.12); zs0,zf0=trung(b0),trung(b1); print('nắn trước',df.min().round(3),df.max().round(3),'sau',ds.min().round(3),ds.max().round(3))
    c_=np.abs(xs)<.06; sm,fm=float(np.median(ds[c_])),float(np.median(df[c_]))
    def mix(X,Yy,Z):
        A=fc(X,Yy,Z); I=lambda u:np.interp(np.ravel(X),xs,u).reshape(np.shape(X)); t=np.clip((Yy-y1)/.2,0,1); t=1-t*t*(3-2*t); t2=np.clip((Yy-y1)/.085,0,1); t2=1-t2*t2*(3-2*t2); s0,f0=I(zs0),I(zf0); s1,f1=s0+t*sm+t2*(I(ds)-sm),f0+t*fm+t2*(I(df)-fm); u=np.clip((Z-s1)/np.maximum(f1-s1,.03),0,1)
        B=fb(X,Yy,Z-((f1-f0)*u+(s1-s0)*(1-u))); q=np.clip((Yy-y0)/(y1-y0),0,1); q=q*q*(3-2*q)*np.clip((r-.01-np.abs(X))/.03,0,1); return A*(1-q)+B*q
    q=.006; H=luoi(mix,(-r-.02,y0-q,C[0][:,2].min()-.04),(r+.02,top+.04,C[0][:,2].max()+.04),.0019); H=big(H,1500)
    # thân: dưới mặt ghép, cộng hai vai ngoài vùng đầu
    x,y=np.abs(C[0][:,0]),C[0][:,1]; B=big(cut(C,(y<y0)|(x>r)),2500); P_=[simp(B,44000,4),simp(H,24000,1)]; o=0; V=[];F=[];N=[];G=[]
    for i,(v,f,n) in zip((0,2),P_): V.append(v);F.append(f+o);N.append(n);G.append(np.full(len(v),i));o+=len(v)
    V,F,N,G=map(np.concatenate,(V,F,N,G)); np.savez(f't/{t}/ghep.npz',v=V,f=F,n=N,g=G,yn=y0,yb=0); print(t,'tam giác',len(F),V.min(0).round(2),V.max(0).round(2))
if __name__=='__main__': [main(a) for a in sys.argv[1:]]
