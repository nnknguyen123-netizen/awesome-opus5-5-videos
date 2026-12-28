# nắn vũ khí thức tỉnh: cán ngắn lại, lưỡi bè và dày hơn. python nankiem.py ignar vesna finn
import numpy as np,os,sys,shutil
# mốc theo chiều cao: hết núm đuôi, dưới chắn tay, chỗ mới của chắn tay, bề rộng lưỡi, bề dày
Q={'borin':(.05,.30,.27,1.4,1.4),'ignar':(.10,.35,.245,1.55,1.6),'vesna':(.10,.385,.25,1.65,1.9),'finn':(.10,.60,.56,1.55,1.5)}
for x in sys.argv[1:]:
    a,b,c,kx,kd=Q[x]; f=f't/v5_{x}/uv.npz'; g=f't/v5_{x}/uv.goc.npz'
    if not os.path.exists(g): shutil.copy(f,g)
    Z=dict(np.load(g)); v=Z['v'].astype(float); n=Z['n'].astype(float); lo,hi=v[:,1].min(),v[:,1].max(); t=(v[:,1]-lo)/(hi-lo)
    s=lambda p,q:(lambda x:x*x*(3-2*x))(np.clip((t-p)/(q-p),0,1)); L=s(b-.05,b+.07); D=1-s(.08,.13)
    y=np.interp(t,[0,a,b,1],[0,a*1.1,c,1]); k=1+(kx-1)*L+.25*D; kz=1+(kd-1)*L+.25*D; r=(1-c)/(1-b); m=(c-a*1.1)/(b-a); dy=np.where(t<a,1.1,np.where(t<b,m,r))
    n=n/np.c_[k,dy,kz]; n/=np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-6)
    Z['v']=np.c_[v[:,0]*k,lo+y*(hi-lo),v[:,2]*kz].astype('f4'); Z['n']=n.astype('f4'); np.savez(f,**Z); print(x,Z['v'].min(0).round(3),Z['v'].max(0).round(3))
