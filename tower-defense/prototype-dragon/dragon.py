import os
os.environ['OPENBLAS_NUM_THREADS']='1'
import json,numpy as np
from multiprocessing import Pool
from skimage.measure import marching_cubes
from sdf import *
B={}  # xương: tên -> (cha, vị trí)
def add(n,p,x): B[n]=(p,np.array(x,float))
add('hips',None,(0,3.0,-1.6)); add('spine','hips',(0,3.15,-.4)); add('chest','spine',(0,3.3,.8))
add('neck1','chest',(0,3.75,1.8)); add('neck2','neck1',(0,4.45,2.5)); add('neck3','neck2',(0,5.15,3.0)); add('head','neck3',(0,5.7,3.6)); add('jaw','head',(0,5.52,3.72))
tl=[(0,2.95,-2.5),(0,2.7,-3.7),(0,2.35,-4.95),(0,2.0,-6.2),(0,1.7,-7.4),(0,1.5,-8.6),(0,1.4,-9.8)]
for i,t in enumerate(tl[:6]): add(f'tail{i+1}','hips' if i==0 else f'tail{i}',t)
LEG={'F':[(.85,3.0,1.0),(1.18,1.8,.45),(1.12,.55,.9),(1.12,.14,1.45)],'H':[(.8,2.85,-1.5),(1.2,1.75,-.75),(1.12,.72,-1.75),(1.12,.14,-1.15)]}
WNG=dict(a=(.55,4.0,.75),b=(2.6,5.8,0.),c=(4.8,6.6,1.0)); TIP=[(9.6,6.1,-.2),(8.6,4.0,-2.9),(5.9,3.1,-4.5)]; BODY=(.62,3.55,-1.9)
for s,m in(('l',1),('r',-1)):
    f=lambda v:(v[0]*m,v[1],v[2])
    for k in 'FH':
        for i,n in enumerate(['a','b','c']): add(f'{k}{n}{s}',('chest' if k=='F' else 'hips') if i==0 else f'{k}{"ab"[i-1]}{s}',f(LEG[k][i]))
    add('Wa'+s,'chest',f(WNG['a'])); add('Wb'+s,'Wa'+s,f(WNG['b']))
    for i in range(3): add(f'W{i}{s}','Wb'+s,f(WNG['c']))
nm=list(B); P={n:B[n][1] for n in nm}
h=P['head']; o=lambda x,y,z:h+np.array([x,y,z])
SP=[(tl[6],.03),(tl[5],.10),(tl[4],.19),(tl[3],.29),(tl[2],.40),(tl[1],.54),(tl[0],.70),((0,3.0,-1.6),.88),((0,3.1,-.4),.92),((0,3.25,.8),1.02),((0,3.8,1.75),.70),((0,4.45,2.45),.50),((0,5.15,2.98),.42),((0,5.68,3.55),.38)]
def trunk(p):
    q=ab(p); d=None
    for (a,r1),(b,r2) in zip(SP,SP[1:]): e=cap(q*[1.1,1,1],np.array(a)*[1.1,1,1],np.array(b)*[1.1,1,1],r1,r2); d=e if d is None else sm(.14,d,e)
    d=sm(.25,d,ell(q,(.5,3.35,.75),(.5,.75,.75)),ell(q,(.42,3.0,-1.5),(.5,.62,.75)),ell(q,(0,2.75,.6),(.75,.7,.9)))
    d=sm(.12,d,cap(q,(.5,3.9,.8),(.35,3.6,-.6),.3,.12))
    # vảy bụng xếp lớp
    under=np.clip((-(q[...,1]-line(q[...,2]))-.25)/.3,0,1)*np.clip(1-q[...,0]/.6,0,1)
    t=(q[...,2]*2.4+q[...,1]*(q[...,2]>1.5)*1.6)%1
    return d-.07*under*t+.012*fbm(p,2.5)
