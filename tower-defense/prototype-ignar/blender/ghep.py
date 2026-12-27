# dựng lưới mới: vải mịn, viền cổ, khoá, tóc gáy, rồi tô ảnh 2048 và nướng bóng khe
import sys,cv2; sys.path.insert(0,'.')
from chung import *; from scipy import ndimage as nd
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1)); A=lambda *a:np.array(a,float); N_=lambda x:x/np.maximum(np.linalg.norm(x,axis=-1,keepdims=True),1e-9)
m,P=doc('ignar'); T=P['than']; v=T['p'].astype(float); X=xuongtg(m); names=[b['name'] for b in m['bones']]; ix=names.index
S=2048
def luoi2(p,uv0,uv1,flip=0):
    H,W=p.shape[:2]; I=np.arange(H*W).reshape(H,W); f=np.concatenate([np.stack([I[:-1,:-1],I[1:,:-1],I[:-1,1:]],-1).reshape(-1,3),np.stack([I[:-1,1:],I[1:,:-1],I[1:,1:]],-1).reshape(-1,3)])
    if flip: f=f[:,::-1]
    U,V=np.meshgrid(np.linspace(0,1,W),np.linspace(0,1,H)); uv=np.stack([uv0[0]+U*(uv1[0]-uv0[0]),uv0[1]+V*(uv1[1]-uv0[1])],-1).reshape(-1,2)/S; q=p.reshape(-1,3); n=np.zeros_like(q); c=np.cross(q[f[:,1]]-q[f[:,0]],q[f[:,2]]-q[f[:,0]]); [np.add.at(n,f[:,k],c) for k in range(3)]; return q,N_(n),f,uv
def rb(p,uv,M,flip=0): return (*luoi2(p,*uv,flip),M.reshape(-1,len(names)))
def E(d,sh): M=np.zeros((*sh,len(names))); [M.__setitem__((...,ix(k)),w) for k,w in d.items()]; return M/M.sum(-1,keepdims=True)
# ---- vải
Z=np.load('vai.npz'); g=Z['p'].reshape(int(Z['NV']),int(Z['NU']),3).astype(float); g[:14]=(lambda q:q*(1-(k:=ss(14,6,np.arange(14))[:,None,None]))+g[:14]*0+k*q)(nd.gaussian_filter(g,(1.2,1.0,0))[:14]); g=nd.gaussian_filter(g,(.8,.6,0)); NV,NU=112,151
g=np.stack([nd.map_coordinates(g[...,c],np.meshgrid(np.linspace(0,g.shape[0]-1,NV),np.linspace(0,g.shape[1]-1,NU),indexing='ij'),order=3,mode='nearest') for c in range(3)],-1)
yy=g[...,1]; ys=[X[k][1,3] for k in('cape1','cape2','cape3')]; ts=[np.ones(yy.shape),ss(ys[0]+.0,ys[0]-.24,yy),ss(ys[1]+.16,ys[1]-.16,yy),ss(ys[2]+.16,ys[2]-.16,yy),0*yy]
cape=rb(g,((8,8),(1400,2040)),E({k:np.clip(ts[i]-ts[i+1],0,1) for i,k in enumerate(('chest','cape1','cape2','cape3'))},yy.shape))
# ---- viền cổ: cuộn da rồng dọc mép trên
tp=nd.gaussian_filter1d(g[0],7,axis=0); s=np.linspace(-.05,1.05,90); c=np.stack([np.interp(s,np.linspace(0,1,NU),tp[:,k]) for k in range(3)],1); 
for e,i in((s<0,0),(s>1,-1)): c[e]=tp[i]+(np.where(s[e]<0,s[e],s[e]-1)[:,None])*A(.40,0,0)+A(0,.25,.75)*(np.abs(np.where(s[e]<0,s[e],s[e]-1))[:,None])*.5
c+=A(0,.004,-.004); t=N_(np.gradient(c,axis=0)); up=np.tile(A(0,1,0),(len(c),1)); b=N_(np.cross(t,up)); up=np.cross(b,t); th=np.linspace(0,2*np.pi,19)
sc=.5+.5*np.sin(s*np.pi*2*21)[:,None]; R=(.017+.007*np.exp(-((s-.5)/.3)**2)+.0025*np.sin(s*23+1))[:,None]*(.88+.16*sc**.6)*np.sqrt(np.clip(np.minimum(s+.05,1.05-s)/.05,.02,1))[:,None]
rol=c[:,None]+R[...,None]*(np.cos(th)[None,:,None]*up[:,None]*1.15+np.sin(th)[None,:,None]*b[:,None]*.8); col=rb(rol,((1430,1500),(2040,1770)),E({'chest':1},rol.shape[:2]))
# ---- hai khoá tròn
kh=[]
for e in(0,-1):
    o=tp[e]+A(-np.sign(tp[e][0])*.012,-.002,-.020); a=np.linspace(0,2*np.pi,33); r=A(0,.012,.02,.027,.031,.034,.035); h=A(.012,.0105,.004,.010,.011,.006,-.012); d=N_(A(np.sign(o[0])*.45,.45,-1)); e1=N_(np.cross(A(0,1,0),d)); e2=np.cross(d,e1)
    q=o+r[:,None,None]*(np.cos(a)[None,:,None]*e1+np.sin(a)[None,:,None]*e2)+h[:,None,None]*d; k=rb(q,((0,0),(1,1)),E({'chest':1},q.shape[:2])); U=A(1590,1900)+np.stack([np.cos(a)[None]*r[:,None],np.sin(a)[None]*r[:,None]],-1)/.0355*125; kh.append((k[0],k[1],k[2],U.reshape(-1,2)/S,k[4]))
