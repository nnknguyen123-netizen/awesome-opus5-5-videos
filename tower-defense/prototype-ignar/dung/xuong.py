# gắn xương KayKit (tư thế chữ A làm tư thế gốc), trọng số theo đường đi trong khối, nắm tay, áo choàng, kiếm
import sys,json,re,numpy as np,cv2
sys.path.insert(0,'../tuong')
from pose import load,pose
from scipy import ndimage as nd
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import dijkstra
from scipy.spatial import cKDTree
import kiem
A=lambda *a:np.array(a,float); L=lambda x:np.linalg.norm(x,axis=-1,keepdims=True); ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def rot(ax,t): ax=ax/np.linalg.norm(ax); K=np.array([[0,-ax[2],ax[1]],[ax[2],0,-ax[0]],[-ax[1],ax[0],0]]); return np.eye(3)+np.sin(t)*K+(1-np.cos(t))*K@K
def fromto(a,b): a=a/np.linalg.norm(a); b=b/np.linalg.norm(b); c=np.cross(a,b); s=np.linalg.norm(c); return np.eye(3) if s<1e-9 else rot(c,np.arctan2(s,a@b))
Z=np.load('w/uv.npz'); v,n,F,uv,g=(Z[k] for k in('v','n','f','uv','g')); v=v.astype(float); n=n.astype(float)
px=lambda x,y,z=0.:A((x-319.75)/350,(702-y)/350,z)
J={'upperarm.l':px(394,158),'lowerarm.l':px(448,238),'wrist.l':px(489,318),'upperleg.l':px(352,352),'lowerleg.l':px(389,470),'foot.l':px(403,655)}
def zmid(p,r=.05,ax=0): q=v[(np.abs(v[:,1]-p[1])<.025)&(np.abs(v[:,0]-p[0])<r)]; return (np.percentile(q[:,2],8)+np.percentile(q[:,2],92))/2
for k in J: J[k][2]=zmid(J[k])
ar=J['wrist.l']-J['lowerarm.l']; ar/=np.linalg.norm(ar); J['hand.l']=J['wrist.l']+ar*.075; J['toes.l']=J['foot.l']*[1,0,1]+A(.0,.04,.13); zt=zmid(px(319.75,230),.1)
C={'hips':px(319.75,340,zt),'spine':px(319.75,305,zt),'chest':px(319.75,235,zt),'head':px(319.75,112,zmid(px(319.75,100),.06)-.02)}; print({k:x.round(3).tolist() for k,x in {**J,**C}.items()})
for k in list(J): J[k[:-1]+'r']=J[k]*[-1,1,1]
J.update(C); J['root']=A(0,0,0)
# ---------- xương ----------
j,bb=load('../tuong/'+re.search(r"RIG='(.*?)'",open('../tuong/khuon.py').read())[1]); N=j['nodes'][:23]; nm=[x['name'] for x in N]; par={c:i for i,x in enumerate(N) for c in x.get('children',[]) if i<23}; W0=pose(j,bb,None,0)
nxt={'upperarm':'lowerarm','lowerarm':'wrist','wrist':'hand','upperleg':'lowerleg','lowerleg':'foot'}; R={}
for a in sorted(nm,key=lambda a:a[:4]=="hand"):
    b=a[:-2]; r0=W0[a][:3,:3]; r0=r0/np.linalg.norm(r0,axis=0)
    if b in nxt: R[a]=fromto(r0[:,1],J[nxt[b]+a[-2:]]-J[a])@r0
    elif b=='hand': R[a]=R['wrist'+a[-2:]]@(W0['wrist'+a[-2:]][:3,:3].T@W0[a][:3,:3])
    elif b=='foot': R[a]=r0
    else: R[a]=r0
