import json,struct,base64,numpy as np
from scipy.ndimage import map_coordinates,gaussian_filter
from skimage.measure import marching_cubes
rng=np.random.default_rng(3)
b=open('mannequin-large.glb','rb').read()
N=json.loads(b[20:20+struct.unpack('<I',b[12:16])[0]])['nodes'][:23]
par={c:i for i,x in enumerate(N) for c in x.get('children',[])}
def q2m(q):
    x,y,z,w=q; return np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])
nm=[n['name'] for n in N]; T={n['name']:np.array(n.get('translation',[0,0,0]),float) for n in N}
# đổi tỉ lệ từ dáng lùn sang dáng orc: chân dài, cổ ngắn
LEG=1.041; T['hips'][1]=1.041+.30+.25
for s in 'lr': T['lowerleg.'+s][1]*=(.569+.30)/.569; T['foot.'+s][1]*=(.413+.25)/.413
T['head'][1]=.74; HR=T['hips'][1]/LEG
W={}
def fk(i):
    if i in W: return W[i]
    M=np.eye(4); M[:3,:3]=q2m(N[i].get('rotation',[0,0,0,1])); M[:3,3]=T[nm[i]]
    if par.get(i) is not None and par[i]<23: M=fk(par[i])@M
    W[i]=M; return M
for i in range(23): fk(i)
J={nm[i]:W[i][:3,3] for i in range(23)}
for k in ['hips','spine','chest','head','upperarm.l','lowerarm.l','wrist.l','hand.l','handslot.l','upperleg.l','lowerleg.l','foot.l','toes.l']: print(k,J[k].round(2))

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

sh,el,wr,hd,hs=[J[k+'.l'] for k in ['upperarm','lowerarm','wrist','hand','handslot']]; hp,kn,ft,to=[J[k+'.l'] for k in ['upperleg','lowerleg','foot','toes']]; H=J['head']
def ab(p): q=p.copy(); q[...,0]=np.abs(q[...,0]); return q
hy=J['hips'][1]; cy=J['chest'][1]
def torso(p):
    q=ab(p)
    d=sm(.16,ell(q,(0,hy+.17,0),(.5,.32,.36)),ell(q,(0,hy+.62,.06),(.52,.44,.42)),ell(q,(0,cy+.12,-.02),(.72,.52,.46)))
    d=sm(.10,d,ell(q,(.31,cy+.27,.30),(.33,.23,.17),rot('z',.15)),ell(q,(.56,cy-.03,-.1),(.24,.44,.27),rot('z',-.22)))
    d=sm(.12,d,cap(q,(.12,cy+.72,-.12),(.78,cy+.52,-.08),.21,.17),ell(q,(0,cy+.42,-.26),(.6,.34,.28)))
    for i in range(3): d=sm(.05,d,ell(q,(.13,hy+.42+i*.19,.40-.03*(i==0)),(.12,.085,.075)))   # cơ bụng
    d=sm(.05,d,cap(q,(.03,cy+.56,.27),(.55,cy+.62,.12),.045))
    return sm(.12,d,cap(q,(0,cy+.55,-.08),(0,H[1]+.12,.1),.29,.25))
def arm(p):
    q=ab(p); u=(el+sh)/2; f=(el+wr)/2
    d=sm(.09,cap(q,sh,el,.21,.18),ell(q,sh+[.06,.03,0],(.34,.30,.30)),ell(q,u+[.06,.09,.06],(.27,.155,.15)),ell(q,u+[.02,-.09,-.06],(.29,.15,.16)))
    d=sm(.08,d,cap(q,el,wr,.18,.12),ell(q,el+[.2,.03,.02],(.27,.18,.185)))
    c=hd+[.02,0,0]; d=sm(.06,d,ell(q,c,(.16,.115,.17)))
    return d
