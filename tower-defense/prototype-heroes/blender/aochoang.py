# python aochoang.py <tên>: mô phỏng vải rủ trên lưng, may viền, cổ, khoá, tô ảnh. Ghi LAM/<tên>.{json,bin} và <tên>-vai*.
import sys; from chung import *; import cv2; from scipy import ndimage as nd; from scipy.spatial import ConvexHull
id_=sys.argv[1]; A=lambda *a:np.array(a,float); N_=lambda x:x/np.maximum(np.linalg.norm(x,axis=-1,keepdims=True),1e-9); rgb=lambda *a:np.array(a,np.float32)
# toi, sang: màu vải. vien, chi: nền viền và chỉ thêu. xe: chẻ giữa cho tóc dài (nửa rộng ở vai, cao độ hết chẻ). mep: kiểu gấu. rach: mức rách. dai: gấu cách đất
K={'volkar':dict(toi=(9,14,46),sang=(34,58,150),vien=(38,44,66),chi=(196,206,222),em=(70,160,255),hoa='set',mep='nhon',dai=.17,rong=1.),
   'roland':dict(toi=(9,24,84),sang=(32,78,190),vien=(24,30,58),chi=(226,176,72),em=None,hoa='sutu',mep='thang',dai=.20,rong=1.),
   'yselda':dict(toi=(92,142,196),sang=(222,240,252),vien=(120,166,212),chi=(232,244,255),em=(120,210,255),hoa='tuyet',mep='bang',dai=.13,rong=1.12,xe=(.50,1.06)),
   'seraphine':dict(toi=(176,160,132),sang=(252,246,232),vien=(232,214,176),chi=(224,170,62),em=None,hoa='mattroi',mep='cong',dai=.12,rong=1.12,xe=(.52,1.24)),
   'vesna':dict(toi=(9,7,14),sang=(38,24,54),vien=(26,16,38),chi=(120,86,170),em=(150,80,255),hoa=None,mep='rach',dai=.42,rong=1.05),
   'chua':dict(toi=(40,6,6),sang=(128,22,14),vien=(60,44,32),chi=(150,110,60),em=None,hoa=None,mep='rach',dai=.30,rong=1.),
   'tuky':dict(toi=(6,10,22),sang=(26,44,84),vien=(24,30,44),chi=(120,150,190),em=(90,190,255),hoa=None,mep='rach',dai=.22,rong=1.),
   # bộ thức tỉnh 5 sao
   'ignar5':dict(toi=(44,5,5),sang=(158,22,12),vien=(26,16,14),chi=(236,140,40),em=(255,120,30),hoa=None,mep='rach',dai=.16,rong=1.1),
   'volkar5':dict(toi=(6,10,40),sang=(26,48,150),vien=(60,44,20),chi=(236,190,84),em=(80,180,255),hoa='set',mep='nhon',dai=.13,rong=1.12),
   'roland5':dict(toi=(8,20,84),sang=(30,74,200),vien=(96,66,18),chi=(248,200,90),em=None,hoa='sutu',mep='nhon',dai=.15,rong=1.12),
   'yselda5':dict(toi=(10,30,92),sang=(52,120,214),vien=(150,190,226),chi=(232,244,255),em=(120,220,255),hoa='tuyet',mep='bang',dai=.10,rong=1.2,xe=(.50,1.06)),
   'seraphine5':dict(toi=(186,168,132),sang=(255,250,236),vien=(206,150,50),chi=(255,232,160),em=None,hoa='mattroi',mep='cong',dai=.09,rong=1.2,xe=(.52,1.24)),
   'vesna5':dict(toi=(10,6,20),sang=(62,26,104),vien=(20,14,30),chi=(180,140,240),em=(170,90,255),hoa=None,mep='rach',dai=.24,rong=1.15),
   'torvald5':dict(toi=(38,14,8),sang=(118,44,22),vien=(50,34,20),chi=(214,160,70),em=None,hoa=None,mep='rach',dai=.34,rong=1.),
   'elara5':dict(toi=(6,34,18),sang=(26,118,58),vien=(90,70,22),chi=(236,204,104),em=None,hoa=None,mep='cong',dai=.30,rong=1.02),
   'finn5':dict(toi=(44,5,6),sang=(162,22,20),vien=(86,58,18),chi=(244,190,80),em=None,hoa=None,mep='nhon',dai=.26,rong=1.02),
   # sáu tướng thêm sau
   'morwen':dict(toi=(4,12,16),sang=(18,58,62),vien=(20,30,32),chi=(170,190,178),em=(60,230,200),hoa=None,mep='rach',dai=.12,rong=1.08,xe=(.50,1.06)),
   'kaelis':dict(toi=(40,16,76),sang=(112,62,172),vien=(60,34,96),chi=(232,186,84),em=None,hoa='mattroi',mep='cong',dai=.13,rong=1.08),
   'raiden':dict(toi=(6,9,32),sang=(26,36,104),vien=(20,22,40),chi=(240,206,80),em=(255,220,70),hoa='set',mep='nhon',dai=.34,rong=.96),
   'lyra':dict(toi=(14,52,28),sang=(58,136,72),vien=(120,30,34),chi=(236,196,96),em=None,hoa=None,mep='cong',dai=.36,rong=1.),
   'morwen5':dict(toi=(2,8,12),sang=(12,46,52),vien=(56,42,16),chi=(226,180,84),em=(60,240,205),hoa=None,mep='rach',dai=.09,rong=1.2,xe=(.50,1.06)),
   'kaelis5':dict(toi=(36,10,84),sang=(110,50,196),vien=(96,66,20),chi=(255,214,110),em=(200,130,255),hoa='mattroi',mep='cong',dai=.10,rong=1.18),
   'raiden5':dict(toi=(6,6,12),sang=(34,36,62),vien=(84,58,16),chi=(255,212,84),em=(255,224,70),hoa='set',mep='nhon',dai=.2,rong=1.1),
   'freya5':dict(toi=(14,40,100),sang=(74,138,210),vien=(180,204,226),chi=(236,246,255),em=(120,215,255),hoa='tuyet',mep='bang',dai=.14,rong=1.16),
   'lyra5':dict(toi=(64,6,12),sang=(184,30,40),vien=(96,64,18),chi=(250,206,104),em=None,hoa='mattroi',mep='cong',dai=.2,rong=1.1),
   # bốn tướng bù hệ
   'pyrra':dict(toi=(74,10,6),sang=(206,62,22),vien=(110,50,14),chi=(250,190,80),em=(255,150,50),hoa='mattroi',mep='cong',dai=.14,rong=1.1,xe=(.50,1.12)),
   'zaira':dict(toi=(26,10,56),sang=(98,60,190),vien=(120,66,34),chi=(240,206,170),em=(190,130,255),hoa='set',mep='nhon',dai=.32,rong=1.),
   'malrik':dict(toi=(8,5,8),sang=(70,10,18),vien=(26,20,24),chi=(170,40,44),em=(255,50,40),hoa=None,mep='rach',dai=.12,rong=1.08,xe=(.46,1.10)),
   'halvar5':dict(toi=(8,26,78),sang=(58,122,206),vien=(110,84,36),chi=(246,220,140),em=(130,215,255),hoa='tuyet',mep='bang',dai=.15,rong=1.18),
   'pyrra5':dict(toi=(92,10,6),sang=(236,84,22),vien=(150,96,24),chi=(255,226,130),em=(255,170,60),hoa='mattroi',mep='cong',dai=.09,rong=1.2,xe=(.50,1.12)),
   'zaira5':dict(toi=(22,8,60),sang=(106,58,216),vien=(110,76,24),chi=(255,218,120),em=(200,140,255),hoa='set',mep='nhon',dai=.17,rong=1.12),
   'malrik5':dict(toi=(6,3,6),sang=(104,8,18),vien=(64,46,18),chi=(236,186,88),em=(255,50,40),hoa=None,mep='rach',dai=.09,rong=1.2,xe=(.46,1.10))}[id_]