# ---- tóc gáy
nh,nv=121,44; a=np.linspace(-1.95,1.95,nh); w=np.linspace(0,1,nv); y=1.815-.235*w-.012*np.sin(w*np.pi); bz=np.interp(y,[1.55,1.60,1.64,1.68,1.72,1.76,1.82],[.186,.180,.166,.128,.098,.079,.060]); bz=nd.gaussian_filter1d(bz,2.5); rx=np.interp(y,[1.56,1.64,1.72,1.82],[.128,.122,.107,.088])
tk=(.72+.28*ss(0,.2,w)); bz=bz*tk; rx=rx*tk
wob=.35*np.sin(3.1*w)[:,None]*np.sin(a*2.3)[None]; rid=np.abs(np.sin(a[None]*9+wob*5))**.7*.6+np.abs(np.sin(a[None]*23+wob*9+1))**.8*.4; am=(.004+.010*w)[:,None]; z0=.02
p=np.stack([np.sin(a)[None]*(rx[:,None]+am*rid),np.tile(y[:,None],(1,nh))+.012*np.cos(a*7)[None]*w[:,None],z0-(np.cos(a)[None]*(bz[:,None]+z0+am*rid*1.2))],-1); p[...,2]=np.where(np.abs(a)[None]>np.pi/2,z0-np.cos(a)[None]*.05,p[...,2])
hw=w[:,None]*np.ones(nh); hair=rb(p,((1430,8),(2040,900)),E({'head':ss(.62,.25,hw),'hair1':np.clip(ss(.25,.62,hw)-ss(.7,1.1,hw),0,1)+1e-6,'hair2':ss(.7,1.1,hw)*.8},hw.shape),flip=1)
# hướng mặt ra ngoài
def ngoai(k,ct):
    p,n,f,u,M=k; q=((p-ct)*n).sum(1).mean(); return (p,-n,f[:,::-1],u,M) if q<0 else k
hair=ngoai(hair,A(0,1.7,.02)); col=ngoai(col,A(0,0,0)+rol.mean((0,1))*0+A(0,1.6,-.15)); cape=ngoai(cape,A(0,1,0)); kh=[ngoai(k,A(0,1.6,0)) for k in kh]
L=[cape,col,*kh,hair]; o=0; F=[]
for k in L: F.append(k[2]+o); o+=len(k[0])
p,n,uv,M=(np.concatenate([k[i] for k in L]) for i in(0,1,3,4)); F=np.concatenate(F)
def top4(M): o=np.argsort(-M,1)[:,:4]; w=np.take_along_axis(M,o,1); w=w/w.sum(1,keepdims=True); b=np.floor(w*255).astype(int); b[:,0]+=255-b.sum(1); return o,b
I,Wt=top4(M); P['choang']=dict(p=p,n=np.c_[n*127,0*n[:,:1]].round(),i=I,w=Wt,f=F,u=(uv*65535).round().clip(0,65535)); print('vải',len(p),len(F))
# ---- khối vuông sau gáy: thu vào trong đầu
s=(np.abs(v[:,0])<.105)&(v[:,1]>1.645)&(v[:,1]<1.775)&(v[:,2]<.0); k=s*ss(1.775,1.755,v[:,1]); v[:,2]=v[:,2]*(1-.75*k); T['p']=v
ghi('ignar',m,P); np.savez('lon.npz',cape=len(cape[0]))