def fist(p):
    q=ab(p); a=hs; d=9*np.ones(q.shape[:-1])
    for i in range(4):
        z=0; o=np.array([0,0,0.]); yy=.15-.1*i   # ngón cuộn quanh cán vũ khí
        ang=np.linspace(-2.2,1.9,6); R=.105; ax=AX; pts=[a+ax*yy+R*(np.cos(t)*E1+np.sin(t)*E2) for t in ang]
        for m,n in zip(pts,pts[1:]): d=np.minimum(d,cap(q,m,n,.062))
    return d
Ws=W[nm.index('handslot.l')][:3,:3]; AX=Ws[:,1]; E1=-Ws[:,0] if abs(Ws[0,0])>.5 else Ws[:,2]; E1=np.array([1.,0,0])-AX*AX[0]; E1/=ln(E1); E2=np.cross(AX,E1)
print('handle axis',AX.round(2),'E1',E1.round(2))
def headf(p):
    q=ab(p); h=H; o=lambda x,y,z:(x,h[1]+y,z)
    d=sm(.08,ell(q,o(0,.36,.10),(.27,.29,.31)),ell(q,o(0,.10,.27),(.27,.17,.25)),ell(q,o(.17,.20,.24),(.13,.12,.16)))
    d=sm(.05,d,cap(q,o(0,.385,.385),o(.2,.41,.31),.065,.055),ell(q,o(0,.0,.41),(.17,.1,.11)))
    d=sm(.035,d,cap(q,o(0,.35,.41),o(0,.245,.485),.045,.065),ell(q,o(.065,.235,.45),(.05,.04,.055)))
    d=sub(.04,d,ell(q,o(.115,.325,.43),(.07,.045,.07))); d=sub(.02,d,ell(q,o(0,.115,.52),(.17,.018,.1)))
    d=sm(.03,d,cap(q,o(0,.07,.505),o(.12,.085,.45),.036,.026))
    e=sm(.04,cap(q,o(.24,.30,.06),o(.47,.42,-.08),.075,.045),cap(q,o(.47,.42,-.08),o(.68,.50,-.2),.045,.012)); e=sub(.03,e,cap(q,o(.33,.36,.09),o(.55,.46,-.03),.045,.015))
    return sm(.04,d,e)
def skin(p):
    d=sm(.10,torso(p),arm(p)); d=sm(.05,d,headf(p)); d=sm(.035,d,fist(p))
    return d+.006*fbm(p,5)+.0025*noise(p,17,1)
def legs(p):
    q=ab(p); m=(hp+kn)/2
    d=sm(.12,ell(q,(0,hy+.14,0),(.53,.33,.39)),cap(q,hp,kn,.30,.20),ell(q,m+[.04,.1,.05],(.27,.36,.27)))
    return sm(.08,d,cap(q,kn,ft,.2,.17))+.022*np.sin(q[...,1]*23+3*noise(q,2))*np.clip((1.9-q[...,1]),0,1)*.6+.012*fbm(q,4)
def slab(v,a,b): return np.maximum(a-v,v-b)
def boots(p):
    q=ab(p); f=ft; a=np.array([f[0],.12,f[2]]); t=np.array([to[0]+.02,.10,to[2]+.12])
    d=sm(.1,cap(q,[kn[0],kn[1]-.12,kn[2]-.01],a,.265,.20),cap(q,a+[0,0,-.06],t,.17,.155),ell(q,t,(.2,.13,.2))); d=np.maximum(d,-q[...,1]+.005)
    d=np.minimum(d,np.maximum(sm(.1,cap(q,a+[0,0,-.06],t,.20,.19)),slab(q[...,1],.0,.06)))
    for y in (.42,.62): d=np.minimum(d,np.maximum(cap(q,[kn[0],kn[1]-.12,kn[2]-.01],a,.295,.23),slab(q[...,1],y,y+.06)))
    return d+.006*fbm(q,6)
