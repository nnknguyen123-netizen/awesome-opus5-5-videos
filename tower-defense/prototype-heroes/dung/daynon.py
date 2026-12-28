# nỏ thức tỉnh của Tobin: thân dày hơn và gắn dây nỏ (hai lăng trụ mảnh từ cánh nỏ kéo về lẫy)
import numpy as np,os,shutil
f='t/v5_tobin/uv.npz'; g='t/v5_tobin/uv.goc.npz'
if not os.path.exists(g): shutil.copy(f,g)
Z=dict(np.load(g)); v=Z['v'].astype(float); n=Z['n'].astype(float); v[:,2]*=1.7; n[:,2]/=1.7; n/=np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-6)
uv=Z['uv'][np.argmin(v[:,1])]; F=[Z['f']]; V=[v]; N=[n]; U=[Z['uv']]; k=len(v)
near=lambda x,y:v[(abs(v[:,0]-x)<.04)&(abs(v[:,1]-y)<.06)]
lay=np.array([0,.45,near(0,.45)[:,2].max()+.012])
for s in(-1,1):
    e=near(s*.33,.86); a=np.array([s*.33,e[:,1].min()+.01,e[:,2].max()*.5]); d=lay-a; d/=np.linalg.norm(d); p=np.cross(d,[0,0,1.]); p/=np.linalg.norm(p); q=np.cross(d,p); A=np.linspace(0,2*np.pi,6,endpoint=False); o=np.cos(A)[:,None]*p+np.sin(A)[:,None]*q
    V+=[a+o*.0065,lay+o*.0065]; N+=[o,o]; U.append(np.repeat(uv[None],12,0)); F.append(np.array([t for i in range(6) for j in[(i+1)%6] for t in((k+i,k+6+i,k+j),(k+j,k+6+i,k+6+j))])); k+=12
Z.update(v=np.concatenate(V).astype('f4'),n=np.concatenate(N).astype('f4'),uv=np.concatenate(U).astype(Z['uv'].dtype),f=np.concatenate(F).astype(Z['f'].dtype)); np.savez(f,**Z); print(Z['v'].shape,lay)