def line(z): a=np.array([s[0] for s in SP]); return np.interp(z,a[:,2],a[:,1])
def leg(p):
    q=ab(p); d=9*np.ones(q.shape[:-1])
    for k,(R1,R2,R3) in dict(F=(.46,.24,.17),H=(.60,.27,.17)).items():
        a,b,c,t=map(np.array,LEG[k]); m=(a+b)/2; e=sm(.14,cap(q,a,b,R1,R2),ell(q,m*[1.04,1.06,1],(.42,.62,.46 if k=='F' else .62)))
        e=sm(.1,e,cap(q,b,c,R2*1.02,R3)); e=sm(.08,e,ell(q,(b*2+c)/3,(.24,.36,.27))); e=sm(.08,e,cap(q,c,[t[0],.24,t[2]-.12],R3*1.05,.23))
        for x in (-.24,0,.24): e=sm(.05,e,cap(q,[t[0]+x*.5,.23,t[2]-.12],[t[0]+x*1.25,.13,t[2]+.36-abs(x)*.35],.12,.085))
        e=sm(.04,e,cap(q,[t[0],.24,t[2]-.2],[t[0]+.05,.15,t[2]-.62],.10,.05)); d=np.minimum(d,np.maximum(e,.0-q[...,1]+.01))
    return d+.012*fbm(p,3)
def skull(p):
    q=ab(p); d=sm(.12,ell(q,o(0,.14,.1),(.42,.35,.5)),cap(q*[1,1.12,1],o(0,.06,.4)*[1,1.12,1],o(0,-.02,1.3)*[1,1.12,1],.34,.21),ell(q,o(.32,-.02,.12),(.2,.2,.36)))
    d=sm(.06,d,cap(q,o(.27,.38,.18),o(.2,.23,.88),.12,.05),ell(q,o(.10,.10,1.38),(.11,.10,.16)),cap(q,o(0,.24,.5),o(0,.14,1.2),.10,.06))
    d=sub(.04,d,ell(q,o(.36,.17,.56),(.13,.085,.17))); d=sub(.02,d,ell(q,o(.14,.13,1.5),(.035,.03,.07)))
    lip=-(q[...,1]-(h[1]-.13+.05*np.cos((q[...,2]-h[2])*5))); d=np.maximum(d,np.where(q[...,2]>h[2]+.12,lip,-9)); d=sub(.05,d,ell(q,o(0,-.18,.95),(.16,.09,.5)))
    return sm(.12,d,cap(q,(0,5.35,3.2),o(0,-.02,.0),.37,.36))+.008*fbm(p,4)
def jaw(p):
    q=ab(p); d=sm(.06,cap(q,o(.2,-.26,.05),o(.1,-.31,1.12),.15,.09),cap(q,o(0,-.32,.2),o(0,-.33,1.18),.17,.10)); top=(q[...,1]-(h[1]-.17+.05*np.cos((q[...,2]-h[2])*5))); d=np.maximum(d,top)
    d=sub(.04,d,ell(q,o(0,-.14,.7),(.12,.09,.55))); return sm(.03,d,cap(q,o(0,-.38,1.05),o(0,-.56,1.0),.05,.012))+.006*fbm(p,4)