def fur(p):
    q=ab(p); y=kn[1]-.12; d=np.maximum(cap(q,[kn[0],y+.1,kn[2]],[kn[0],y-.12,kn[2]],.27,.31),slab(q[...,1],y-.2,y+.1)); r=np.stack([q[...,0]*9,q[...,1]*2,q[...,2]*9],-1)
    c=np.maximum(cap(q,(0,cy+.60,-.2),(.62,cy+.66,-.12),.25,.22),-(q[...,2]*-1+.12)) ; return np.minimum(d,c)+.045*noise(r,1)+.02*noise(r*2,1,1)
def leather(p):
    q=ab(p); t=torso(p); d=np.maximum(t-.055,slab(q[...,1],hy+.1,hy+.32))                       # thắt lưng
    pl=(p[...,0]*.62+(p[...,1]-cy)*.78); d=np.minimum(d,np.maximum(t-.042,slab(pl,-.09,.09)))    # dây đeo chéo
    d=np.maximum(d,-(hy+.05-q[...,1])*-1-9); w=q[...,0]-(.24-.10*(hy+.1-q[...,1])); 
    return np.minimum(d,np.maximum(arm(p)-.035,slab(q[...,0],el[0]+.13,wr[0]-.04)))+.004*fbm(p,8)
def cloth(p):
    y=p[...,1]; w=.02*np.sin(p[...,0]*26)*np.clip((hy+.1-y)*2,0,1); k=(hy+.2-y); o=[]
    for s in (1,-1): o.append(np.maximum(np.maximum(np.abs(p[...,2]*s-(.40+.10*k)-w)-.018,np.abs(p[...,0])-(.25-.06*k)-.03*noise(p,3)),slab(y,hy-.72+.06*noise(p*[1,0,0],7),hy+.2)))
    return np.minimum(*o)
def shell(d,t): return np.abs(d)-t
def metal(p):
    q=ab(p); d=9*np.ones(q.shape[:-1]); s=sh+np.array([.02,.03,0])
    for i,(ox,oy,r) in enumerate([(.24,-.10,.40),(.10,.0,.44),(-.05,.10,.47)]):       # giáp vai 3 lớp
        e=ell(q,s+[ox,oy,0],(r*.80,r*.86,r*.98)); n=(q[...,0]-s[0]-ox)*-.45+(q[...,1]-s[1]-oy)*.9
        l=np.maximum(shell(e,.024),-(n-.02)); d=np.minimum(d,l); d=np.minimum(d,np.maximum(np.abs(e)-.042,np.abs(n-.045)-.028))
    q2=p; b0=np.array([0,hy+.21,.47]); disk=np.maximum(ln((p-b0)[...,:2],axis=-1)-.18,np.abs(p[...,2]-b0[2])-.05); d=np.minimum(d,disk)
    pc=np.array([-.10,cy+.08,.47]); d=np.minimum(d,ell(p,pc,(.17,.17,.06)))
    for x in (.18,.36,.54): d=np.minimum(d,cap(q,el+[x,0,0],el+[x+.05,0,0],.24-.07*x*1.2))    # vòng tay
    g=np.maximum(shell(cap(q,[kn[0],kn[1]-.02,kn[2]+.03],[ft[0],.3,ft[2]+.03],.30,.235),.02),np.maximum(-(q[...,2]-kn[2]-.12),slab(q[...,1],.3,kn[1]+.02))); d=np.minimum(d,g)
    d=np.minimum(d,ell(q,[kn[0],kn[1]+.06,kn[2]+.26],(.16,.17,.08)))
    return d+.005*noise(p,6)+.002*noise(p,20,1)
def bone(p):
    q=ab(p); h=H; s=sh; d=sm(.01,cap(q,(.125,h[1]+.05,.475),(.15,h[1]+.17,.50),.035,.026),cap(q,(.15,h[1]+.17,.50),(.145,h[1]+.275,.475),.026,.006))
    for a,r in ((0,.075),(.55,.065),(-.55,.065)): 
        c=s+[.03,.42*np.cos(a)+.05,.45*np.sin(a)]; dr=np.array([.32,np.cos(a),np.sin(a)*1.0]); d=np.minimum(d,cap(q,c,c+dr*.30,r,.006))
    for i in range(5): x=-.36+i*.18; d=np.minimum(d,cap(p,(x,hy+.1,.50-abs(x)*.28),(x,hy-.02,.53-abs(x)*.28),.026,.005))
    return d+.003*noise(p,9)
