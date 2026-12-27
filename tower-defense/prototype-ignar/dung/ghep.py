# ghép đầu + thân trên + chân về cùng hệ (khung ảnh 1728x2880, 1 đơn vị = 1400 px, y=0 ở gót)
import numpy as np,trimesh,cv2,fast_simplification as fs
from scipy.spatial import cKDTree
U=1400.; CX=863.; FY=2808.
def alpha(f,ox,oy):
    a=cv2.imread(f,-1)[...,3]>128; ys,xs=np.where(a); return xs.min()+ox,xs.max()+ox,ys.min()+oy,ys.max()+oy
def put(ply,box,full=0):
    m=trimesh.load(ply,process=False); cc=trimesh.graph.connected_components(m.face_adjacency,nodes=np.arange(len(m.faces)),min_len=2000); m.update_faces(np.concatenate(cc)); m.remove_unreferenced_vertices(); v=np.array(m.vertices); x0,x1,y0,y1=box; lo,hi=v.min(0),v.max(0); sx=(x1-x0)/(hi[0]-lo[0]); sy=(y1-y0)/(hi[1]-lo[1]); print(ply,'px/đv',round(sx,1),round(sy,1)); s=sy; xm=(x0+x1)/2; sx=sx if full else sy; x0=xm-(hi[0]-lo[0])/2*sx
    return np.stack([((v[:,0]-lo[0])*sx+x0-CX)/U,(FY-((hi[1]-v[:,1])*sy+y0))/U,v[:,2]*s/U],1),np.array(m.faces),np.array(m.vertex_normals)
def cut(p,keep):
    v,f,n=p; k=keep(v); f=f[k[f].all(1)]; u=np.unique(f); r=np.full(len(v),-1); r[u]=np.arange(len(u)); return v[u],r[f],n[u]
def lang(p,it):
    from scipy.sparse import coo_matrix
    v,f,n=p; e=np.concatenate([f[:,[0,1]],f[:,[1,2]],f[:,[2,0]]]); e=np.concatenate([e,e[:,::-1]]); H=coo_matrix((np.ones(len(e),np.float32),(e[:,0],e[:,1])),(len(v),)*2).tocsr(); H.data[:]=1; d=np.maximum(np.asarray(H.sum(1)).ravel(),1)[:,None]
    for _ in range(it):
        for k in (.55,-.565): v=v+k*((H@v)/d-v)
    return v,f,np.array(trimesh.Trimesh(v,f,process=False).vertex_normals)
def simp(p,t,it=0):
    v,f,n=lang(p,it) if it else p; a,b=fs.simplify(v.astype(np.float32),f.astype(np.int32),target_count=t); d,i=cKDTree(v).query(a,k=5,workers=4); m=n[i].mean(1); return a.astype(np.float32),b,(m/np.maximum(np.linalg.norm(m,axis=1,keepdims=True),1e-6)).astype(np.float32)
def prof(v,ys,h=.02): return np.array([(np.percentile(v[np.abs(v[:,1]-y)<h][:,2],3)+np.percentile(v[np.abs(v[:,1]-y)<h][:,2],97))/2 for y in ys])
def chan(C):
    def k(v):
        x=np.abs(v[:,0]); y=v[:,1]; ax=np.interp(y,[.14,.66,1.0],[.238,.198,.092]); r=np.interp(y,[.74,.80,.87],[.3,.155,.12]); zc=np.interp(y,[.7,1.],[.03,.02]); return (y<.88)&(np.hypot(x-ax,(v[:,2]-zc))<r)
    return cut(C,k)