for q in 'lr': d=W0['hand.'+q][:3,:3].T@W0['handslot.'+q][:3,:3]; R['handslot.'+q]=R['hand.'+q]@d; sg=1 if q=='l' else -1; J['handslot.'+q]=J['hand.'+q]+R['hand.'+q]@A(0,.055,-.052)
cap=[('cape1','chest',A(0,1.60,zt-.17)),('cape2','cape1',A(0,1.05,zt-.24)),('cape3','cape2',A(0,.62,zt-.30)),('hair1','head',A(0,1.72,J['head'][2]-.1)),('hair2','hair1',A(0,1.58,J['head'][2]-.13))]
def m2q(m):
    t=np.trace(m); 
    if t>0: s=2*np.sqrt(1+t); q=[(m[2,1]-m[1,2])/s,(m[0,2]-m[2,0])/s,(m[1,0]-m[0,1])/s,s/4]
    else:
        i=int(np.argmax(np.diag(m))); a,b=(i+1)%3,(i+2)%3; s=2*np.sqrt(max(1+m[i,i]-m[a,a]-m[b,b],1e-12)); q=[0]*4; q[i]=s/4; q[a]=(m[a,i]+m[i,a])/s; q[b]=(m[b,i]+m[i,b])/s; q[3]=(m[b,a]-m[a,b])/s
    q=np.array(q); return (q/np.linalg.norm(q)).round(6).tolist()
bones=[]
for i,a in enumerate(nm):
    if i in par: p=nm[par[i]]; bones.append(dict(name=a.replace('.',''),parent=par[i],t=(R[p].T@(J[a]-J[p])).round(5).tolist(),r=m2q(R[p].T@R[a])))
    else: bones.append(dict(name=a,parent=-1,t=J[a].tolist(),r=m2q(R[a])))
names=nm+[c[0] for c in cap]
for a,p,x in cap: J[a]=x; R[a]=np.eye(3); bones.append(dict(name=a,parent=names.index(p),t=(R[p].T@(x-J[p])).round(5).tolist(),r=m2q(R[p].T)))
ix=names.index
# ---------- bàn tay: xoay lòng bàn tay vào trong rồi nắm ----------
def tay(v,n):
    v=v.copy(); n=n.copy()
    for q,sg in(('l',1),('r',-1)):
        w=J['wrist.'+q]; a=J['hand.'+q]-w; a/=np.linalg.norm(a); t=(v-w)@a; r=v-w-t[:,None]*a; near=(v[:,0]*sg>.38)&(np.linalg.norm(r,axis=1)<.16)&(v[:,1]<w[1]+.06); th=ss(-.0,.05,t)*near*np.pi/2*sg*TW
        c,s=np.cos(th)[:,None],np.sin(th)[:,None]; f=lambda x:x*c+np.cross(a,x)*s+a*((x@a)[:,None])*(1-c); v=w+t[:,None]*a+f(r); n=f(n)
        pn=R['hand.'+q]@A(0,0,-1); ax=np.cross(a,pn); k=.085; t=(v-w)@a; m=near&(t>k); d=t-k; ang=np.clip(d/.034,0,2.75); # cuộn quanh cán
        rc=.036; o=w+a*k; h=(v-o)@pn; z=(v-o)@ax; h0=rc; rad=np.maximum(h0-h,.012); nv=o+pn*h0+z[:,None]*ax+rad[:,None]*(-np.cos(ang)[:,None]*pn+np.sin(ang)[:,None]*a); co,si=np.cos(ang),np.sin(ang); nx,ny,nz=n@pn,n@a,n@ax; nn=(nx*co-ny*si)[:,None]*0; 
        # pháp tuyến quay cùng góc: a -> cos a + sin pn
        nn=(ny*co+nx*-si)[:,None]*a+(ny*si+nx*co)[:,None]*pn+nz[:,None]*ax; v[m]=nv[m]; n[m]=nn[m]
    return v,n
