import numpy as np
from scipy.spatial import cKDTree
from scipy.ndimage import gaussian_filter,map_coordinates
from skimage.io import imsave
rng=np.random.default_rng(8); W,Hh=2048,1024; U=32.; s=U/W   # 32 x 16 đơn vị
X,Y=np.meshgrid((np.arange(W)+.5)*s,(np.arange(Hh)+.5)*s); 
def nz(sig,seed): g=gaussian_filter(np.random.default_rng(seed).normal(size=(Hh,W)),sig,mode='wrap'); return g/g.std()
wx,wy=nz(14,1)*.05,nz(14,2)*.05
pts=[]; r=0
for j in range(21):
    x=rng.uniform(0,.5); y=.4+j*.76
    while x<U: w=rng.uniform(.65,1.25); pts.append((x+w/2,y+rng.normal()*.07)); x+=w
pts=np.array(pts); d,i=cKDTree(pts*[1,1.25]).query(np.stack([X+wx,(Y+wy)*1.25],-1).reshape(-1,2),k=2); e=(d[:,1]-d[:,0]).reshape(Hh,W); i=i[:,0].reshape(Hh,W)
k=np.random.default_rng(4); tone=k.uniform(0,1,len(pts)); hh=k.uniform(.75,1,len(pts)); st=np.clip((e-.015)/.15,0,1); st=st*st*(3-2*st)
edge=np.abs(Y-8+.35*np.sin(X*2*np.pi/U*2)+.12*nz(30,5))-3.3; road=np.clip(.5-edge/.5+.25*nz(6,6),0,1); 
h=st*hh[i]*.9+.05*nz(2,7)*st+.03*nz(8,8); gh=.35+.16*nz(3,9)+.18*nz(14,10); H=h*road+gh*(1-road)
c=lambda s:np.array([int(s[a:a+2],16)/255 for a in (0,2,4)])
stone=c('7d7163')*(1-tone[i][...,None])+c('ab9d86')*tone[i][...,None]; stone=stone*(1+.09*nz(1.5,11)[...,None]+.07*nz(9,12)[...,None]); dirt=c('5e4d36')*(1+.12*nz(2,13)[...,None]); moss=c('5f6f33')
m=np.clip(nz(26,14)-.1,0,1)[...,None]*.8; low=st[...,None]; rc=dirt*(1-low)+stone*low; rc=rc*(1-m*(1-low*.6))+moss*m*(1-low*.6)
g=np.clip(.5+.28*nz(10,15)+.2*nz(2,16),0,1)[...,None]; gr=c('3f5a22')*(1-g)+c('86963c')*g; gr=gr*(.8+.45*np.clip(gh,0,1)[...,None]); dry=np.clip(nz(40,17)-.4,0,1)[...,None]*.5; gr=gr*(1-dry)+c('a08f4c')*dry
R=road[...,None]; col=rc*R+gr*(1-R); ao=np.clip(1-1.1*(gaussian_filter(H,6,mode='wrap')-H),.35,1.15)[...,None]; col=np.clip(col*ao,0,1)
gy,gx=np.gradient(H,s); n=np.stack([-gx*.16,gy*.16,np.ones_like(H)],-1); n/=np.linalg.norm(n,axis=-1,keepdims=True)
from PIL import Image
Image.fromarray((col*255).astype('u1')).save('web/ground.jpg',quality=86); Image.fromarray(((n*.5+.5)*255).astype('u1')).save('web/ground_n.jpg',quality=90)
