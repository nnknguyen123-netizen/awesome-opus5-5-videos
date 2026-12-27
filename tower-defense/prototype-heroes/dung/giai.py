# xuất ảnh từ bản nháp: python giai.py  (mọi .pt chưa có .png)
import sys,os,glob; H='/hy'; sys.path[:0]=[H+'/lib2']
import torch; from diffusers import AutoencoderKL; from PIL import Image
torch.set_num_threads(4); v=AutoencoderKL.from_pretrained(H+'/zi/vae',torch_dtype=torch.bfloat16); v.enable_tiling(); v.tile_latent_min_size=64; v.tile_sample_min_size=512
for f in glob.glob(H+'/zi_ra/*.pt'):
    o=f[:-3]+'.png'
    if os.path.exists(o): continue
    z=torch.load(f); z=(z/v.config.scaling_factor+v.config.shift_factor).bfloat16()
    if z.ndim==5: z=z[:,:,0]
    with torch.inference_mode(): x=v.decode(z).sample[0].float()
    Image.fromarray(((x.permute(1,2,0)/2+.5).clamp(0,1)*255).round().byte().numpy()).save(o); print(o)
