# nắn kiếm thức tỉnh của Ignar: cán ngắn lại, lưỡi bè và dày hơn
import numpy as np,os,shutil
f='t/v5_ignar/uv.npz'; g='t/v5_ignar/uv.goc.npz'
if not os.path.exists(g): shutil.copy(f,g)
Z=dict(np.load(g)); v=Z['v'].astype(float); n=Z['n'].astype(float); print({k:a.shape for k,a in Z.items()},v.min(0),v.max(0))
lo,hi=v[:,1].min(),v[:,1].max(); t=(v[:,1]-lo)/(hi-lo); s=lambda a,b:(lambda x:x*x*(3-2*x))(np.clip((t-a)/(b-a),0,1))
y=np.interp(t,[0,.1,.35,1],[0,.11,.245,1]); k=1+.55*s(.3,.42); kz=1+.6*s(.3,.42); k+=.25*(1-s(.08,.13)); kz+=.25*(1-s(.08,.13))
dy=np.interp(t,[0,.1,.1001,.35,.3501,1],[1.1,1.1,.54,.54,1.16,1.16])
v=np.c_[v[:,0]*k,lo+y*(hi-lo),v[:,2]*kz]; n=n/np.c_[k,dy,kz]; n/=np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-6)
Z['v']=v.astype('f4'); Z['n']=n.astype('f4'); np.savez(f,**Z); print(v.min(0),v.max(0))
