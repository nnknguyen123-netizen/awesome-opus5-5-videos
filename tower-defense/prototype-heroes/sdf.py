import numpy as np
from scipy.ndimage import map_coordinates,gaussian_filter
rng=np.random.default_rng(3)
ln=np.linalg.norm
def cap(p,a,b,r1,r2=None):
    r2=r1 if r2 is None else r2; a=np.array(a,float);b=np.array(b,float); d=b-a; t=np.clip(((p-a)@d)/(d@d),0,1); return ln(p-a-t[...,None]*d,axis=-1)-(r1+(r2-r1)*t)
def ell(p,c,r,rot=None):
    q=p-np.array(c,float)
    if rot is not None: q=q@rot
    r=np.array(r,float); k0=ln(q/r,axis=-1); k1=ln(q/(r*r),axis=-1)+1e-9; return k0*(k0-1)/k1
def rot(ax,a):
    c,s=np.cos(a),np.sin(a); return {'x':np.array([[1,0,0],[0,c,-s],[0,s,c]]),'y':np.array([[c,0,s],[0,1,0],[-s,0,c]]),'z':np.array([[c,-s,0],[s,c,0],[0,0,1]])}[ax]
def sm(k,*d):
    o=d[0]
    for e in d[1:]: h=np.clip(.5+.5*(e-o)/k,0,1); o=e*(1-h)+o*h-k*h*(1-h)
    return o
def sub(k,a,c): return -sm(k,-a,c)
G=[gaussian_filter(rng.normal(size=(48,48,48)),1,mode='wrap') for _ in range(3)]; G=[g/g.std() for g in G]
def noise(p,f,s=0): return map_coordinates(G[s],np.moveaxis(p*f+s*7.3,-1,0),order=1,mode='grid-wrap')
def fbm(p,f): return (noise(p,f)+.5*noise(p,f*2.1,1)+.25*noise(p,f*4.3,2))/1.3


def ab(p): q=p.copy(); q[...,0]=np.abs(q[...,0]); return q
def mix(a,b,t): t=np.clip(t,0,1)[:,None]; return np.array(a)*(1-t)+np.array(b)*t
def hexc(h): return np.array([int(h[i:i+2],16)/255 for i in (0,2,4)])
def slab(v,a,b): return np.maximum(a-v,v-b)
def grid(lo,hi,v): ax=[np.arange(l,h,v) for l,h in zip(lo,hi)]; return np.stack(np.meshgrid(*ax,indexing='ij'),-1)
