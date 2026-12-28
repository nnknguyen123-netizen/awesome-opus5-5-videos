# python xuong2.py <tên>: gắn xương KayKit, trọng số, nắm tay, áo choàng, vũ khí → t/<tên>/<tên>.{json,bin}
import os,sys,json,re; os.chdir('/tmp/claude-0/s/382149440108/scratchpad/hy'); sys.path[:0]=['chay','../tuong']
import numpy as np,cv2; from pose import load,pose; from ve import KIEU
from scipy import ndimage as nd; from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import dijkstra; from scipy.spatial import cKDTree
A=lambda *a:np.array(a,float); L=lambda x:np.linalg.norm(x,axis=-1,keepdims=True); ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def rot(ax,t): ax=ax/np.linalg.norm(ax); K=np.array([[0,-ax[2],ax[1]],[ax[2],0,-ax[0]],[-ax[1],ax[0],0]]); return np.eye(3)+np.sin(t)*K+(1-np.cos(t))*K@K
def fromto(a,b): a=a/np.linalg.norm(a); b=b/np.linalg.norm(b); c=np.cross(a,b); s=np.linalg.norm(c); return np.eye(3) if s<1e-9 else rot(c,np.arctan2(s,a@b))
def m2q(m):
    t=np.trace(m)
    if t>0: s=2*np.sqrt(1+t); q=[(m[2,1]-m[1,2])/s,(m[0,2]-m[2,0])/s,(m[1,0]-m[0,1])/s,s/4]
    else:
        i=int(np.argmax(np.diag(m))); a,b=(i+1)%3,(i+2)%3; s=2*np.sqrt(max(1+m[i,i]-m[a,a]-m[b,b],1e-12)); q=[0]*4; q[i]=s/4; q[a]=(m[a,i]+m[i,a])/s; q[b]=(m[b,i]+m[i,b])/s; q[3]=(m[b,a]-m[a,b])/s
    q=np.array(q); return (q/np.linalg.norm(q)).round(6).tolist()