m,P=doc(id_); than=P[0][1]; X=xuong(m); names=[b['name'] for b in m['bones']]; ix=names.index; v=than['p'].astype(float); f=than['f']; UA=X['upperarml'][:3,3]; CH=X['chest'][:3,3]; bw=UA[0]/.212; SHY=UA[1]
import bpy; from mathutils.bvhtree import BVHTree
bvh=BVHTree.FromPolygons(B(v).tolist(),f.tolist()); XM=.262*bw*K['rong']
def lung(t,x,y): h=t.ray_cast((x,2,y),(0,-1,0)); return -h[0].y if h[0] else 0
def mo(g,q,w=None): return q
# ---------- mô phỏng ----------
NU,NV=101,72; u=np.linspace(-1,1,NU); w=np.linspace(0,1,NV); U,Vv=np.meshgrid(u,w); tx=u*XM; ty=SHY+.004+.085*np.abs(u)**1.8
tz=np.array([min(lung(bvh,x+a,y+b) for a in(-.015,0,.015) for b in(-.02,-.01,0)) for x,y in zip(tx,ty)]); tz=np.minimum(tz,CH[2]-.07); tz=nd.gaussian_filter1d(tz,5)-.012+.05*np.abs(u)**6
Q=v[(np.abs(v[:,0])<.30*bw)&(v[:,1]<SHY+.05)&(v[:,2]<CH[2]+.05)]; H=ConvexHull(Q); hv=Q[H.vertices]; mp=-np.ones(len(Q),int); mp[H.vertices]=np.arange(len(hv)); hf=mp[H.simplices]; ht=BVHTree.FromPolygons(B(hv).tolist(),hf.tolist())
am=(.017+.062*Vv**.8)*(.8 if bw<.85 else 1); s=np.sin(U*np.pi*6.5+.7*np.sin(U*4.1+.6)+.5*np.sin(U*9+2))*(.75+.25*np.sin(U*5+1)); wd=XM+.24*Vv**.8*(.75+.25*bw); x=U*wd; y=ty[None]*(1-Vv)+(K['dai']+.05*np.abs(U)**2)*Vv; z=tz[None]-(.03+.2*Vv**.7)*np.minimum(1,Vv*6)+am*s-am*np.minimum(1,Vv*8)
zk=np.array([lung(ht,a,b) for a,b in zip(x.ravel(),y.ravel())]).reshape(x.shape); hh=np.minimum(1,Vv*7); z=np.where(Vv>0,np.minimum(z,(zk-.02)*hh+z*(1-hh)),z)
p0=np.stack([x,y,z],-1).reshape(-1,3); I=np.arange(NU*NV).reshape(NV,NU); q4=np.stack([I[:-1,:-1],I[1:,:-1],I[1:,1:],I[:-1,1:]],-1).reshape(-1,4); npz=f'{LAM}{id_}-vai.npz'
if not os.path.exists(npz) or 'lai' in sys.argv:
    sach(); sc=bpy.context.scene; sc.frame_start=1; sc.frame_end=60; b=luoi('nguoi',B(hv),hf); bpy.context.view_layer.objects.active=b; b.select_set(True); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.object.mode_set(mode='OBJECT'); b.modifiers.new('c','COLLISION'); b.collision.thickness_outer=.012; b.collision.cloth_friction=2
    c=luoi('vai',B(p0),q4); g=c.vertex_groups.new(name='ghim'); g.add(list(range(NU)),1,'REPLACE'); [g.add(list(range(j*NU,j*NU+NU)),float(max(.12,.6*.6**j)),'REPLACE') for j in range(1,NV)]
    k=c.modifiers.new('v','CLOTH'); S=k.settings; S.quality=5; S.mass=.35; S.tension_stiffness=S.compression_stiffness=25; S.shear_stiffness=8; S.bending_stiffness=.6; S.tension_damping=8; S.compression_damping=8; S.air_damping=2; S.vertex_group_mass='ghim'; S.pin_stiffness=1; C=k.collision_settings; C.distance_min=.012; C.collision_quality=2; C.use_self_collision=False
    for i in range(1,61): sc.frame_set(i)
    e=c.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); o=np.empty(len(e.vertices)*3,'f4'); e.vertices.foreach_get('co',o); np.savez(npz,p=Y(o.reshape(-1,3)))
