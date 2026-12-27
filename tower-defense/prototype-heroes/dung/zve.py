# python zve.py <rộng> <cao> <tên:hạt> ...
import sys; H='/hy'; sys.path[:0]=[H+'/lib2']
import torch,time,gc; from diffusers import ZImagePipeline,ZImageTransformer2DModel,AutoencoderKL,FlowMatchEulerDiscreteScheduler
torch.set_num_threads(4); D=H+'/zi'; T=time.time(); P=lambda *a:print(round(time.time()-T),*a,flush=True); W,Hh=int(sys.argv[1]),int(sys.argv[2]); e={**torch.load(D+'/ma.pt'),**(torch.load(D+'/masua.pt') if __import__('os').path.exists(D+'/masua.pt') else {}),**(torch.load(D+'/mavk.pt') if __import__('os').path.exists(D+'/mavk.pt') else {})}
tr=ZImageTransformer2DModel.from_pretrained(D+'/transformer',torch_dtype=torch.bfloat16,low_cpu_mem_usage=True); P('nạp'); vae=AutoencoderKL.from_pretrained(D+'/vae',torch_dtype=torch.float32); import glob; pin=[a for a in sys.argv[3:]]
pp=ZImagePipeline(scheduler=FlowMatchEulerDiscreteScheduler.from_pretrained(D+'/scheduler'),vae=vae,text_encoder=None,tokenizer=None,transformer=tr)
for a in sys.argv[3:]:
    k,s=a.split(':')
    with torch.inference_mode():
        im=pp(prompt=None,prompt_embeds=[x for x in e[k]],height=Hh,width=W,num_inference_steps=9,guidance_scale=0.,generator=torch.Generator().manual_seed(int(s)),callback_on_step_end=lambda p,i,t,q:(P(k,'bước',i),q)[1],output_type='latent').images
    torch.save(im.float(),f'{H}/zi_ra/{k}_{s}_{W}.pt'); P('xong',k,s)
