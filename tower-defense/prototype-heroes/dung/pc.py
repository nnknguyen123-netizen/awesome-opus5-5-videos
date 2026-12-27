import sys,time,types,gc,yaml,torch,numpy as np,trimesh
sys.path.insert(0,'space'); m0=types.ModuleType('pymeshlab'); m0.MeshSet=object; sys.modules['pymeshlab']=m0
from safetensors import safe_open
from PIL import Image
from hy3dgen.shapegen.pipelines import instantiate_from_config,retrieve_timesteps
from hy3dgen.shapegen.models.autoencoders.volume_decoders import HierarchicalVolumeDecoding
torch.set_num_threads(4); C=yaml.safe_load(open('w/config.yaml')); W='w/model.safetensors'; B=torch.bfloat16; seed=int(sys.argv[1]); steps=int(sys.argv[2]); res=int(sys.argv[3]); T=time.time()
def P(*a): print(f'{time.time()-T:.0f}s',*a,flush=True)
def load(k,dt):
    torch.set_default_dtype(dt); m=instantiate_from_config(C[k]); torch.set_default_dtype(torch.float32)
    with safe_open(W,'pt') as f: sd={n[len(k)+1:]:f.get_tensor(n).to(dt) for n in f.keys() if n.startswith(k+'.')}
    print(k,m.load_state_dict(sd,strict=True)); del sd; gc.collect(); return m.to(dt).eval()
import os
with torch.inference_mode():
    if not os.path.exists('w/ccond.pt'):
        ip=instantiate_from_config(C['image_processor']); o=ip({k:Image.open(f'w/c{k}.png') for k in('front','back')}); m=load('conditioner',B); P('nạp mắt')
        c=m(o['image'].to(B),view_idxs=[o['view_idxs']]); torch.save(c,'w/ccond.pt'); del m; gc.collect(); P('xong ảnh',c['main'].shape,c['main'].float().std())
    if not os.path.exists(f'w/clat{seed}.pt'):
     c=torch.load('w/ccond.pt'); m=load('model',B); P('nạp thân'); s=instantiate_from_config(C['scheduler']); ts,_=retrieve_timesteps(s,steps,'cpu',sigmas=np.linspace(0,1,steps))
     x=torch.randn(1,3072,64,generator=torch.Generator().manual_seed(seed)); g=torch.tensor([5.],dtype=B)
     for t in ts:
         with torch.autocast('cpu',dtype=B): v=m(x.to(B),(t.expand(1).float()/1000).to(B),c,guidance=g)
         x=s.step(v.float(),t,x).prev_sample; P('bước',float(t),float(x.std()))
     del m; gc.collect(); torch.save(x,f'w/clat{seed}.pt')
    x=torch.load(f'w/clat{seed}.pt'); vae=load('vae',torch.float32); P('nạp giải mã')
    with torch.autocast('cpu',dtype=B): z=vae(x.float()/vae.scale_factor)
    geo=vae.geo_decoder
    def gd(q):
        o=np.empty(len(q),np.float32)
        for a in range(0,len(q),20000):
            with torch.autocast('cpu',dtype=B): o[a:a+20000]=geo(queries=torch.from_numpy(q[a:a+20000].astype(np.float32))[None],latents=z.float()).float().numpy()[0,:,0]
        return o
    from scipy import ndimage as nd
    n=res
    while n>64: n//=2
    co=lambda ix,n:np.stack(ix,1)/n*2.02-1.01
    G=gd(co([a.ravel() for a in np.indices((n+1,)*3)],n)).reshape((n+1,)*3); P('thô',n,G.min(),G.max(),(G>0).mean())
    while n<res:
        near=((nd.maximum_filter(G,3)>0)&(nd.minimum_filter(G,3)<0))|((np.abs(G)<.95)&(n*2<res)); n*=2
        U=nd.zoom(G,(n+1)/G.shape[0],order=1,grid_mode=False); N=np.zeros(U.shape,bool); ix=np.argwhere(near)*2; N[tuple(ix.T)]=1; N=nd.binary_dilation(N,np.ones((3,3,3)))
        ix=np.nonzero(N); P('mức',n,len(ix[0])); U[ix]=gd(co(ix,n)); G=U
from skimage import measure
v,f,_,_=measure.marching_cubes(G,0.); v=v/res*2.02-1.01; f=f[:,::-1]; M=trimesh.Trimesh(v,f,process=False); M.export(f'w/c{seed}.ply'); P('XONG',len(v),len(f),v.min(0),v.max(0))
