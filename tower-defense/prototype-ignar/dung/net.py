import torch,cv2,numpy as np,time
import torch.nn as nn,torch.nn.functional as F
class D(nn.Module):
    def __init__(s,n=64,g=32):
        super().__init__()
        for i in range(5): setattr(s,f'conv{i+1}',nn.Conv2d(n+i*g,g if i<4 else n,3,1,1))
    def forward(s,x):
        h=[x]
        for i in range(4): h.append(F.leaky_relu(getattr(s,f'conv{i+1}')(torch.cat(h,1)),.2))
        return s.conv5(torch.cat(h,1))*.2+x
class RR(nn.Module):
    def __init__(s): super().__init__(); s.rdb1,s.rdb2,s.rdb3=D(),D(),D()
    def forward(s,x): return s.rdb3(s.rdb2(s.rdb1(x)))*.2+x
class N(nn.Module):
    def __init__(s):
        super().__init__(); c=lambda a,b:nn.Conv2d(a,b,3,1,1); s.conv_first=c(3,64); s.body=nn.Sequential(*[RR() for _ in range(23)]); s.conv_body=c(64,64); s.conv_up1=c(64,64); s.conv_up2=c(64,64); s.conv_hr=c(64,64); s.conv_last=c(64,3)
    def forward(s,x):
        a=s.conv_first(x); a=a+s.conv_body(s.body(a)); l=lambda t:F.leaky_relu(t,.2); a=l(s.conv_up1(F.interpolate(a,scale_factor=2))); a=l(s.conv_up2(F.interpolate(a,scale_factor=2))); return s.conv_last(l(s.conv_hr(a)))
m=N(); k=torch.load('w/esr.pth',map_location='cpu',weights_only=True); print(m.load_state_dict(k.get('params_ema',k))); m.eval(); T=time.time()
im=cv2.imread('../mau/ignar-chuan.png')[...,::-1].astype(np.float32)/255
for i,n in enumerate(('front','back')):
    a=im[:,i*640+104:i*640+536]; o=np.zeros((2880,432*4,3),np.float32)
    for y in range(0,720,180):
        y0,y1=max(0,y-16),min(720,y+196)
        with torch.inference_mode(),torch.autocast('cpu',dtype=torch.bfloat16): r=m(torch.from_numpy(a[y0:y1].copy()).permute(2,0,1)[None]).float()[0].permute(1,2,0).numpy()
        o[y*4:y*4+720]=r[(y-y0)*4:(y-y0)*4+720]
    cv2.imwrite(f'w/{n}4.png',(o[...,::-1].clip(0,1)*255).round().astype(np.uint8)); print(n,time.time()-T,flush=True)
