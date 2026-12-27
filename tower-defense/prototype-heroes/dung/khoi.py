# dựng khối hàng loạt: python khoi.py <bước> <độ mịn> <thư mục/tên:hạt> ...   đọc t/<thư mục>/<tên>_front.png (và _back.png nếu có), ghi <tên>.ply
import os; os.chdir('/hy')
import sys,time,types,gc,yaml,torch,numpy as np,trimesh
sys.path.insert(0,'space'); m0=types.ModuleType('pymeshlab'); m0.MeshSet=object; sys.modules['pymeshlab']=m0
from safetensors import safe_open
from PIL import Image
from scipy import ndimage as nd
from skimage import measure
from hy3dgen.shapegen.pipelines import instantiate_from_config,retrieve_timesteps
torch.set_num_threads(4); C=yaml.safe_load(open('w/config.yaml')); W='w/model.safetensors'; B=torch.bfloat16; steps,res=int(sys.argv[1]),int(sys.argv[2]); J=[('t/'+a.split(':')[0],int(a.split(':')[1])) for a in sys.argv[3:]]; T=time.time()
def P(*a): print(f'{time.time()-T:.0f}s',*a,flush=True)
def load(k,dt):
    torch.set_default_dtype(dt); m=instantiate_from_config(C[k]); torch.set_default_dtype(torch.float32)
    with safe_open(W,'pt') as f: sd={n[len(k)+1:]:f.get_tensor(n).to(dt) for n in f.keys() if n.startswith(k+'.')}
    m.load_state_dict(sd,strict=True); del sd; gc.collect(); return m.to(dt).eval()
with torch.inference_mode():
    ip=instantiate_from_config(C['image_processor']); m=None; cd={}
    L={j:f'{j[0]}.{j[1]}.lat' for j in J}; need=[j for j in J if not os.path.exists(L[j])]
    if need:
        m=load('conditioner',B)
        for d,_ in need:
            o=ip({k:Image.open(f'{d}_{k}.png') for k in('front','back') if os.path.exists(f'{d}_{k}.png')}); cd[d]=m(o['image'].to(B),view_idxs=[o['view_idxs']])
        del m; gc.collect(); P('mắt xong'); m=load('model',B); g=torch.tensor([5.],dtype=B)
        for d,sd in need:
            s=instantiate_from_config(C['scheduler']); ts,_=retrieve_timesteps(s,steps,'cpu',sigmas=np.linspace(0,1,steps)); x=torch.randn(1,3072,64,generator=torch.Generator().manual_seed(sd))
            for t in ts:
                with torch.autocast('cpu',dtype=B): v=m(x.to(B),(t.expand(1).float()/1000).to(B),cd[d],guidance=g)
                x=s.step(v.float(),t,x).prev_sample
            torch.save(x,L[d,sd]); P('khối',d,sd)
        del m; gc.collect()
    vae=load('vae',torch.float32); geo=vae.geo_decoder
    for d,sd in J:
        if os.path.exists(f'{d}.npy'): continue
        with torch.autocast('cpu',dtype=B): z=vae(torch.load(L[d,sd]).float()/vae.scale_factor).float()
        def gd(q):
            o=np.empty(len(q),np.float32)
            for a in range(0,len(q),20000):
                with torch.autocast('cpu',dtype=B): o[a:a+20000]=geo(queries=torch.from_numpy(q[a:a+20000].astype(np.float32))[None],latents=z).float().numpy()[0,:,0]
            return o
        n=res if not d.endswith('dau') else 256
        R_=n
        while n>64: n//=2
        co=lambda ix,n:np.stack(ix,1)/n*2.02-1.01; G=gd(co([a.ravel() for a in np.indices((n+1,)*3)],n)).reshape((n+1,)*3)
        while n<R_:
            near=((nd.maximum_filter(G,3)>0)&(nd.minimum_filter(G,3)<0))|((np.abs(G)<.95)&(n*2<R_)); n*=2; U=nd.zoom(G,(n+1)/G.shape[0],order=1,grid_mode=False); N=np.zeros(U.shape,bool); N[tuple((np.argwhere(near)*2).T)]=1; N=nd.binary_dilation(N,np.ones((3,3,3))); ix=np.nonzero(N); U[ix]=gd(co(ix,n)); G=U
        v,f,_,_=measure.marching_cubes(G,0.); trimesh.Trimesh(v/R_*2.02-1.01,f[:,::-1],process=False).export(f'{d}.ply'); np.save(f'{d}.npy',G.astype(np.float16)); P('lưới',d,len(f))