def tongue(p): q=ab(p); return ell(q,o(0,-.21,.7),(.09,.035,.45))
def horn(p):
    q=ab(p); d=9*np.ones(q.shape[:-1])
    def ch(pts,rs):
        nonlocal d; 
        for (a,b),(r,s) in zip(zip(pts,pts[1:]),zip(rs,rs[1:])): d=np.minimum(d,cap(q,a,b,r,s))
    ch([o(.24,.34,-.02),o(.38,.62,-.42),o(.46,.76,-.9),o(.44,1.0,-1.38)],[.13,.11,.075,.008]); ch([o(.42,.08,-.12),o(.66,.14,-.5),o(.74,.26,-.82)],[.08,.055,.006]); ch([o(.38,-.14,-.05),o(.56,-.2,-.4)],[.065,.006]); ch([o(.34,.24,-.1),o(.58,.42,-.52),o(.68,.62,-.95)],[.085,.06,.006]); ch([o(.12,.36,-.1),o(.17,.66,-.42),o(.2,.78,-.72)],[.07,.05,.006]); ch([o(.36,-.02,.42),o(.52,.04,.2)],[.05,.006]); ch([o(.2,-.36,.1),o(.27,-.62,-.12)],[.05,.006]); ch([o(.17,.36,.42),o(.24,.52,.24)],[.05,.006])
    for y,z,x in ((5.25,3.0,.40),(4.85,2.65,.45),(4.45,2.35,.50),(4.0,1.95,.60)): ch([(x*.9,y,z),(x+.2,y+.1,z-.3),(x+.24,y+.24,z-.56)],[.075,.05,.006])
    ch([o(0,.18,1.28),o(0,.36,1.24)],[.05,.006])
    for i in range(6): z=.28+i*.19; ch([o(.215-.012*i,-.10,z),o(.21-.012*i,-.26-.05*(i==4),z+.01)],[.034,.004])
    for i in range(5): z=.34+i*.18; ch([o(.17-.012*i,-.2,z),o(.175-.012*i,-.08,z)],[.028,.004])
    # gai lưng
    Z=np.arange(-9.2,3.3,.40); a=np.array([s[0] for s in SP]); R=np.array([s[1] for s in SP])
    for z in Z:
        y=np.interp(z,a[:,2],a[:,1]); r=np.interp(z,a[:,2],R); g=.20+.32*np.exp(-((z-1.2)/2.6)**2)+.12*np.exp(-((z+3)/3)**2); nz=-.45 if z>1.5 else 0; b=np.array([0,y+r*.93,z+nz*r*1.2]); ch([b-[0,.05,0],b+[0,g*.7,-g*.45],b+[0,g*1.05,-g*1.15]],[g*.27,g*.16,.006])
    for k in 'FH':
        t=np.array(LEG[k][3])
        for x in (-.24,0,.24): e=np.array([t[0]+x*1.25,.15,t[2]+.38-abs(x)*.35]); ch([e,e+[x*.12,.04,.17],e+[x*.2,-.09,.31]],[.075,.055,.006])
        ch([[t[0]+.05,.15,t[2]-.6],[t[0]+.05,.06,t[2]-.82]],[.05,.006])
    ch([np.array(WNG['c'])+[0,.05,.05],np.array(WNG['c'])+[.05,.38,.35]],[.09,.006])
    e=np.array(tl[6]); d=np.minimum(d,np.maximum(ell(q,e+[0,0,-.1],(.32,.05,.42)),q[...,0]*1.0+(-(q[...,2]-e[2])-.32)*.8))
    return d+.004*noise(p,8)
def warm(p):
    q=ab(p); a,b,c=[np.array(WNG[k]) for k in 'abc']; d=sm(.1,cap(q,a,b,.27,.15),ell(q,(a*2+b)/3,(.42,.42,.24)),cap(q,b,c,.15,.10))
    for t in TIP:
        t=np.array(t); m=(c+t)/2+[0,.16,0]; d=sm(.03,d,cap(q,c,m,.085,.055)); d=sm(.02,d,cap(q,m,t,.055,.014))
    return d+.006*fbm(p,4)
def eyes(p): return ell(ab(p),o(.325,.165,.56),(.085,.075,.11))
PARTS=[('trunk',trunk,[(-1.5,.9,-9.95),(1.5,6.2,3.7)],.042),('leg',leg,[(-1.95,0,-2.6),(1.95,3.8,2.2)],.036),('skull',skull,[tuple(o(-.65,-.7,-.6)),tuple(o(.65,.75,1.65))],.018),('jaw',jaw,[tuple(o(-.4,-.7,-.2)),tuple(o(.4,0,1.4))],.018),('tongue',tongue,[tuple(o(-.12,-.3,.2)),tuple(o(.12,-.1,1.2))],.02),
 ('horn',horn,[(-1.9,0,-10.6),(1.9,6.9,5.3)],.026),('claw',horn,[(4.5,6.4,.75),(5.1,7.2,1.6)],.022),('warm',warm,[(.2,2.9,-4.7),(9.8,7.1,1.35)],.034),('eyes',eyes,[tuple(o(-.45,.05,.4)),tuple(o(.45,.28,.72))],.012)]