if __name__=='__main__':
    ref=trimesh.load('w/hinh1.ply',process=False).vertices; ref=np.array(ref); ref=ref*[.943,1,.943]; ref[:,1]-=ref[:,1].min()
    T=put('w/t1.ply',alpha('w/tfront.png',0,300)); C=put('w/hinh1.ply',tuple(np.array(alpha('w/front.png',0,0))*4-[416,416,0,0]),1); C=chan(C); D=put('w/dau1.ply',alpha('w/dfront.png',int(862.5)-240,0))
    yt=np.linspace(.95,1.5,12); core=lambda v:v[np.abs(v[:,0])<.1]; dz=np.median(prof(core(ref),yt)-prof(core(T[0]),yt)); T[0][:,2]+=dz; print('lệch z thân',dz)
    yc=np.linspace(.3,.75,10); dz=np.median(prof(ref,yc)-prof(C[0],yc)); C[0][:,2]+=dz; print('lệch z chân',dz)
    for y in (.85,.88): 
        for nm,v in(('thân',T[0]),('chân',C[0])): q=v[(np.abs(v[:,1]-y)<.01)&(v[:,0]>.08)&(v[:,0]<.3)]; print(y,nm,len(q),q.min(0).round(3) if len(q) else '',q.max(0).round(3) if len(q) else '')
    zz=lambda v:(lambda q:(np.percentile(q,2)+np.percentile(q,98))/2)(v[(np.abs(v[:,1]-.865)<.02)&(np.abs(v[:,0])>.08)&(np.abs(v[:,0])<.29)][:,2]); dz=zz(T[0])-zz(C[0]); print('khớp đùi (bỏ)',dz)
    D[0][:,2]*=.86; h=ref[(ref[:,1]>1.62)&(ref[:,1]<1.78)&(np.abs(ref[:,0])<.12)]; g=D[0][(D[0][:,1]>1.62)&(D[0][:,1]<1.78)&(np.abs(D[0][:,0])<.12)]; dz=np.percentile(h[:,2],99)-np.percentile(g[:,2],99); D[0][:,2]+=dz; print('đầu trước/sau',g[:,2].min()+dz,g[:,2].max()+dz,'ref',h[:,2].min(),h[:,2].max())
    zc=g[:,2].mean()+dz; yb=lambda px:(FY-px)/U
    # bỏ khối đế của đầu: chỉ giữ tóc trên cổ áo và trụ cổ
    def kd(v): y=v[:,1]; r=np.hypot(v[:,0]/.12,(v[:,2]-zc)/.125); return (y>yb(345))|((r<1)&(y>yb(462)))|((y>yb(396))&(np.abs(v[:,0])>.105)&(np.abs(v[:,2]-zc)<.15))
    D=cut(D,kd); a=np.linspace(0,2*np.pi,29)[:-1]; ys=np.linspace(1.56,1.745,7); cv=np.concatenate([np.stack([.083*np.cos(a),np.full(28,y),zc+.012+.083*np.sin(a)],1) for y in ys]); q=np.arange(28); cf=np.concatenate([np.concatenate([np.stack([i*28+q,(i+1)*28+q,i*28+(q+1)%28],1),np.stack([i*28+(q+1)%28,(i+1)*28+q,(i+1)*28+(q+1)%28],1)]) for i in range(6)]); cn=np.concatenate([np.stack([np.cos(a),a*0,np.sin(a)],1)]*7); NK=(cv,cf,cn)
    def big(p,k):
        v,f,n=p; m=trimesh.Trimesh(v,f,process=False); cc=trimesh.graph.connected_components(m.face_adjacency,nodes=np.arange(len(f)),min_len=k); f=f[np.concatenate(cc)]; return cut((v,f,n),lambda v:np.ones(len(v),bool))
    C=big(C,3000); D=big(D,1500); np.savez('w/ghep0.npz',**{k+i:a for k,p in(('t',T),('c',C),('d',D)) for i,a in zip('vfn',p)})
    P=[simp(T,36000,14),simp(C,18000,8),simp(D,18000,2)]; P[2]=(np.concatenate([P[2][0],NK[0]]).astype(np.float32),np.concatenate([P[2][1],NK[1]+len(P[2][0])]),np.concatenate([P[2][2],NK[2]]).astype(np.float32)); o=0; V=[];F=[];N=[];G=[]
    for i,(v,f,n) in enumerate(P): V.append(v);F.append(f+o);N.append(n);G.append(np.full(len(v),i));o+=len(v)
    V,F,N,G=map(np.concatenate,(V,F,N,G)); np.savez('w/ghep.npz',v=V,f=F,n=N,g=G); print(len(F),V.min(0),V.max(0)); trimesh.Trimesh(V-[0,1,0],F,vertex_normals=N,process=False).export('w/ghep.glb')