# ---------- lưới ----------
S=2048
def l2(p,uv0,uv1):
    H,W=p.shape[:2]; I=np.arange(H*W).reshape(H,W); F=np.concatenate([np.stack([I[:-1,:-1],I[1:,:-1],I[:-1,1:]],-1).reshape(-1,3),np.stack([I[:-1,1:],I[1:,:-1],I[1:,1:]],-1).reshape(-1,3)]); a,b=np.meshgrid(np.linspace(0,1,W),np.linspace(0,1,H)); uv=np.stack([uv0[0]+a*(uv1[0]-uv0[0]),uv0[1]+b*(uv1[1]-uv0[1])],-1).reshape(-1,2)/S; q=p.reshape(-1,3); n=np.zeros_like(q); c=np.cross(q[F[:,1]]-q[F[:,0]],q[F[:,2]]-q[F[:,0]]); [np.add.at(n,F[:,k],c) for k in range(3)]; return q,N_(n),F,uv
def E(d,sh):
    M=np.zeros((*sh,len(names)))
    for k,w_ in d.items(): M[...,ix(k)]=w_
    return (M/M.sum(-1,keepdims=True)).reshape(-1,len(names))
def ngoai(k,ct):
    p,n,F,uv,M=k; return (p,-n,F[:,::-1],uv,M) if ((p-ct)*n).sum(1).mean()<0 else k