def hair(p):
    h=H[1]; d=cap(p,(0,h+.62,-.02),(0,h+.80,-.14),.10,.10); pts=[(0,h+.80,-.14),(0,h+.76,-.34),(0,h+.48,-.47),(0,h+.12,-.50)]
    for i,(a,c) in enumerate(zip(pts,pts[1:])): d=sm(.05,d,cap(p,a,c,.125-.012*i,.12-.034*i))
    r=np.stack([p[...,0]*16,p[...,1]*3,p[...,2]*3],-1); return d+.018*noise(r,1)
def eyes(p): return ell(ab(p),(.112,H[1]+.325,.375),(.05,.045,.045))
hsR=J['handslot.r']; AR=W[nm.index('handslot.r')][:3,:3]
def axl(p): return (p-hsR)@AR       # toạ độ theo tay cầm: +y dọc cán
def wood(p): q=axl(p); return cap(q,(0,-.75,0),(0,1.55,0),.05,.056)+.004*noise(q*[4,1,4],3)
def blade(p):
    q=axl(p); y=q[...,1]-1.28; d=9*np.ones(q.shape[:-1])
    for s in (1,-1):
        z=q[...,2]*s; R=.52 if s>0 else .40; o=np.hypot(y,z-.18)-R; i=np.maximum(np.hypot(y-.50,z-.02)-.36,-9); i2=np.hypot(y+.50,z-.02)-.36
        t=np.abs(q[...,0])-np.clip(.05-.045*np.clip((o+.17)/.17,0,1),.004,.05); d=np.minimum(d,np.maximum.reduce([o,-i,-i2,t,.03-z]))
    d=np.minimum(d,np.maximum(np.hypot(q[...,0],q[...,2])-.10,np.abs(y)-.17)); d=np.minimum(d,cap(q,(0,1.5,0),(0,1.83,0),.06,.004))
    return np.minimum(d,np.maximum(np.hypot(q[...,0],q[...,2])-.075,np.abs(q[...,1]+.72)-.06))+.003*noise(q,9)
def grip(p): q=axl(p); return np.maximum(cap(q,(0,-.35,0),(0,.35,0),.066)+.008*np.sin(q[...,1]*70+np.arctan2(q[...,0],q[...,2])),np.abs(q[...,1])-.34)

V=.021
PARTS=[('skin',skin,None),('legs',legs,((-.9,.3,-.7),(.9,hy+.3,.7))),('boots',boots,((-.9,-.05,-.7),(.9,kn[1]+.1,.95))),('fur',fur,((-1.1,.4,-.7),(1.1,cy+1.05,.7))),('leather',leather,((-2.4,hy-.1,-.8),(2.4,cy+1,.8))),('cloth',cloth,((-.5,hy-.85,-.75),(.5,hy+.25,.75))),
 ('metal',metal,((-2.4,.1,-.75),(2.4,cy+1.2,.8))),('bone',bone,((-1.5,hy-.1,-.9),(1.5,cy+1.7,.9))),('hair',hair,((-.3,H[1]+.05,-.75),(.3,H[1]+1.05,.15))),('eyes',eyes,((-.25,H[1]+.2,.25),(.25,H[1]+.45,.5))),
 ('wood',wood,'ax'),('blade',blade,'ax'),('grip',grip,'ax')]