def segd(p,a,b): t=np.clip(((p-a)@(b-a))/((b-a)@(b-a)),0,1); return np.linalg.norm(p-a-t[:,None]*(b-a),axis=1),t
RIG=re.search(r"RIG='(.*?)'",open('../tuong/khuon.py').read())[1]
def main(ten):
    kc=KIEU[ten]; Z=np.load(f't/{ten}/uv.npz'); v,n,F,uv,g=(Z[k] for k in('v','n','f','uv','g')); v=v.astype(float); n=n.astype(float); yn=float(Z['yn']); KP=json.load(open(f't/{ten}/khop.json')); FI=json.load(open(f't/{ten}/sua.json')) if os.path.exists(f't/{ten}/sua.json') else {}; KP.update(FI)
    pt=lambda a:A((KP[a][0]-1152)/1400,(2840-KP[a][1])/1400); av=lambda a:(pt(a+'l')*[1,1]+pt(a+'r')*[-1,1])/2; J={k+'.l':np.r_[av(a),0.] for k,a in(('upperarm','sh'),('lowerarm','el'),('wrist','wr'),('upperleg','hi'),('lowerleg','kn'),('foot','an'))}
    if J['upperarm.l'][0]<0: J={k:x*[-1,1,1] for k,x in J.items()}
    J['upperleg.l'][0]=max(J['upperleg.l'][0],.085); sh,hp=J['upperarm.l'][1],J['upperleg.l'][1]; E_=(pt('earl')[1]+pt('earr')[1])/2; al=np.linalg.norm(J['wrist.l']-J['lowerarm.l']); BW=J['upperarm.l'][0]/.21
    zmid=lambda p,r=.05:(lambda q:(np.percentile(q[:,2],8)+np.percentile(q[:,2],92))/2)(v[(np.abs(v[:,1]-p[1])<.025)&(np.abs(v[:,0]-p[0])<r)])
    if ten[-1]=='5':   # máy đo khớp hay đặt gối ở mép trên giáp gối: hạ về giữa để đùi và cẳng cân nhau
        H_,K_,A_=J['upperleg.l'],J['lowerleg.l'],J['foot.l']; ky=min(K_[1],A_[1]+(H_[1]-A_[1])/2.15); K_[0]+=(A_[0]-K_[0])*(K_[1]-ky)/max(K_[1]-A_[1],.1); K_[1]=ky
    for k in J: J[k][2]=zmid(J[k])
    if ten[-1]=='5': zt_=(J['upperleg.l'][2]+J['foot.l'][2])/2; J['lowerleg.l'][2]=np.clip(J['lowerleg.l'][2],zt_-.01,zt_+.035)
    ar=J['wrist.l']-J['lowerarm.l']; ar/=np.linalg.norm(ar); J['hand.l']=J['wrist.l']+ar*.075; J['toes.l']=J['foot.l']*[1,0,1]+A(0,.04,.12); m=lambda y,r:A(0,y,zmid(A(0,y),r)); cy=hp+.57*(sh-hp); zt=m(cy,.1)[2]
    C={'hips':A(0,hp+.03,zt),'spine':A(0,hp+.22*(sh-hp),zt),'chest':A(0,cy,zt),'head':A(0,max(sh+.09,E_-.115),zmid(A(0,yn+.05),.06)-.02)}; print(ten,'khớp',{k:x.round(2).tolist() for k,x in {**J,**C}.items()})
    for k in list(J): J[k[:-1]+'r']=J[k]*[-1,1,1]
    J.update(C); J['root']=A(0,0,0); j,bb=load('../tuong/'+RIG); N=j['nodes'][:23]; nm=[x['name'] for x in N]; par={c:i for i,x in enumerate(N) for c in x.get('children',[]) if i<23}; W0=pose(j,bb,None,0)
    nxt={'upperarm':'lowerarm','lowerarm':'wrist','wrist':'hand','upperleg':'lowerleg','lowerleg':'foot'}; R={}
    for a in sorted(nm,key=lambda a:a[:4]=='hand'):
        b=a[:-2]; r0=W0[a][:3,:3]; r0=r0/np.linalg.norm(r0,axis=0)
        if b in nxt: R[a]=fromto(r0[:,1],J[nxt[b]+a[-2:]]-J[a])@r0
        elif b=='hand': R[a]=R['wrist'+a[-2:]]@(W0['wrist'+a[-2:]][:3,:3].T@W0[a][:3,:3])
        else: R[a]=r0
    for q in 'lr': d=W0['hand.'+q][:3,:3].T@W0['handslot.'+q][:3,:3]; R['handslot.'+q]=R['hand.'+q]@d; J['handslot.'+q]=J['hand.'+q]+R['hand.'+q]@A(0,.055,-.052)
    ck=kc.get('choang'); ln=ck[3] if ck else 1; y0=sh+.045; cap=[('cape1','chest',A(0,y0,zt-.17)),('cape2','cape1',A(0,y0-.55*ln,zt-.24)),('cape3','cape2',A(0,y0-.98*ln,zt-.30))]
    bones=[]; names=nm+[c[0] for c in cap]; ix=names.index
    for i,a in enumerate(nm):
        if i in par: p=nm[par[i]]; bones.append(dict(name=a.replace('.',''),parent=par[i],t=(R[p].T@(J[a]-J[p])).round(5).tolist(),r=m2q(R[p].T@R[a])))
        else: bones.append(dict(name=a,parent=-1,t=J[a].tolist(),r=m2q(R[a])))
    for a,p,x in cap: J[a]=x; R[a]=np.eye(3); bones.append(dict(name=a,parent=ix(p),t=(R[p].T@(x-J[p])).round(5).tolist(),r=m2q(R[p].T)))
    # ---------- trọng số theo đường đi trong khối ----------
    def weights():
        h=.011; lo=v.min(0)-3*h; sz=np.ceil((v.max(0)-lo)/h).astype(int)+4; T=v[F]; P=[]
        for a in np.linspace(0,1,6):
            for b in np.linspace(0,1-a,max(1,int(6*(1-a)))): P.append(T[:,0]*(1-a-b)+T[:,1]*a+T[:,2]*b)
        S=np.zeros(sz,bool); S[tuple(((np.concatenate(P)-lo)/h).astype(int).T)]=1; S=nd.binary_fill_holes(S)
        for k in range(sz[1]): S[:,k]=nd.binary_fill_holes(S[:,k])
        # tách hai đùi dưới háng để hai chân không kéo nhau
        I=np.argwhere(S); id_=-np.ones(sz,int); id_[S]=np.arange(len(I)); r=[];c=[];d=[]
        for o in [(1,0,0),(0,1,0),(0,0,1),(1,1,0),(1,-1,0),(1,0,1),(1,0,-1),(0,1,1),(0,1,-1)]: B=I+o; ok=((B>=0)&(B<sz)).all(1); t=np.where(ok,id_[tuple(np.where(ok[:,None],B,0).T)],-1); k=t>=0; r.append(np.where(k)[0]);c.append(t[k]);d.append(np.full(k.sum(),h*np.linalg.norm(o)))
        G=coo_matrix((np.concatenate(d),(np.concatenate(r),np.concatenate(c))),(len(I),)*2).tocsr(); X=lo+(I+.5)*h; tr=cKDTree(X); w_=BW
        sg=[('hips',[(J['hips']+[x*w_,0,0],J['spine']+[x*1.2*w_,0,0]) for x in(-.09,0,.09)]),('spine',[(J['spine']+[x*w_,.02,0],J['chest']+[x*w_,0,0]) for x in(-.08,0,.08)]),('chest',[(J['chest']+[x*w_,.03,0],A(x*1.1*w_,sh+.045,J['chest'][2])) for x in(-.11,0,.11)]),('head',[(J['head']+[0,.02,0],J['head']+[0,.2,0])])]
        for q in 'lr': sg+=[(a+'.'+q,[(J[a+'.'+q]+(J[b+'.'+q]-J[a+'.'+q])*.12,J[b+'.'+q]-(J[b+'.'+q]-J[a+'.'+q])*.1)]) for a,b in(('upperarm','lowerarm'),('lowerarm','wrist'),('upperleg','lowerleg'),('lowerleg','foot'))]; sg+=[('hand.'+q,[(J['wrist.'+q]+(J['hand.'+q]-J['wrist.'+q])*.3,J['hand.'+q])]),('foot.'+q,[(J['foot.'+q],J['toes.'+q]+[0,0,-.03])]),('toes.'+q,[(J['toes.'+q]+[0,0,.03],J['toes.'+q]+[0,0,.07])])]
        D=np.zeros((len(v),len(sg))); vi=tr.query(v)[1]
        for k,(a,s) in enumerate(sg): p=np.concatenate([x+(y-x)*np.linspace(0,1,14)[:,None] for x,y in s]); D[:,k]=np.minimum(dijkstra(G,directed=False,indices=np.unique(tr.query(p)[1]),min_only=True)[vi],9)
        m=D.min(1,keepdims=True); w=((m+.02)/(D+.02))**6; w[w<.02]=0; print('không tới',int((m>5).sum())); M=np.zeros((len(v),len(names)))
        for k,(a,_) in enumerate(sg): M[:,ix(a)]=w[:,k]
        return M/M.sum(1,keepdims=True)
    def smooth(M,it):
        u,inv=np.unique((v*4000).round().astype(int),axis=0,return_inverse=True); inv=inv.ravel(); k=len(u); f=inv[F]; e=np.concatenate([f[:,[0,1]],f[:,[1,2]],f[:,[2,0]]]); e=np.concatenate([e,e[:,::-1]]); H=coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),(k,k)).tocsr(); H.data[:]=1; dg=np.maximum(np.asarray(H.sum(1)).ravel(),1); Q=np.zeros((k,M.shape[1])); np.add.at(Q,inv,M); Q/=np.bincount(inv)[:,None]
        for _ in range(it): Q=.5*Q+.5*(H@Q)/dg[:,None]
        return Q[inv]
    M=weights(); E=lambda a:np.eye(len(names))[ix(a)]; x,y=v[:,0],v[:,1]; mix=lambda M,o,Q:M*(1-o[:,None])+Q*o[:,None]
    # đầu cứng, tóc dài sau lưng theo đầu một phần
    hd=g==2; M[hd]=E('head'); M=mix(M,ss(yn+.075,yn+.01,y)*hd,E('chest'))
    for q,s in(('l',1),('r',-1)):
        S=J['upperarm.'+q]; d,_=segd(v,S,J['lowerarm.'+q]); o=(g==0)*np.maximum(ss(sh-.05,sh+.01,y)*ss(.10*BW,.15*BW,x*s)*ss(.42*BW,.36*BW,x*s),ss(.085,.105,d)*ss(sh-.15,sh-.10,y)*ss(.16*BW,.2*BW,x*s)); M=mix(M,o,.5*E('upperarm.'+q)+.5*E('chest'))
        d,_=segd(v,J['lowerarm.'+q],J['wrist.'+q]); o=(g==0)*(x*s>.3*BW)*ss(.05,.075,d)*ss(J['lowerarm.'+q][1]+.10,J['lowerarm.'+q][1]+.05,y)*ss(J['wrist.'+q][1]-.02,J['wrist.'+q][1]+.02,y); M=mix(M,o,E('lowerarm.'+q))
    kn=J['lowerleg.l'][1]; yk=(hp+.07-y)/max(hp-kn,.2)*1.25; out=np.minimum(*[segd(v,J['upperleg.'+q],J['lowerleg.'+q])[0] for q in 'lr']); wx=J['wrist.l'][0]-.10; sk=(np.abs(x)<max(.30,J['upperleg.l'][0]+.17))*ss(hp+.09,hp+.05,y)*ss(kn+.05,kn+.12,y)*(M[:,[ix(a+'.'+q) for a in('hand','lowerarm','wrist') for q in 'lr']].sum(1)<.3); o=sk*ss(.085,.108,out); t=np.clip(yk,0,1.1); sd=ss(-.09,.09,x); mid=ss(.15,.1,np.abs(x)); lk=t*(.66-.24*mid)*(1-(.6 if ck else .3)*ss(.02,-.08,v[:,2]-zt)); Q=np.zeros_like(M); Q[:,ix('hips')]=1-lk; Q[:,ix('upperleg.l')]=lk*sd; Q[:,ix('upperleg.r')]=lk*(1-sd); M=mix(M,o,Q); M=smooth(M,5); k=hd&(y>yn+.09); M[k]=E('head')
    # mép nối đầu với thân: hai bên mép cùng trọng số để quay đầu không hở. Mảng giáp vai nằm trong khối đầu đi theo vai
    B_=np.where((g!=2)&(np.abs(y-yn)<.03))[0]
    if len(B_) and hd.any():
        d_,j_=cKDTree(v[B_]).query(v[hd],k=6); q_=1/(d_+.004)**2; q_/=q_.sum(1,keepdims=True); T_=(M[B_][j_]*q_[...,None]).sum(1); vai=ss(.13*max(BW,1),.17*max(BW,1),np.abs(x[hd]))*ss(E_+.01,E_-.03,y[hd]); o=np.maximum(ss(yn+.07,yn+.008,y[hd]),vai); M[hd]=M[hd]*(1-o[:,None])+T_*o[:,None]
    # ---------- bàn tay nắm quanh cán ----------
    v2,n2=v.copy(),n.copy(); nam=kc.get('nam',{'l':1,'r':1})
    for q,sg in(('l',1),('r',-1)):
        if not nam.get(q): continue
        w=J['wrist.'+q]; a=J['hand.'+q]-w; a/=np.linalg.norm(a); t=(v2-w)@a; r=v2-w-t[:,None]*a; near=(v2[:,0]*sg>w[0]*sg-.10)&(np.linalg.norm(r,axis=1)<.16)&(v2[:,1]<w[1]+.06); kv=(np.linalg.norm(r,axis=1)<.36)&(t>-.02)&(v2[:,1]<w[1]+.06)&(M[:,[ix('hand.'+q),ix('wrist.'+q)]].sum(1)>.02); near|=kv&(M[:,[ix('hand.'+q),ix('wrist.'+q)]].sum(1)>.5)   # ngón cái to vượt bán kính vẫn phải xoay cùng bàn tay
        for _ in range(8): e_=near[F].any(1); near[np.unique(F[e_])]|=kv[np.unique(F[e_])]
        tm=t[near].max(); th=ss(0,.05,t)*near*np.pi/2*sg; c,s=np.cos(th)[:,None],np.sin(th)[:,None]; f=lambda x:x*c+np.cross(a,x)*s+a*((x@a)[:,None])*(1-c); v2=w+t[:,None]*a+f(r); n2=f(n2)
        pn=R['hand.'+q]@A(0,0,-1); ax=np.cross(a,pn); k=.085; t=(v2-w)@a; mm=near&(t>k); d=t-k; ang=np.clip(d/max(tm-k,.05)*2.7,0,2.75); rc=.034; o=w+a*k; h=(v2-o)@pn; z=(v2-o)@ax; rad=np.maximum(rc-h,.012); co,si=np.cos(ang),np.sin(ang); nv=o+pn*rc+z[:,None]*ax+rad[:,None]*(-co[:,None]*pn+si[:,None]*a); nx,ny,nz=n2@pn,n2@a,n2@ax; nn=(ny*co-nx*si)[:,None]*a+(ny*si+nx*co)[:,None]*pn+nz[:,None]*ax; cai=ss(.012,.045,h)*ss(.10,.05,d); cai=smooth(cai[:,None],3)[:,0][:,None]; nv=nv*(1-cai)+(v2+pn*.004)*cai; nn=nn*(1-cai)+n2*cai; nn/=np.maximum(np.linalg.norm(nn,axis=1,keepdims=True),1e-6); v2[mm]=nv[mm]; n2[mm]=nn[mm]
    out=[b'']; info=[]
    def part(name,v,n,f,M,**x):
        o=np.argsort(-M,1)[:,:4]; w=np.take_along_axis(M,o,1); w=w/w.sum(1,keepdims=True); b=np.floor(w*255).astype(int); b[:,0]+=255-b.sum(1); d={'ten':name}; arr=dict(p=v.astype('<f4'),n=(np.c_[n/np.maximum(L(n),1e-6),np.zeros(len(n))]*127).round().astype('i1'),i=o.astype('u1'),w=b.astype('u1'),f=f.astype('<u4').ravel(),**x)
        for k,a in arr.items(): out[0]+=b'\0'*(-len(out[0])%4); r=a.tobytes(); d[k]=[len(out[0]),a.size]; out[0]+=r
        info.append(d)
    q16=lambda u:(u*65535).round().clip(0,65535).astype('<u2'); part('than',v2,n2,F,M,u=q16(uv))
    if ck:
        nu,nv=80,90; U,Vv=np.meshgrid(np.linspace(-1,1,nu),np.linspace(0,1,nv)); rng=np.random.default_rng(4); G=rng.random((64,64))
        def noi(x,y,s): X=(x*s)%63; Y=(y*s)%63; i=X.astype(int);j=Y.astype(int); a=X-i;b=Y-j; a=a*a*(3-2*a);b=b*b*(3-2*b); return (G[j,i]*(1-a)+G[j,i+1]*a)*(1-b)+(G[j+1,i]*(1-a)+G[j+1,i+1]*a)*b
        wd=BW*(.235+.25*Vv**.8); fold=(np.sin(U*13+1.2*np.sin(Vv*3)+.8*np.sin(U*5))+.5*np.sin(U*24+Vv*4))*(.010+.030*Vv); y=y0+.05*np.abs(U)**1.6*(1-Vv)**3-(y0-.24)*ln*Vv-.03*(1-np.abs(U))*(1-Vv); z=zt-.165-.135*Vv**.75+.09*np.abs(U)**2.2*(1-.75*Vv)+fold
        B=v[(g!=1)&(np.abs(v[:,0])<.2*BW)&(v[:,2]<zt)]; yb=np.linspace(hp-.1,y0+.05,28); zb=np.array([(lambda q:q.min() if len(q) else zt-.12)(B[np.abs(B[:,1]-q)<.035][:,2]) for q in yb]); zb=nd.gaussian_filter1d(nd.minimum_filter1d(zb,3),1.5); wall=np.interp(y,yb,zb)-.022-.05*ss(cy-.05,hp,y)+.055*np.clip(np.abs(U)-.45,0,1)**1.5*1.2*ss(cy-.2,cy,y); z=np.minimum(z,wall+fold*.6); P=np.stack([U*wd,y,z],-1); nn=np.cross(np.gradient(P,axis=1),np.gradient(P,axis=0)); nn/=L(nn); nn*=np.sign(nn[...,2:3]*-1+1e-9)
        lum=np.clip(.62+fold/(.010+.030*Vv)*.24,.12,1)[...,None]; c0,c1=A(*ck[0]),A(*ck[1]); col=(c0*(1-lum)+c1*lum)*(.9+.1*noi(U+1,Vv+1,47))[...,None]; bd=np.maximum(ss(.90,.915,np.abs(U)),ss(.955,.965,Vv)) if not ck[2] else U*0; vien=A(*(ck[4] if len(ck)>4 else (206,164,72))); col=col*(1-bd[...,None])+vien*(.45+.55*lum)*bd[...,None]
        e=noi(U+1,Vv*.2,9)*.6+noi(U+1,Vv+1,21)*.4; miss=(Vv-(1-.32*e**1.5-.04))/.02 if ck[2] else Vv*0-1; I=np.arange(nu*nv).reshape(nv,nu); f=np.concatenate([np.stack([I[:-1,:-1],I[1:,:-1],I[:-1,1:]],-1).reshape(-1,3),np.stack([I[:-1,1:],I[1:,:-1],I[1:,1:]],-1).reshape(-1,3)]); f=f[(miss.ravel()[f]<0).all(1)]; Mc=np.zeros((nu*nv,len(names))); yy=y.ravel(); ts=[np.ones(len(yy))]+[ss(a+.11,a-.11,yy) for a in(J['cape1'][1]-.02,J['cape2'][1],J['cape3'][1])]+[np.zeros(len(yy))]
        for k,b in enumerate(('chest','cape1','cape2','cape3')): Mc[:,ix(b)]=np.clip(ts[k]-ts[k+1],0,1)
        part('choang',P.reshape(-1,3),nn.reshape(-1,3),f,Mc/Mc.sum(1,keepdims=True),c=np.c_[col.reshape(-1,3).clip(0,255),np.zeros(nu*nv)].round().astype('u1'))
    for vk in [q for q in kc.get('vk',[]) if os.path.exists(f't/{q[0]}/uv.npz')]:   # vũ khí: (tệp, bàn tay, dài, gốc nắm 0..1, xoay (x,y,z) độ, dời)
        f_,q,ln_,go,xo,do=vk; W=np.load(f't/{f_}/uv.npz'); p=W['v'].astype(float)*ln_; p[:,1]-=go*ln_; r_=np.eye(3)
        for a,k in zip(xo,((1,0,0),(0,1,0),(0,0,1))): r_=rot(A(*k),np.radians(a))@r_
        Rs=R['handslot.'+q]@r_; mk=np.tile(E('handslot.'+q),(len(p),1)); part(f_,(p@r_.T+A(*do))@R['handslot.'+q].T+J['handslot.'+q],W['n']@Rs.T,W['f'],mk,u=q16(W['uv']))
    hr=float(J['hips'][1]/W0['hips'][1,3]); json.dump(dict(bytes=len(out[0]),top=float(v[:,1].max())+.03,parts=info,bones=bones,hr=hr,bw=BW,cao=float(v[:,1].max())),open(f't/{ten}/{ten}.json','w'),separators=(',',':')); open(f't/{ten}/{ten}.bin','wb').write(out[0]); print(ten,'KB',len(out[0])//1024,'hr',round(hr,3),'vai',round(BW,2))
if __name__=='__main__': [main(a) for a in sys.argv[1:]]