g=np.load(npz)['p'].reshape(NV,NU,3).astype(float); g=nd.gaussian_filter(g,(.8,.6,0)); hv2,hu=104,133
g=np.stack([nd.map_coordinates(g[...,c],np.meshgrid(np.linspace(0,NV-1,hv2),np.linspace(0,NU-1,hu),indexing='ij'),order=3,mode='nearest') for c in range(3)],-1); yy=g[...,1]; ys=[X[k][1,3] for k in('cape1','cape2','cape3')]; ts=[np.ones(yy.shape),ss(ys[0],ys[0]-.24,yy),ss(ys[1]+.16,ys[1]-.16,yy),ss(ys[2]+.16,ys[2]-.16,yy),0*yy]
cape=ngoai((*l2(g,(8,8),(1400,2040)),E({k:np.clip(ts[i]-ts[i+1],0,1) for i,k in enumerate(('chest','cape1','cape2','cape3'))},yy.shape)),A(0,1,CH[2]))
xe=K.get('xe'); tp=nd.gaussian_filter1d(g[0],5,axis=0); us=np.linspace(-1,1,hu); L=[cape]
def day(c,R,uv,seg=13):
    t=N_(np.gradient(c,axis=0)); up=np.tile(A(0,1,0),(len(c),1)); b=N_(np.cross(t,up)); up=np.cross(b,t); th=np.linspace(0,2*np.pi,seg); r=c[:,None]+R[:,None,None]*(np.cos(th)[None,:,None]*up[:,None]*1.15+np.sin(th)[None,:,None]*b[:,None]*.8); return r
ds=[(-1.03,1.03)] if not xe else [(-1.03,-xe[0]-.02),(xe[0]+.02,1.03)]
for a,b in ds:
    n_=int(44*(b-a)); q=np.linspace(a,b,n_); c=np.stack([np.interp(q,us,tp[:,k]) for k in range(3)],1); c+=A(0,.004,-.004)+(np.maximum(np.abs(q)-1,0)*np.sign(q))[:,None]*A(XM,0,0); s=(q-a)/(b-a); R=(.0135+.002*np.sin(q*21))*(.75+.25*bw)*np.sqrt(np.clip(np.minimum(s,1-s)/.03,.02,1)); r=day(c,R,None); k=(*l2(r,(1430,1500),(2040,1770)),E({'chest':1},r.shape[:2])); L.append(ngoai(k,c.mean(0)) if xe else k)
    if not xe: p,n,F,uv,M=k; o=((p-np.repeat(c,13,0))*n).sum(1).mean(); L[-1]=(p,n if o>0 else -n,F if o>0 else F[:,::-1],uv,M)