C0,C1,CV=np.array([-4.5,-.2,-10.7]),np.array([4.5,7.2,5.6]),.09
seg=[('hips',(0,3,-2.1),(0,3.05,-1.1),.9),('spine',(0,3.1,-.7),(0,3.2,.1),.95),('chest',(0,3.3,.6),(0,3.6,1.4),1.0),('neck1',P['neck1'],P['neck2'],.6),('neck2',P['neck2'],P['neck3'],.46),('neck3',P['neck3'],P['head'],.4)]+[(f'tail{i+1}',tl[i],tl[i+1],[.62,.47,.35,.24,.15,.08][i]) for i in range(6)]
def W(p,seg,sig=.3):
    D=np.stack([cap(p,a,b,0)/r for n,a,b,r in seg],-1); w=np.exp(-((D-D.min(1,keepdims=True))/sig)*1.5); k=np.argsort(-w,1)[:,:4]; w=np.take_along_axis(w,k,1); w[w<.04]=0; w/=w.sum(1,keepdims=True); return np.array([nm.index(s[0]) for s in seg])[k],w
def pad(I,w): n=4-I.shape[1]; return np.pad(I,((0,0),(0,max(0,n)))),np.pad(w,((0,0),(0,max(0,n))))
def sideseg(p,mk):
    I=np.zeros((len(p),4),int); w=np.zeros((len(p),4))
    for s,m in(('l',1),('r',-1)):
        k=(p[:,0]*m>=0)
        if k.any(): I[k],w[k]=pad(*W(p[k],mk(s,m)))
    return I,w
def legseg(s,m):
    f=lambda v:np.array(v)*[m,1,1]; r=[]
    for k in 'FH': a,b,c,t=map(f,LEG[k]); r+=[(k+'a'+s,a,b,.42),(k+'b'+s,b,c,.24),(k+'c'+s,c,t+[0,0,.3],.2)]
    return r+[('chest',(m*.3,3.4,1),(m*.4,3.3,.6),.55),('hips',(m*.3,3.2,-1.5),(m*.35,3.1,-1.2),.5)]