TW=1.
# ---------- trọng số ----------
def weights(v,F):
    h=.011; lo=v.min(0)-3*h; sz=np.ceil((v.max(0)-lo)/h).astype(int)+4; T=v[F]; P=[]; 
    for a in np.linspace(0,1,7):
        for b in np.linspace(0,1-a,max(1,int(7*(1-a)))): P.append(T[:,0]*(1-a-b)+T[:,1]*a+T[:,2]*b)
    q=((np.concatenate(P)-lo)/h).astype(int); S=np.zeros(sz,bool); S[tuple(q.T)]=1; S=nd.binary_fill_holes(S); 
    for k in range(sz[1]): S[:,k]=nd.binary_fill_holes(S[:,k])
    id_=-np.ones(sz,int); I=np.argwhere(S); id_[S]=np.arange(len(I)); r=[];c=[];d=[]
    for o in [(1,0,0),(0,1,0),(0,0,1),(1,1,0),(1,-1,0),(1,0,1),(1,0,-1),(0,1,1),(0,1,-1)]: B=I+o; ok=((B>=0)&(B<sz)).all(1); t=np.where(ok,id_[tuple(np.where(ok[:,None],B,0).T)],-1); k=t>=0; r.append(np.where(k)[0]);c.append(t[k]);d.append(np.full(k.sum(),h*np.linalg.norm(o)))
    G=coo_matrix((np.concatenate(d),(np.concatenate(r),np.concatenate(c))),(len(I),)*2).tocsr(); X=lo+(I+.5)*h; tr=cKDTree(X)
    segs=[('hips',[(J['hips']+[x,0,0],J['spine']+[x*1.2,0,0]) for x in(-.09,0,.09)]),('spine',[(J['spine']+[x,.02,0],J['chest']+[x,0,0]) for x in(-.08,0,.08)]),('chest',[(J['chest']+[x,.03,0],J['chest']*[1,0,1]+[x*1.1,1.6,0]) for x in(-.11,0,.11)]),('head',[(J['head']+[0,.02,0],J['head']+[0,.2,0])])]
    for q in 'lr':
        s=1 if q=='l' else -1; segs+=[(a+'.'+q,[(J[a+'.'+q]*(1-.0)+(J[b+'.'+q]-J[a+'.'+q])*.12,J[b+'.'+q]-(J[b+'.'+q]-J[a+'.'+q])*.1)]) for a,b in(('upperarm','lowerarm'),('lowerarm','wrist'),('upperleg','lowerleg'),('lowerleg','foot'))]; segs+=[('hand.'+q,[(J['wrist.'+q]+(J['hand.'+q]-J['wrist.'+q])*.3,J['hand.'+q])]),('foot.'+q,[(J['foot.'+q],J['toes.'+q]+[0,0,-.03])]),('toes.'+q,[(J['toes.'+q]+[0,0,.03],J['toes.'+q]+[0,0,.07])])]
    D=np.zeros((len(v),len(segs))); ds,vi=tr.query(v)
    for k,(a,sg) in enumerate(segs): p=np.concatenate([x+(y-x)*np.linspace(0,1,14)[:,None] for x,y in sg]); src=np.unique(tr.query(p)[1]); D[:,k]=np.minimum(dijkstra(G,directed=False,indices=src,min_only=True)[vi],9)
    m=D.min(1,keepdims=True); w=((m+.02)/(D+.02))**6; w[w<.02]=0; print('voxel',len(I),'không tới',(m>5).sum()); M=np.zeros((len(v),len(names)))
    for k,(a,_) in enumerate(segs): M[:,ix(a)]=w[:,k]
    return M/M.sum(1,keepdims=True)
def smooth(M,v,it=6):
    u,inv=np.unique((v*4000).round().astype(int),axis=0,return_inverse=True); inv=inv.ravel(); k=len(u); f=inv[F]; e=np.concatenate([f[:,[0,1]],f[:,[1,2]],f[:,[2,0]]]); e=np.concatenate([e,e[:,::-1]]); H=coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),(k,k)).tocsr(); H.data[:]=1; dg=np.maximum(np.asarray(H.sum(1)).ravel(),1); Q=np.zeros((k,M.shape[1])); np.add.at(Q,inv,M); Q/=np.bincount(inv)[:,None]
    for _ in range(it): Q=.5*Q+.5*(H@Q)/dg[:,None]
    return Q[inv]
def segd(p,a,b): t=np.clip(((p-a)@(b-a))/((b-a)@(b-a)),0,1); return np.linalg.norm(p-a-t[:,None]*(b-a),axis=1),t
M=weights(v,F)
E=lambda *kw:sum(np.eye(len(names))[ix(a)]*w for a,w in kw)
hd=g==2; M[hd]=E(('head',1)); k=ss(1.66,1.60,v[:,1])*hd; k=k[:,None]; M=M*(1-k)+E(('chest',1))*k
for q,sg in(('l',1),('r',-1)):
    S=J['upperarm.'+q]; d,t=segd(v,S,J['lowerarm.'+q]); x=v[:,0]*sg
    o=(g==0)*ss(.10,.13,x)*np.maximum(ss(1.50,1.56,v[:,1])*ss(.42,.36,x),ss(.085,.105,d)*ss(1.40,1.45,v[:,1])*ss(.16,.2,x)); o=o[:,None]; M=M*(1-o)+E(('upperarm.'+q,.5),('chest',.5))*o
    # cẳng tay cứng (giáp), chân giáp cứng
    d,t=segd(v,J['lowerarm.'+q],J['wrist.'+q]); o=((g==0)*(x>.3)*ss(.06,.085,d)*ss(J['lowerarm.'+q][1]+.12,J['lowerarm.'+q][1]+.08,v[:,1])*ss(J['wrist.'+q][1]-.02,J['wrist.'+q][1]+.02,v[:,1]))[:,None]; M=M*(1-o)+E(('lowerarm.'+q,1))*o