def nut(o,d,sc_):
    a=np.linspace(0,2*np.pi,29); r=A(0,.012,.02,.027,.031,.034,.035)*sc_; h=A(.012,.0105,.004,.010,.011,.006,-.012)*sc_; d=N_(d); e1=N_(np.cross(A(0,1,0),d)); e2=np.cross(d,e1); q=o+r[:,None,None]*(np.cos(a)[None,:,None]*e1+np.sin(a)[None,:,None]*e2)+h[:,None,None]*d; k=l2(q,(0,0),(1,1)); Uv=A(1590,1900)+np.stack([np.cos(a)[None]*r[:,None],np.sin(a)[None]*r[:,None]],-1)/(.0355*sc_)*125; return ngoai((k[0],k[1],k[2],Uv.reshape(-1,2)/S,E({'chest':1},q.shape[:2])),o-d*.05)
for e in(0,-1): L.append(nut(tp[e]+A(-np.sign(tp[e][0])*.010,-.002,-.018),A(np.sign(tp[e][0])*.45,.45,-1),.75+.25*bw))
o=0; F=[]
for k in L: F.append(k[2]+o); o+=len(k[0])
p,n,uv,M=(np.concatenate([k[i] for k in L]) for i in(0,1,3,4)); F=np.concatenate(F); od=np.argsort(-M,1)[:,:4]; wt=np.take_along_axis(M,od,1); wt=wt/wt.sum(1,keepdims=True); b=np.floor(wt*255).astype(int); b[:,0]+=255-b.sum(1)
cho=dict(p=p,n=np.c_[n*127,0*n[:,:1]].round(),i=od,w=b,f=F,u=(uv*65535).round().clip(0,65535)); P=[q for q in P if q[0]!='choang']; P.insert(1,('choang',cho)); ghi(LAM+id_,m,P); print(id_,'vải',len(p),len(F))
# ---------- ảnh vải ----------
rng=np.random.default_rng(3); mix=lambda a,b,k:a*(1-k)+b*k
def ns(h,w,sy,sx): g=rng.random((int(h/sy)+4,int(w/sx)+4)).astype(np.float32); return cv2.resize(g,None,fx=sx,fy=sy,interpolation=cv2.INTER_CUBIC)[:h,:w].clip(0,1)
def fbm(h,w,sy,sx,o=4):
    r=np.zeros((h,w),np.float32); a=.5; t=0
    for k in range(o): r+=a*ns(h,w,max(sy/2**k,1),max(sx/2**k,1)); t+=a; a*=.55
    return r/t
