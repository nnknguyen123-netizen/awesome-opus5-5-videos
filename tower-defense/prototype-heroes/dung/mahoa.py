# python mahoa.py <tên=ảnh> <cạnh> ...: ảnh nháp → phóng to → mã nền để vẽ lại cỡ lớn (zi_ra/<tên>.nen.pt)
import sys; H='/hy'; sys.path[:0]=[H+'/lib2']
import torch,numpy as np; from diffusers import AutoencoderKL; from PIL import Image
v=AutoencoderKL.from_pretrained(H+'/zi/vae',torch_dtype=torch.bfloat16); v.enable_tiling(); v.tile_latent_min_size=64; v.tile_sample_min_size=512; torch.set_num_threads(4)
for a in sys.argv[2:]:
    k,f=a.split('='); im=Image.open(f).convert('RGB'); c=int(sys.argv[1]); im=im.resize((c*im.width//max(im.size)//16*16,c*im.height//max(im.size)//16*16),Image.LANCZOS); x=torch.from_numpy(np.asarray(im).copy()).permute(2,0,1)[None].float()/127.5-1
    with torch.inference_mode(): z=v.encode(x.bfloat16()).latent_dist.mode().float()
    torch.save((z-v.config.shift_factor)*v.config.scaling_factor,f'{H}/zi_ra/{k}.nen.pth'); print(k,im.size,z.shape)