def comb_s(z): q=grid((C0[0],C0[1],z),(C1[0],C1[1],z+CV*.5),CV); return np.minimum.reduce([f(q) for f in(trunk,leg,skull,jaw,horn,warm)])
def band(f,g,v,k=4):
    c=f(g[::k,::k,::k]); nx=np.minimum(np.round(np.arange(g.shape[0])/k).astype(int),c.shape[0]-1); ny=np.minimum(np.round(np.arange(g.shape[1])/k).astype(int),c.shape[1]-1); nz=np.minimum(np.round(np.arange(g.shape[2])/k).astype(int),c.shape[2]-1)
    d=c[np.ix_(nx,ny,nz)].astype('f4'); m=np.abs(d)<v*k*1.35+.02; q=g[m]; d[m]=np.concatenate([f(x) for x in np.array_split(q,max(1,len(q)//200000))]); return d
def job(a):
    name,f,(lo,hi),v=a; lo=np.array(lo)-.05; hi=np.array(hi)+.05; g=grid(lo,hi,v); d=band(f,g,v); vv,ff,_,_=marching_cubes(d,0,spacing=(v,)*3); p=vv+lo; e=.015; n=np.stack([f(p+e*np.eye(3)[i])-f(p-e*np.eye(3)[i]) for i in range(3)],-1); n/=ln(n,axis=-1,keepdims=True)+1e-9
    print('  xong',name,flush=True)
    c=np.cross(p[ff[:,1]]-p[ff[:,0]],p[ff[:,2]]-p[ff[:,0]])
    if (c*n[ff[:,0]]).sum()<0: ff=ff[:,::-1]
    return name,p,n,ff,np.clip(1+f(p-n*.05)/.05,0,1)
def paint(name,p,n,edge,at):
    ao=1-sum(k*np.clip(1-at(p+n*q)/q,0,1) for q,k in ((.15,.2),(.4,.4),(.8,.3))); ao=np.clip(ao*1.25,.15,1); N1=fbm(p,1.1); N2=noise(p,6,1); sc=1.+0*N1
    red=mix(hexc('2b1a1a'),hexc('74301f'),.5+.33*N1)
    if name in('trunk','leg','skull','jaw','warm'):
        col=red; r=.46+.06*N2
        if name=='trunk': ln_=line(p[:,2]); col=mix(col,hexc('120d10'),np.clip((p[:,1]-ln_)*1.5-.25+.25*N1,0,.85)); b=np.clip((-(p[:,1]-ln_)-.18)/.25,0,1)*np.clip((.62-np.abs(p[:,0]))/.12,0,1)*np.clip(-n[:,1]*2+.6+2*(p[:,2]>1.6)*np.clip(n[:,2],0,1),0,1); t=(p[:,2]*2.4+p[:,1]*(p[:,2]>1.5)*1.6)%1; col=mix(col,mix(hexc('6a3a24'),hexc('b88a5e'),t*1.1),b); sc=1-b
        if name=='leg': col=mix(col,hexc('120d10'),np.clip((.9-p[:,1])*.9,0,.7))
        if name=='skull': col=mix(col,hexc('120d10'),np.clip((p[:,1]-h[1]-.12)*2.2,0,.8)); m=(n[:,1]<-.6)&(p[:,2]>h[2]+.3)&(np.abs(p[:,0])<.22); col=mix(col,hexc('5c1520'),m*1.); sc=1-m*.9
        if name=='jaw': col=mix(col,hexc('9a6a46'),np.clip(-n[:,1]*1.2,0,1)); m=(n[:,1]>.5); col=mix(col,hexc('5c1520'),m*1.); sc=1-m*.9
        if name=='warm': col=mix(col,hexc('120d10'),.45+0*N1); sc=sc*.8
        col=col*(1+.25*edge[:,None])
    elif name=='tongue': col=mix(hexc('8a2430'),hexc('b84a50'),.5+.3*N1); r=.3+0*N1; sc*=0
    elif name in('horn','claw'): col=mix(hexc('2a211b'),hexc('d9c39a'),.42+.3*N1+.5*edge); r=.42+0*N1; sc*=0; k=(p[:,2]>h[2]+.2)&(p[:,1]<h[1]+.05)&(p[:,1]>h[1]-.4); col[k]=hexc('efe6cf')
    elif name=='eyes':
        q=np.stack([np.abs(p[:,0]),p[:,1],p[:,2]],-1)-o(.40,.165,.58); col=mix(hexc('ffb52a'),hexc('0a0402'),(np.abs(q[:,2])<.013)*1.); r=.1+0*N1; sc*=0; ao=ao*0+1
    return np.concatenate([np.clip(col,0,1)**2.2*ao[:,None]**.8,np.clip(r,0,1)[:,None]],1),sc
def main():
    zs=np.arange(C0[2],C1[2],CV)
    with Pool(4) as po: comb=np.concatenate(po.map(comb_s,zs,8),2); res=po.map(job,PARTS,1)
    at=lambda p:map_coordinates(comb,np.moveaxis((np.asarray(p)-C0)/CV,-1,0),order=1,mode='nearest')
    A={k:[] for k in 'pncmiwf'}; base=0; tot=0
    def push(p,n,c,m,I,w,f):
        nonlocal base; [A[k].append(v) for k,v in zip('pncmiw',(p,n,c,m,I,w))]; A['f'].append(f+base); base+=len(p)
    for name,p,n,f,edge in res:
        c,m=paint(name,p,n,edge,at); I=np.zeros((len(p),4),int); w=np.zeros((len(p),4)); w[:,0]=1
        if name in('warm','claw'):
            f3=lambda s,mm:[('chest',(.2,3.8,.8),(.4,3.9,.78),.3),('Wa'+s,WNG['a'],WNG['b'],.2),('Wb'+s,WNG['b'],WNG['c'],.15)]+[(f'W{i}{s}',WNG['c'],TIP[i],.08) for i in range(3)]
            if name=='warm': I,w=W(p,f3('l',1),.35)
            else: I[:,0]=nm.index('Wbl')
            Ir=I.copy(); L={nm.index(x):nm.index(x[:-1]+'r') for x in nm if x[0]=='W' and x[-1]=='l'}
            for a,b in L.items(): Ir[I==a]=b
            push(p,n,c,m,I,w,f); fl=[-1,1,1]; push(p*fl,n*fl,c,m,Ir,w,f[:,::-1]); tot+=2*len(f); print(name,len(f)); continue
        if name=='trunk': I,w=W(p,seg)
        elif name=='leg': I,w=sideseg(p,legseg)
        elif name in('skull','eyes'): I[:,0]=nm.index('head'); 
        elif name in('jaw','tongue'): I[:,0]=nm.index('jaw')
        elif name=='horn':
            lowt=(p[:,2]>h[2]+.25)&(p[:,1]<h[1]-.0)&(np.abs(p[:,0])<.3); ishead=(p[:,2]>h[2]-1.6)&(p[:,1]>h[1]-.45)&((np.abs(p[:,0])>.17)|(p[:,2]>h[2]+.2)|((np.abs(p[:,0])>.05)&(p[:,1]>h[1]+.3)&(p[:,2]>h[2]-.95)))&~((p[:,1]<5.56)&(p[:,2]<3.08)); f=f[ishead[f].all(1)|~ishead[f].any(1)]; foot=p[:,1]<.62; foot&=np.abs(p[:,0])>.5
            I,w=W(p*[0,1,1]-[0,0,0],seg,.12); 
            k=ishead; I[k]=0; w[k]=[1,0,0,0]; I[k,0]=nm.index('head'); jw=lowt&(p[:,1]<h[1]-.1)
            # răng dưới mọc lên từ hàm, nằm sát trong hơn răng trên
            q=ab(p); U=np.min([cap(q,o(.215-.012*i,-.10,.28+i*.19),o(.21-.012*i,-.26-.05*(i==4),.29+i*.19),.034,.004) for i in range(6)],0); D=np.min([cap(q,o(.17-.012*i,-.2,.34+i*.18),o(.175-.012*i,-.08,.34+i*.18),.028,.004) for i in range(5)],0)
            jw=ishead&(D<U)&(D<.03); I[jw,0]=nm.index('jaw'); f=f[jw[f].all(1)|~jw[f].any(1)]
            for s,mm in(('l',1),('r',-1)):
                for kk in 'FH': k=foot&(p[:,0]*mm>0)&((p[:,2]>.2)==(kk=='F')); I[k]=0; w[k]=[1,0,0,0]; I[k,0]=nm.index(kk+'c'+s)
        if name=='skull': k=np.clip((h[2]-.05-p[:,2])/.4,0,1); I[:,1]=nm.index('neck3'); w[:,0]=1-k; w[:,1]=k
        push(p,n,c,m,I,w,f); tot+=len(f); print(name,len(f))
    solid=sum(len(x) for x in A['f'])
    # màng cánh: lưới tham số giữa các xương ngón, mép cong lõm
    a,b,c=[np.array(WNG[k]) for k in 'abc']; tp=[np.array(t) for t in TIP]
    for s,mm in(('l',1),('r',-1)):
        ix=lambda n:nm.index(n+s)
        for i in range(3):
            nu,nv=40,56; u,v=np.meshgrid(np.linspace(0,1,nu),np.linspace(0,1,nv),indexing='ij'); u=u.ravel();v=v.ravel(); U=u[:,None];V=v[:,None]; I=np.zeros((len(u),4),int); w=np.zeros((len(u),4))
            if i<2:
                bow=lambda t:np.array([0,.16,0])*(1-np.abs(2*u[:,None]-1)); p=c+U*(1-.2*np.sin(np.pi*V)-U**4*(.05*np.abs(np.sin(np.pi*V*4))+.03*np.abs(np.sin(np.pi*V*9))))*((tp[i]-c)*(1-V)+(tp[i+1]-c)*V)+bow(0)+[0,-.35,0]*np.sin(np.pi*V)*U; I[:,0]=ix(f'W{i}'); I[:,1]=ix(f'W{i+1}'); w[:,0]=1-v; w[:,1]=v
            else:
                arm=np.where(V<.5,c+(b-c)*V*2,b+(a-b)*(V*2-1)); tr=tp[2]+(np.array(BODY)-tp[2])*V; tr=tr+(arm-tr)*.26*np.sin(np.pi*V); p=arm+(tr-arm)*U+[0,-.4,0]*np.sin(np.pi*V)*np.sin(np.pi*np.clip(U,0,1)*.8); 
                I[:]=[ix('W2'),ix('Wb'),ix('Wa'),nm.index('spine')]; w=np.stack([np.clip(1-v*1.9,0,1)*(.25+.75*np.clip(u*3,0,1)),np.clip(1-np.abs(v-.3)*2.6,0,1)*(1-.55*u),np.clip(1-np.abs(v-.75)*2.6,0,1)*(1-.65*u),v**2*(.15+u)],-1)+1e-6; w/=w.sum(1,keepdims=True)
            G=p.reshape(nu,nv,3); n=np.cross(np.gradient(G,axis=0),np.gradient(G,axis=1)).reshape(-1,3); n/=ln(n,axis=-1,keepdims=True)+1e-9
            if n[:,1].mean()<0: n=-n
            q=np.arange(nu*nv).reshape(nu,nv); f=np.concatenate([np.stack([q[:-1,:-1],q[1:,:-1],q[1:,1:]],-1).reshape(-1,3),np.stack([q[:-1,:-1],q[1:,1:],q[:-1,1:]],-1).reshape(-1,3)])
            N1=fbm(p,1.5); vein=np.exp(-(np.abs(((v*5+.25*np.sin(u*9+v*5))%1)-.5)/.07)**2)*u; col=mix(hexc('5e1c12'),hexc('c0522a'),.45+.3*N1+.25*u); col=mix(col,hexc('2c0d0c'),.6*vein+.6*np.clip(1-u*3,0,1)); fl=np.array([mm,1,1])
            push(p*fl,n*fl,np.concatenate([col**2.2,.62+0*u[:,None]],1),0*u,I,w,f if mm>0 else f[:,::-1])
    A={k:np.concatenate(v) for k,v in A.items()}; bin=b''; info={}
    for k,x in zip('pncmiwf',[A['p'].astype('<f4'),np.round(A['n']*127).astype('i1'),np.round(np.sqrt(np.clip(A['c'],0,1))*255).astype('u1'),np.round(np.clip(A['m'],0,1)*255).astype('u1'),A['i'].astype('u1'),np.round(A['w']*255).astype('u1'),A['f'].astype('<u4')]): bin+=b'\0'*(-len(bin)%4); info[k]=[len(bin),int(x.size)]; bin+=x.tobytes()
    open('web/rong.bin','wb').write(bin); json.dump(dict(info=info,solid=solid*3,bones=[dict(name=n,parent=nm.index(B[n][0]) if B[n][0] else -1,p=B[n][1].tolist()) for n in nm],leg=LEG,tip=TIP,wing=WNG),open('web/rong.json','w')); print('tam giác',tot,len(bin)//1024,'KB')
main()