# váy giáp
yk=(1.10-v[:,1])/.32; sk=(g==0)*(np.abs(v[:,0])<.36)*ss(1.12,1.08,v[:,1]); H0=J['upperleg.l']; out=np.ones(len(v))
for q in 'lr': d,_=segd(v,J['upperleg.'+q],J['lowerleg.'+q]); out=np.minimum(out,d)
o=sk*ss(.088,.108,out); t=np.clip(yk,0,1.1); sd=ss(-.09,.09,v[:,0]); mid=ss(.15,.1,np.abs(v[:,0])); Q=np.zeros_like(M); lk=t*(.62-.24*mid)*(1-.8*ss(.02,-.08,v[:,2]-zt)); Q[:,ix('hips')]=1-lk; Q[:,ix('upperleg.l')]=lk*sd; Q[:,ix('upperleg.r')]=lk*(1-sd); o=o[:,None]; M=M*(1-o)+Q*o
M=smooth(M,v,5); M[hd]=np.where((v[hd][:,1]>1.68)[:,None],E(('head',1)),M[hd])
v2,n2=tay(v,n)
def top4(M): o=np.argsort(-M,1)[:,:4]; w=np.take_along_axis(M,o,1); w=w/w.sum(1,keepdims=True); b=np.floor(w*255).astype(int); b[:,0]+=255-b.sum(1); return o,b
# ---------- áo choàng: vải thật có nếp, mép rách cháy ----------
def cape():
    nu,nv=110,120; U,Vv=np.meshgrid(np.linspace(-1,1,nu),np.linspace(0,1,nv)); rng=np.random.default_rng(4)
    def noi(x,y,s): 
        G=rng.random((64,64)); X=(x*s)%63; Y=(y*s)%63; i=X.astype(int);j=Y.astype(int); a=X-i;b=Y-j; a=a*a*(3-2*a);b=b*b*(3-2*b); return (G[j,i]*(1-a)+G[j,i+1]*a)*(1-b)+(G[j+1,i]*(1-a)+G[j+1,i+1]*a)*b
    wd=.235+.27*Vv**.8; x=U*wd; fold=(np.sin(U*13+1.2*np.sin(Vv*3)+.8*np.sin(U*5))+.5*np.sin(U*24+Vv*4))*(.010+.030*Vv); y=1.60+.055*np.abs(U)**1.6*(1-Vv)**3-1.37*Vv-.05*np.cos(U*1.5)*0-.03*(1-np.abs(U))*(1-Vv)
    z=zt-.165-.135*Vv**.75+.09*np.abs(U)**2.2*(1-.75*Vv)+fold
    B=v[(g==0)&(np.abs(v[:,0])<.2)&(v[:,2]<zt)]; yb=np.linspace(.85,1.66,28); zb=np.array([B[np.abs(B[:,1]-q)<.035][:,2].min() for q in yb]); zb=nd.gaussian_filter1d(nd.minimum_filter1d(zb,3),1.5); wall=np.interp(y,yb,zb)-.022-.05*ss(1.25,1.0,y)+.055*np.clip(np.abs(U)-.45,0,1)**1.5*ss(1.1,1.3,y)*1.2; z=np.minimum(z,wall+fold*.6); P=np.stack([x,y,z],-1); du=np.gradient(P,axis=1); dv=np.gradient(P,axis=0); nn=np.cross(du,dv); nn/=L(nn); nn*=np.sign(nn[...,2:3]*-1+1e-9)
    e=noi(U+1,Vv*.2,9)*.6+noi(U+1,Vv+1,21)*.4; edge=1-.20*e**1.5*1.6-.05; sid=1-.11*noi(Vv+1,U*0+.5,14)*ss(.25,.6,Vv); hole=(noi(U+1,Vv+1,13)*.65+noi(U+1,Vv+2,29)*.35); miss=np.maximum.reduce([(Vv-edge)/.02,(np.abs(U)-sid)/.02,(hole-.70-.4*(1-ss(.5,.85,Vv)))/.02]); c=(hole*.3+.7)[...,None]
    lum=np.clip(.62+fold/(.010+.030*Vv)*.24,.15,1)[...,None]; wv=(.9+.1*noi(U+1,Vv+1,47))[...,None]; col=(A(66,9,9)*(1-lum)+A(188,34,26)*lum)*c*wv; burn=ss(-5,0,miss)[...,None]*ss(.3,.5,Vv)[...,None]; col=col*(1-burn)+A(22,10,8)*burn; em=np.exp(-((miss+1.4)/1.1)**2)*ss(.45,.7,Vv); col=col*(1-em[...,None]*.9)+A(255,110,26)*em[...,None]*.9
    I=np.arange(nu*nv).reshape(nv,nu); f=np.concatenate([np.stack([I[:-1,:-1],I[1:,:-1],I[:-1,1:]],-1).reshape(-1,3),np.stack([I[:-1,1:],I[1:,:-1],I[1:,1:]],-1).reshape(-1,3)]); f=f[(miss.ravel()[f]<0).all(1)]
    M=np.zeros((nu*nv,len(names))); yy=y.ravel(); ys=[J['cape1'][1]-.02,J['cape2'][1],J['cape3'][1]]; ts=[np.ones(len(yy))]+[ss(a+.11,a-.11,yy) for a in ys]+[np.zeros(len(yy))]
    for k,b in enumerate(('chest','cape1','cape2','cape3')): M[:,ix(b)]=np.clip(ts[k]-ts[k+1],0,1)
    return P.reshape(-1,3),nn.reshape(-1,3),f,col.reshape(-1,3).clip(0,255),em.ravel(),M/M.sum(1,keepdims=True)