ALL=[f for n,f,_ in PARTS if n not in('eyes',)]
axc=np.array([hsR+AR@np.array(v) for v in [(-.15,-.9,-.8),(.15,1.95,.8),(-.15,-.9,.8),(.15,1.95,-.8)]]); AXB=(axc.min(0)-.1,axc.max(0)+.1)
lo,hi=np.minimum([-2.75,-.1,-1.0],AXB[0]),np.maximum([2.75,H[1]+1.05,1.0],AXB[1])
def grid(lo,hi,v): ax=[np.arange(l,h,v) for l,h in zip(lo,hi)]; return np.stack(np.meshgrid(*ax,indexing='ij'),-1)
CV=.045; cg=grid(lo,hi,CV).astype(np.float32); comb=np.minimum.reduce([f(cg) for f in ALL]); 
def at(p): return map_coordinates(comb,np.moveaxis((p-lo)/CV,-1,0),order=1,mode='nearest')
seg=[('hips',(0,hy,0),(0,hy+.3,0),.42),('spine',(0,hy+.38,0),(0,cy-.1,0),.42),('chest',(0,cy+.05,0),(0,cy+.5,0),.55),('head',(0,H[1]+.05,.1),(0,H[1]+.5,.1),.25)]
for s,m in (('l',1),('r',-1)):
    f=lambda v:np.array(v)*[m,1,1]
    seg+=[('upperarm.'+s,f(sh),f(el),.22),('lowerarm.'+s,f(el),f(wr),.18),('hand.'+s,f(wr+(hd-wr)*.5),f(hs+[.15,0,0]),.18),('upperleg.'+s,f(hp),f(kn),.28),('lowerleg.'+s,f(kn),f(ft),.2),('foot.'+s,f([ft[0],.15,ft[2]]),f([to[0],.1,to[2]]),.17),('toes.'+s,f([to[0],.1,to[2]+.08]),f([to[0],.1,to[2]+.25]),.17)]
def weights(p,only=None,sig=.32):
    D=np.stack([np.maximum(cap(p,a,b,0)/r,.0) for n,a,b,r in seg],-1); I=[nm.index(n) for n,*_ in seg]
    if only is not None: 
        for k,(n,*_) in enumerate(seg):
            if not any(n.startswith(o) for o in only): D[:,k]=99
    for k,(n,*_) in enumerate(seg):
        if n.endswith('.l'): D[:,k]+=9*(p[:,0]<-.03)
        if n.endswith('.r'): D[:,k]+=9*(p[:,0]>.03)
    w=np.exp(-((D-D.min(1,keepdims=True))/sig)**2*1.0-(D-D.min(1,keepdims=True))/sig); o=np.argsort(-w,1)[:,:4]; w=np.take_along_axis(w,o,1); w[w<.03]=0; w/=w.sum(1,keepdims=True); return np.array(I)[o],w