C=np.zeros((S,S,3),np.float32); AL=np.ones((S,S),np.float32); EM=np.zeros((S,S,3),np.float32); HT=np.full((S,S),.5,np.float32); RG=np.full((S,S),.8,np.float32); MT=np.zeros((S,S),np.float32)
H,W=2048,1408; Yy,Xx=np.mgrid[:H,:W].astype(np.float32); u=(Xx-8)/1392*2-1; w=(Yy-8)/2032; n1=fbm(H,W,220,60); n2=fbm(H,W,30,30); chi,vien=rgb(*K['chi']),rgb(*K['vien'])
c=mix(rgb(*K['sang']),rgb(*K['toi']),ss(-.15,1.05,w+.35*(n1-.5))[...,None].astype('f4')); c=c*(.80+.36*n1)[...,None]*(.9+.2*n2)[...,None]; wv=.5+.25*np.sin(Xx*np.pi/2)+.25*np.sin(Yy*np.pi/2+np.pi*(Xx//2%2)); c*=(.92+.16*wv)[...,None]
# gấu áo và đường chẻ giữa
e=fbm(H,W,150,95,5); e2=fbm(H,W,46,30,4); au=np.abs(u); kt=K['mep']; edge={'nhon':lambda:.90+.095*np.abs(((au*3)%1)-.5)*2*0+.095*(1-np.abs(((u*2.5+.5)%1)-.5)*2),'thang':lambda:0*u+.985,'cong':lambda:.93+.06*np.abs(np.sin(u*np.pi*3.5)),'bang':lambda:.985-.16*np.abs(((u*4.5+.35*np.sin(u*7))%1)-.5)*2*(.6+.8*e),'rach':lambda:.99-.15*np.abs(((u*4.6+.6*np.sin(u*5)+.25*(e2-.5))%1)-.5)**1.0*2*(.5+1.0*e)-.09*e2}[kt]()
dm=(edge-w)*2032
if xe: yv=g[...,1][:,hu//2]; we=np.interp(xe[1],yv[::-1],np.linspace(0,1,hv2)[::-1]); gap=xe[0]*np.sqrt(np.clip(1-(w/we),0,1))*(1-.0*w); gx=(au-gap)*696; dx=np.where(w<we,gx,np.hypot(au*696,(w-we)*2032)); dm=np.minimum(dm,dx)
exs=(1-au)*696
rach=kt in('rach',); al=dm>0; lw=ss(.42,.62,w)
if rach: sid=1-.10*ss(.45,.9,w)*fbm(H,W,60,60,4)**1.6*1.8-.004; hole=fbm(H,W,70,46,4); al&=(au<sid)&(hole-1.02+.30*ss(.62,.95,w)<0)
dt=cv2.distanceTransform(np.pad(al.astype(np.uint8),1),cv2.DIST_L2,5)[1:-1,1:-1]
bw_=46 if rach else 78; d=np.minimum(dt,exs) if not rach else exs; d=np.maximum(d,0); b=ss(bw_+2,bw_-2,d)
per=(Yy/38.)
# hoa văn trong viền: thoi lồng nhau dọc theo mép
t1=np.abs(((Xx+Yy)/44)%1-.5)*2; t2=np.abs(((Xx-Yy)/44)%1-.5)*2; tho=np.maximum(ss(.16,.05,t1),ss(.16,.05,t2)); cham=ss(.45,.3,np.hypot(((Xx+Yy)/44)%1-.5,((Xx-Yy)/44)%1-.5)*2)*ss(.0,.1,1)
tr=vien*(.75+.5*n2)[...,None]; tr=mix(tr,chi*(.55+.5*n2)[...,None],np.clip(.75*tho+.6*cham,0,1)[...,None]*(ss(12,18,d)*ss(bw_-8,bw_-14,d))[...,None]); c=mix(c,tr.astype('f4'),b[...,None].astype('f4'))
ln=np.maximum(ss(5,2.5,np.abs(d-bw_)),ss(5,2.5,np.abs(d-7))); ln=np.maximum(ln,ss(2.4,1,np.abs(d-bw_-12))*.8)*(1 if not rach else .7); c=mix(c,(chi*(.7+.5*n2)[...,None]).astype('f4'),(ln*.95)[...,None].astype('f4'))
# ---------- hình thêu ----------
def ve(kind):
    M=np.zeros((900,900),np.float32); O=(450,450); ln_=lambda a,b,w_:cv2.line(M,tuple(int(q) for q in a),tuple(int(q) for q in b),1.,w_,cv2.LINE_AA); pt=lambda r,t:(450+r*np.sin(t),450-r*np.cos(t))
    if kind=='tuyet':
        for k in range(6):
            t=k*np.pi/3; ln_(O,pt(400,t),15)
            for r,l in((130,80),(220,120),(310,80)): [ln_(pt(r,t),(pt(r,t)[0]+l*np.sin(t+s*.9),pt(r,t)[1]-l*np.cos(t+s*.9)),12) for s in(-1,1)]
        cv2.circle(M,O,46,1.,10,cv2.LINE_AA)
    elif kind=='mattroi':
        cv2.circle(M,O,120,1.,16,cv2.LINE_AA); cv2.circle(M,O,84,1.,-1,cv2.LINE_AA)
        for k in range(16):
            t=k*np.pi/8; r=400 if k%2==0 else 270; cv2.fillPoly(M,[np.array([pt(150,t-.11),pt(r,t),pt(150,t+.11)],np.int32)],1.,cv2.LINE_AA)
    elif kind=='set':
        P_=np.array([(505,30),(300,480),(430,470),(360,870),(630,360),(490,372),(600,60)],np.int32); cv2.fillPoly(M,[P_],1.,cv2.LINE_AA)
        for s in(-1,1):
            q=np.array([(450+s*(190+60*np.sin(k*1.3)),180+k*90) for k in range(7)],np.int32); cv2.polylines(M,[q],False,1.,14,cv2.LINE_AA); cv2.polylines(M,[np.array([(450+s*300,250),(450+s*250,330),(450+s*330,420),(450+s*270,560)],np.int32)],False,1.,10,cv2.LINE_AA)
    return M
h=K['hoa']; EMB=np.zeros((H,W),np.float32); GL=np.zeros((H,W),np.float32)
if h=='sutu':
    # lấy đúng con sư tử vàng trên giáp ngực của tranh gốc
    J=json.load(open(f'{T3}{id_}/khop.json')); I=cv2.imread(f'{T3}{id_}/front4.png',-1); cy=int((J['shl'][1]+J['shr'][1])/2); q=I[cy+40:cy+420,1152-190:1152+190,:3]; hs=cv2.cvtColor(q,cv2.COLOR_BGR2HSV); mk=((hs[...,0]>12)&(hs[...,0]<34)&(hs[...,1]>95)&(hs[...,2]>70)).astype(np.uint8); mk=cv2.morphologyEx(mk,cv2.MORPH_CLOSE,np.ones((7,7))); nl,lb,st,ct=cv2.connectedComponentsWithStats(mk); j=1+np.argmax([st[i,4]-3*np.hypot(ct[i,0]-190,ct[i,1]-190)*8 for i in range(1,nl)]); mk=(lb==j).astype(np.uint8); ho=nd.binary_fill_holes(mk); x0,y0,a_,b_=st[j,:4]; q=q[y0:y0+b_,x0:x0+a_]; mk=ho[y0:y0+b_,x0:x0+a_].astype(np.float32); s_=640/max(a_,b_); q=cv2.resize(q,None,fx=s_*1.55,fy=s_,interpolation=cv2.INTER_CUBIC)[...,::-1].astype(np.float32); mk=cv2.GaussianBlur(cv2.resize(mk,(q.shape[1],q.shape[0]),interpolation=cv2.INTER_CUBIC),(0,0),1.5).clip(0,1); hh_,ww=mk.shape; y1,x1=560,704-ww//2; g_=q.mean(-1,keepdims=True)/255; q=chi*(.25+1.25*g_); r=c[y1:y1+hh_,x1:x1+ww]; r[:]=mix(r,q.astype('f4'),mk[...,None]); EMB[y1:y1+hh_,x1:x1+ww]=mk*(.4+.6*g_[...,0])
elif h:
    M=ve(h); n_,cyy={'tuyet':(520,1500),'mattroi':(560,1330),'set':(760,860)}[h]; wn=int(n_*1.45); M=cv2.resize(M,(wn,n_),interpolation=cv2.INTER_AREA); y1,x1=cyy-n_//2,704-wn//2; EMB[y1:y1+n_,x1:x1+wn]=M
    if h!='set':
        k_=cv2.resize(ve(h),(240,170),interpolation=cv2.INTER_AREA)
        for yy_,xx_ in((900,300),(900,1108),(1250,250),(1250,1158),(1700,330),(1700,1078)): EMB[yy_-85:yy_+85,xx_-120:xx_+120]=np.maximum(EMB[yy_-85:yy_+85,xx_-120:xx_+120],k_*.8)
    st=.72+.28*np.sin((Xx+Yy)*.9); c=mix(c,(chi*(st*(.7+.45*n2))[...,None]).astype('f4'),(EMB*.92)[...,None])
if K['em'] and h=='set': GL=EMB*(.35+.65*ss(.45,.6,n2))
Ec=np.zeros((H,W,3),np.float32)
if K['em']:
    em=rgb(*K['em']); Ec+=em*(GL*.55)[...,None]
    if kt=='bang': fr=ss(330,10,dt)*ss(.35,.7,w)*(.4+.6*ss(.4,.62,fbm(H,W,26,26))); c=mix(c,rgb(238,250,255),(fr*.7)[...,None].astype('f4')); Ec+=em*(fr*.10+ss(8,1,dt)*.3*lw)[...,None]
    if rach: bu=ss(70,6,dt+24*(e2-.5))*lw; c=mix(c,rgb(5,5,9),(bu*.9)[...,None].astype('f4')); Ec+=em*((ss(9,1.5,dt)*.55+.35*ss(26,8,dt)*ss(.45,.62,e2))*lw)[...,None]
elif rach: bu=ss(90,6,dt+30*(e2-.5))*lw; c=mix(c,rgb(14,9,7),(bu*.85)[...,None].astype('f4')); mud=ss(.6,1.,w)*ss(.4,.7,n1); c=mix(c,rgb(42,32,22),(mud*.5)[...,None].astype('f4'))
C[:,:W]=c; AL[:,:W]=al; EM[:,:W]=Ec; HT[:,:W]=.32*wv*(1-b)+.5*tho*b+.45*ln+.5*EMB; RG[:,:W]=.88-.34*ln-.3*b*tho-.3*EMB; kl=0 if id_=='yselda' else 1; MT[:,:W]=kl*(.65*ln+.35*b*np.clip(tho+cham,0,1)+.5*EMB*(h!='set'))
# dây cổ bện và khoá
Hh,Ww=290,632; y_,x_=np.mgrid[:Hh,:Ww].astype(np.float32); tw=np.abs(np.sin((x_/79+y_/16)*np.pi)); c=mix(chi*.28,chi*1.0,tw[...,None])*(.8+.3*fbm(Hh,Ww,30,30)[...,None]); C[1490:1780,1416:]=c; HT[1490:1780,1416:]=tw; RG[1490:1780,1416:]=.42; MT[1490:1780,1416:]=.75
y_,x_=np.mgrid[:268,:632].astype(np.float32); r=np.hypot(x_-174,y_-120)/125; a=np.arctan2(y_-120,x_-174); nn=fbm(268,632,20,20)[...,None]; c=chi*(.55+.6*nn)*(1-.45*ss(.05,0,np.abs(r-.62)))[...,None]*(.75+.4*np.abs(np.sin(a*8)))[...,None]; gem=ss(.5,.44,r); gc=rgb(*(K['em'] or ((40,90,220) if id_=='roland' else (60,140,240) if id_=='seraphine' else (170,30,16)))); c=mix(c,gc*(.35+.75*ss(.5,.0,np.hypot(x_-150,y_-95)/125))[...,None],gem[...,None]); C[1780:,1416:]=c; EM[1780:,1416:]=gc*(.35*gem)[...,None]; RG[1780:,1416:]=.3; MT[1780:,1416:]=.9*(1-gem)
idx=nd.distance_transform_edt(AL<.5,return_distances=False,return_indices=True); C=C[tuple(idx)].clip(0,255)
bc=ao(cho,[P[0][1]],1024,32,.12); bc=cv2.resize(cv2.GaussianBlur(bc.astype('f4'),(0,0),2),(S,S)).clip(0,1); bc[:,:1404]=np.maximum(bc[:,:1404],.30); bc[:120]=np.maximum(bc[:120],.55)
CC=(C*(.42+.68*np.clip((bc-.12)/.75,0,1))[...,None]).clip(0,255)[...,::-1]; al=cv2.GaussianBlur((AL*255).astype('u1'),(0,0),.8); J=lambda n,a,s,q:cv2.imwrite(f'{LAM}{id_}-{n}',cv2.resize(a.astype('f4'),(s,s),interpolation=cv2.INTER_AREA).clip(0,255),q)
J('vai.webp',np.dstack([CC,al]),1536,[cv2.IMWRITE_WEBP_QUALITY,86]) if 0 else cv2.imwrite(f'{LAM}{id_}-vai.webp',cv2.resize(np.dstack([CC,al]).astype('u1'),(1536,1536),interpolation=cv2.INTER_AREA),[cv2.IMWRITE_WEBP_QUALITY,86])
hb=cv2.GaussianBlur(HT,(0,0),.8); gx,gy=cv2.Sobel(hb,5,1,0)*1.1,cv2.Sobel(hb,5,0,1)*1.1; nm=np.dstack([-gx,-gy,np.ones_like(hb)]); nm/=np.linalg.norm(nm,axis=2,keepdims=True); nm[...,1]*=-1; J('vainoi.jpg',(nm[...,::-1]*.5+.5)*255,1024,[1,88]); J('vaipbr.jpg',np.dstack([MT*255,RG*255,bc*255]),1024,[1,86]); J('vaisang.jpg',EM[...,::-1],512,[1,86])