cp=cape(); kv,ku,kf,kn_,kim=kiem.build(1.28); q='r'; kM=np.tile(E(('handslot.r',1)),(len(kv),1)); kv=(kv+[0,.265,0])@R['handslot.r'].T+J['handslot.r']; kn_=kn_@R['handslot.r'].T
# ---------- ghi ----------
out=b''; info=[]
def part(name,v,n,f,M,**x):
    global out; d={'ten':name}; o,b=top4(M); arr=dict(p=v.astype('<f4'),n=(np.c_[n/np.maximum(L(n),1e-6),np.zeros(len(n))]*127).round().astype('i1'),i=o.astype('u1'),w=b.astype('u1'),f=f.astype('<u4').ravel(),**x)
    for k,a in arr.items():
        out+=b'\0'*(-len(out)%4); r=a.tobytes(); d[k]=[len(out),a.size]; out+=r
    info.append(d)
part('than',v2,n2,F,M,u=(uv*65535).round().clip(0,65535).astype('<u2')); part('choang',cp[0],cp[1],cp[2],cp[5],c=np.c_[cp[3],cp[4]*255].round().astype('u1')); part('kiem',kv,kn_,kf,kM,u=(ku*65535).round().clip(0,65535).astype('<u2'))
SC=1.0; hr=float(J['hips'][1]/W0['hips'][1,3]); json.dump(dict(bytes=len(out),parts=info,bones=bones,hr=hr,top=2.03),open('w/ignar3d.json','w'),separators=(',',':')); open('w/ignar3d.bin','wb').write(out); print('KB',len(out)//1024,'hr',hr,len(F),len(cp[2]),len(kf))
I=kim[...,::-1]; hs=cv2.cvtColor(kim,cv2.COLOR_BGR2HSV); hot=(I[...,0]>150)&(I[...,0].astype(int)-I[...,2]>70); hot=nd.binary_closing(hot,np.ones((5,5))); hot=cv2.GaussianBlur(hot.astype(np.float32),(0,0),1.5); hot[:,1690:]=0; from PIL import Image
Image.fromarray(I).save('w/kiem.jpg',quality=90); Image.fromarray((I*hot[...,None]).astype(np.uint8)).save('w/kiemlua.jpg',quality=88)