def mix(a,b,t): t=np.clip(t,0,1)[:,None]; return np.array(a)*(1-t)+np.array(b)*t
def hexc(h): return np.array([int(h[i:i+2],16)/255 for i in (0,2,4)])
out=[]; tot=0
for name,f,bb in PARTS:
    l,h=(lo,hi) if bb is None else AXB if isinstance(bb,str) else (np.array(bb[0]),np.array(bb[1])); v=.012 if name in('eyes','bone') else .016 if name in ('blade','hair') else .02 if name=='metal' else V
    g=grid(l-.03,h+.03,v).astype(np.float32); d=np.concatenate([f(s) for s in np.array_split(g,6)],0).astype(np.float32); vv,ff,nn,_=marching_cubes(d,0,spacing=(v,)*3,gradient_direction='ascent'); p=vv+l-.03
    e=.012; n=np.stack([f(p+e*np.eye(3)[i])-f(p-e*np.eye(3)[i]) for i in range(3)],-1); n/=ln(n,axis=-1,keepdims=True)+1e-9
    c=np.cross(p[ff[:,1]]-p[ff[:,0]],p[ff[:,2]]-p[ff[:,0]]); 
    if (c*n[ff[:,0]]).sum()<0: ff=ff[:,::-1]
    ao=1-sum(k*np.clip(1-at(p+n*q)/q,0,1) for q,k in ((.08,.25),(.18,.4),(.38,.35))); ao=np.clip(ao*1.25,.12,1)
    cur=np.clip(f(p-n*.03)/-.03,0,2); edge=np.clip(1-cur,0,1); N1=fbm(p,2.2); N2=noise(p,11,1)
    if name=='skin':
        col=mix(hexc('45602f'),hexc('66793a'),.5+.3*N1); col=mix(col,hexc('85905a'),.75*np.clip(n[:,2]*.7-.1,0,1)*(p[:,1]<cy+.5)); col=mix(col,hexc('8f5a3c'),.32*np.clip(N1-.5,0,1)+.5*np.exp(-((np.abs(p[:,0])-0)**2/.02+(p[:,1]-H[1]-.24)**2/.006+(p[:,2]-.5)**2/.01)))
        war=(np.abs(np.abs(p[:,0])-.10-.25*(p[:,1]-H[1]-.3))<.03)&(p[:,1]>H[1]+.14)&(p[:,2]>.2)|((np.abs(p[:,1]-cy-.28-.25*np.abs(p[:,0]))<.03)&(p[:,2]>.25)&(np.abs(p[:,0])>.18)&(p[:,1]<cy+.6)); col=mix(col,hexc('a32b1c'),war*(.75+.25*N2)); r=.58-.08*N2; m=0*r
    elif name=='legs': col=mix(hexc('4a3626'),hexc('6b4d33'),.5+.35*N1); r=.9+0*N1; m=0*r
    elif name=='boots': col=mix(hexc('33241a'),hexc('5b3d27'),.45+.3*N1+.4*edge); r=.62+0*N1; m=0*r
    elif name=='fur': col=mix(hexc('3b2c22'),hexc('9a7f62'),.4+.35*noise(np.stack([p[:,0]*9,p[:,1]*2,p[:,2]*9],-1),1)+.1*N2); r=1+0*N1; m=0*r
    elif name in('leather','grip'): col=mix(hexc('5a3219'),hexc('8d5a30'),.4+.3*N1+.6*edge); r=.6+0*N1; m=0*r
    elif name=='cloth': col=mix(hexc('6d1712'),hexc('a02a1e'),.5+.3*N1); col=mix(col,hexc('d1a24a'),(np.abs(p[:,1]-(hy-.60))<.035)); r=.95+0*N1; m=0*r
    elif name in('metal','blade'): 
        col=mix(hexc('3a3e45'),hexc('6a7078'),.5+.35*N1); col=mix(col,hexc('6b4028'),.38*np.clip(N1*.8+.5*(1-ao)-.2,0,1)); col=mix(col,hexc('e4e6e8'),(1.3 if name=='blade' else .28)*edge); r=np.clip(.42+.12*N1-.15*edge,.2,.9); m=np.clip(.85-.6*np.clip(N1-.4,0,1),0,1)
        if name=='metal': gold=((ln((p-[0,hy+.21,.5])[:,:2],axis=-1)<.19)&(p[:,2]>.4))|((ln((p-[-.10,cy+.08,.47])[:,:2],axis=-1)<.18)&(p[:,2]>.3)); col=mix(col,hexc('b9812f')*(.8+.4*edge[:,None]),gold*1.)
    elif name=='bone': col=mix(hexc('a08a63'),hexc('efe3c4'),.6+.2*N1); r=.5+0*N1; m=0*r
    elif name=='hair': col=mix(hexc('120d0b'),hexc('3a2820'),.4+.35*N2); r=.55+0*N1; m=0*r
    elif name=='eyes': fr=ln((ab(p)-[.105,H[1]+.32,.42])[:,:2],axis=-1); col=mix(hexc('e8a51f'),hexc('120804'),(fr<.014)*1.); col=mix(col,hexc('c9b48a'),(fr>.034)*1.); r=.15+0*N1; m=0*r; ao=ao*0+.9
    elif name=='wood': col=mix(hexc('4a2f1b'),hexc('7a5230'),.5+.4*noise((p-hsR)@AR*[9,1,9],1)); r=.75+0*N1; m=0*r
    if name in('wood','blade','grip'): I=np.zeros((len(p),4),int); I[:,0]=nm.index('handslot.r'); w=np.zeros((len(p),4)); w[:,0]=1
    elif name in('bone','hair','eyes','metal','fur'):
        I=np.zeros((len(p),4),int); w=np.zeros((len(p),4)); w[:,0]=1; S=np.where(p[:,0]>0,'l','r')
        if name in('hair','eyes'): I[:,0]=nm.index('head')
        else:
            zone=np.where((p[:,1]>H[1]-.02)&(np.abs(p[:,0])<.4)&(name=='bone'),'head',np.where(p[:,1]<kn[1]+.35,'lowerleg',np.where((np.abs(p[:,0])>el[0]+.1),'lowerarm',np.where((np.abs(p[:,0])>.5)&(p[:,1]>cy-.1)&(name!='fur'),'upperarm',np.where(p[:,1]>cy-.3,'chest','hips')))))
            for z in set(zone):
                k=zone==z
                for s in 'lr': kk=k&(S==s); I[kk,0]=nm.index(z if z in('head','chest','hips') else z+'.'+s)
            k=zone=='upperarm'; I[k,1]=nm.index('chest'); w[k,0]=.55; w[k,1]=.45
    elif name=='cloth': 
        I=np.zeros((len(p),4),int); w=np.zeros((len(p),4)); t=np.clip((hy+.1-p[:,1])/.8,0,1)*.42; side=np.clip(.5+p[:,0]*1.2,0,1); I[:,0]=nm.index('hips');I[:,1]=nm.index('upperleg.l');I[:,2]=nm.index('upperleg.r'); w[:,0]=1-t; w[:,1]=t*side; w[:,2]=t*(1-side)
    elif name=='boots': I,w=weights(p,['lowerleg','foot','toes'],.2)
    elif name=='legs': I,w=weights(p,['hips','upperleg','lowerleg'],.35)
    else: I,w=weights(p,None if name!='leather' else ['hips','spine','chest','lowerarm'])
    col=np.clip(col*(1+.07*N2[:,None]),0,1); lin=col**2.2*(ao[:,None]**.8)
    out.append(dict(name=name,p=p,n=n,c=np.concatenate([lin,np.clip(r,0,1)[:,None]],1),m=np.clip(m,0,1),i=I,w=w,f=ff)); tot+=len(ff); print(name,len(p),len(ff))
