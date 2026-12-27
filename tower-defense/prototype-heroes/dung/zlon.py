# python zlon.py <mức> <bước> <tên[@mã mô tả]:hạt> ...: vẽ lại cỡ lớn từ nền đã mã hoá
import sys; H='/hy'; sys.path[:0]=[H+'/lib2']
import torch,time,os,numpy as np; from diffusers import ZImagePipeline,ZImageTransformer2DModel,AutoencoderKL,FlowMatchEulerDiscreteScheduler
torch.set_num_threads(4); D=H+'/zi'; T=time.time(); P=lambda *a:print(round(time.time()-T),*a,flush=True); s0,n=float(sys.argv[1]),int(sys.argv[2]); e={}
for f in('ma','mavk','masua'):
    if os.path.exists(f'{D}/{f}.pt'): e.update(torch.load(f'{D}/{f}.pt'))
tr=ZImageTransformer2DModel.from_pretrained(D+'/transformer',torch_dtype=torch.bfloat16,low_cpu_mem_usage=True); P('nạp'); sc=FlowMatchEulerDiscreteScheduler.from_pretrained(D+'/scheduler'); sh=sc.config.shift
pp=ZImagePipeline(scheduler=sc,vae=AutoencoderKL.from_pretrained(D+'/vae'),text_encoder=None,tokenizer=None,transformer=tr); raw=s0/(sh-(sh-1)*s0)
for a in sys.argv[3:]:
    k,s=a.split(':'); k,m=(k.split('@')+[k])[:2]; z=torch.load(f'{H}/zi_ra/{k}.nen.pth'); x=(1-s0)*z+s0*torch.randn(z.shape,generator=torch.Generator().manual_seed(int(s)))
    with torch.inference_mode(): o=pp(prompt=None,prompt_embeds=list(e[m]),height=z.shape[2]*8,width=z.shape[3]*8,latents=x,sigmas=np.linspace(raw,0,n+1)[:-1].tolist(),num_inference_steps=n,guidance_scale=0.,callback_on_step_end=lambda p,i,t,q:(P(k,'bước',i,round(float(t),1)),q)[1],output_type='latent').images
    torch.save(o.float(),f'{H}/zi_ra/{k}_{s}_lon.pt'); P('xong',k,s)