print('tổng tam giác',tot)
off=0; P=[];meta=[]
base=0; A={k:[] for k in 'pncmiwf'}
for o in out:
    for k in 'pncmiw': A[k].append(o[k])
    A['f'].append(o['f']+base); base+=len(o['p'])
A={k:np.concatenate(v) for k,v in A.items()}
bufs=[A['p'].astype('<f4'),np.round(A['n']*127).astype('i1'),np.round(np.sqrt(np.clip(A['c'],0,1))*255).astype('u1'),np.round(A['m']*255).astype('u1'),A['i'].astype('u1'),np.round(A['w']*255).astype('u1'),A['f'].astype('<u4')]
bin=b''; info={}
for k,x in zip(['p','n','c','m','i','w','f'],bufs):
    bin+=b'\0'*(-len(bin)%4); info[k]=[len(bin),x.size]; bin+=x.tobytes()
open('web/orc.bin','wb').write(bin)
json.dump(dict(info=info,hr=HR,bones=[dict(name=nm[i].replace('.',''),parent=par.get(i) if par.get(i) is not None and par[i]<23 else -1,t=T[nm[i]].tolist(),r=N[i].get('rotation',[0,0,0,1])) for i in range(23)]),open('web/orc.json','w')); print(len(bin)//1024,'KB')
