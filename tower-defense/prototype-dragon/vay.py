"""Lớp da mới cho rồng: rút gọn lưới, trải UV, phủ vảy xếp lớp theo hướng thân, màng cánh có gân, nướng bóng khe bằng Blender.
python vay.py luoi <web gốc> <ra> <số tam giác>   (numpy, xatlas, fast_simplification)
python vay.py khe <ra>                            (bpy)
python vay.py to <ra>                             (numpy, opencv)"""
import sys,os,json,numpy as np
sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'../prototype-heroes/blender'))
L=lambda x:np.maximum(np.linalg.norm(x,axis=-1,keepdims=True),1e-9); ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1)); S=2048
def doc(d,ten='rong'):
    m=json.load(open(f'{d}/{ten}.json')); b=open(f'{d}/{ten}.bin','rb').read(); T=dict(p=('<f4',3),n=('i1',3),c=('u1',4),m=('u1',1),i=('u1',4),w=('u1',4),f=('<u4',3),u=('<u2',2)); return m,{k:np.frombuffer(b,T[k][0],m['info'][k][1],m['info'][k][0]).reshape(-1,T[k][1]).copy() for k in m['info']}
def ghi(d,m,A,solid,ten='rong'):
    o=b''; I={}
    for k,x in A.items(): o+=b'\0'*(-len(o)%4); I[k]=[len(o),int(x.size)]; o+=x.tobytes()
    m=dict(m,info=I,solid=solid); open(f'{d}/{ten}.bin','wb').write(o); json.dump(m,open(f'{d}/{ten}.json','w'),separators=(',',':')); print('tam giác',len(A['f']),len(o)//1024,'KB')
def luoi(src,ra,dich):
    import xatlas,fast_simplification as fs; from scipy.spatial import cKDTree
    m,A=doc(src); f=A['f']; ns=m['solid']//3; ff=f[:ns]; u,v=np.unique(ff,return_inverse=True); v=v.reshape(-1,3); q=A['p'][u]; uq,inv=np.unique(np.round(q,4),axis=0,return_inverse=True); g=inv.ravel()[v]; g=g[(g[:,0]!=g[:,1])&(g[:,1]!=g[:,2])&(g[:,0]!=g[:,2])]
    # đầu giữ nhiều chi tiết hơn: phóng vùng đầu khi rút gọn
    P,F=fs.simplify(uq.astype('f4'),g.astype('i4'),target_count=dich,agg=4); N=np.zeros_like(P); c=np.cross(P[F[:,1]]-P[F[:,0]],P[F[:,2]]-P[F[:,0]]); [np.add.at(N,F[:,k],c) for k in range(3)]; N/=L(N)
    d,j=cKDTree(q).query(P,k=8); dot=np.einsum('ijk,ik->ij',A['n'][u][j]/127.,N); s=u[j[np.arange(len(P)),np.argmin(d+.02*(1-dot),1)]]
    k=(1+.9*ss(2.8,3.4,P[:,2])*ss(4.6,5.0,P[:,1]))*(1-.35*ss(-4,-9,P[:,2])); X=P-[0,5.6,3.6]; at=xatlas.Atlas(); at.add_mesh((X*k[:,None]).astype('f4'),F.astype('u4'),N.astype('f4')); co=xatlas.ChartOptions(); co.max_iterations=2; po=xatlas.PackOptions(); po.resolution=S; po.padding=4; at.generate(co,po); r,F2,uv=at[0]; print('uv',len(r),round(at.utilization,3)); s=s[r]; Q=dict(p=P[r],n=A['n'][s],c=A['c'][s],m=A['m'][s],i=A['i'][s],w=A['w'][s],u=(uv*65535).round().clip(0,65535).astype('u2')); F2=F2.astype(int); base=len(r); fm=[]
    nu,nv=40,56; o0=f[ns:].min(); iu=np.linspace(0,nu-1,18).round().astype(int); iv=np.linspace(0,nv-1,25).round().astype(int)   # màng: 6 mảnh lưới đều (u từ khớp ra mép, v giữa hai ngón)
    M=dict(p=[],n=[],c=[],m=[],i=[],w=[],u=[])
    for t in range(6):
        id_=o0+t*nu*nv+(iu[:,None]*nv+iv[None]).ravel()
        for k_ in 'pncmiw': M[k_].append(A[k_][id_])
        U,V=np.meshgrid(iu/(nu-1),iv/(nv-1),indexing='ij'); M['u'].append((np.stack([((t%3)+.01+.98*V.ravel())/3,.006+.988*U.ravel()],1)*65535).round().astype('u2')); I=base+t*len(id_)+np.arange(len(id_)).reshape(len(iu),len(iv)); x=np.concatenate([np.stack([I[:-1,:-1],I[1:,:-1],I[1:,1:]],-1).reshape(-1,3),np.stack([I[:-1,:-1],I[1:,1:],I[:-1,1:]],-1).reshape(-1,3)]); fm.append(x if t<3 else x[:,::-1])
    B={k_:np.concatenate([Q[k_]]+M[k_]) for k_ in Q}; T=dict(p='<f4',n='i1',c='u1',m='u1',i='u1',w='u1',u='<u2'); B={k_:x.astype(T[k_]) for k_,x in B.items()}; B['f']=np.concatenate([F2]+fm).astype('<u4'); ghi(ra,m,B,len(F2)*3)
def khe(ra):
    from chung import ao
    m,A=doc(ra); f=A['f'][:m['solid']//3]; n=f.max()+1; d=dict(p=A['p'][:n]/3.,n=A['n'][:n],f=f,u=A['u'][:n].astype(float)); a=ao(d,[],1024,40,.28); np.save(f'{ra}/khe.npy',(a*255).clip(0,255).astype('u1')); print('khe',a.mean())
def to(ra):
    import cv2; from scipy.spatial import cKDTree; from scipy import ndimage as nd
    m,A=doc(ra); B=m['bones']; bp=np.array([b['p'] for b in B]); nm=[b['name'] for b in B]; ix=nm.index; ns=m['solid']//3; F=A['f'][:ns].astype(int); nn=F.max()+1; p,n=A['p'][:nn].astype('f4'),A['n'][:nn]/127.
    # hướng vảy mọc: về phía đuôi, ra đầu chi, ra đầu cánh
    D=np.zeros((len(nm),3)); go=lambda a,b:(np.array(b)-np.array(a))
    for a,b in(('chest','spine'),('spine','hips'),('hips','tail1'),('neck1','chest'),('neck2','neck1'),('neck3','neck2')): D[ix(a)]=go(bp[ix(a)],bp[ix(b)])
    for i in range(1,6): D[ix(f'tail{i}')]=go(bp[ix(f'tail{i}')],bp[ix(f'tail{i+1}')])
    D[ix('tail6')]=D[ix('tail5')]; D[ix('head')]=(0,.35,-1); D[ix('jaw')]=(0,-.1,-1)
    for s in 'lr':
        for k in 'FH': D[ix(k+'a'+s)]=go(bp[ix(k+'a'+s)],bp[ix(k+'b'+s)]); D[ix(k+'b'+s)]=go(bp[ix(k+'b'+s)],bp[ix(k+'c'+s)]); D[ix(k+'c'+s)]=(0,-.2,1)
        D[ix('Wa'+s)]=go(bp[ix('Wa'+s)],bp[ix('Wb'+s)]); D[ix('Wb'+s)]=go(bp[ix('Wb'+s)],bp[ix('W0'+s)]); 
        for i in range(3): D[ix(f'W{i}{s}')]=np.array(m['tip'][i])*[1 if s=='l' else -1,1,1]-bp[ix(f'W{i}{s}')]
    D/=L(D); w=A['w'][:nn]/255.; dv=(D[A['i'][:nn]]*w[...,None]).sum(1); hw=(w*np.isin(A['i'][:nn],[ix('head'),ix('jaw')])).sum(1); lw=(w*np.isin(A['i'][:nn],[i for i,q in enumerate(nm) if q[0] in 'FH' and q[1] in 'bc'])).sum(1); ww=(w*np.isin(A['i'][:nn],[i for i,q in enumerate(nm) if q[0]=='W'])).sum(1)
    from ras import ras; uv=A['u'][:nn]/65535.; c=(A['c'][:nn]/255.).astype('f4'); at=np.concatenate([p,n,dv,c,(A['m'][:nn]/255.),hw[:,None],lw[:,None],ww[:,None]],1).astype('f4'); q,zb=ras(uv*S,F,S,S,at); M=zb>-1e8; q=q[M]; X=q[:,:3]; N=q[:,3:6]; N/=L(N); T=q[:,6:9]; T-=(T*N).sum(1,keepdims=True)*N; T/=L(T); col=q[:,9:12]**2; ro=q[:,12]; mk=q[:,13]; hd,lg,wg=q[:,14],q[:,15],q[:,16]; print('điểm ảnh',len(X))
    sz=.215-.02*ss(1.4,3,X[:,2])-.13*ss(-2,-9,X[:,2]); sz=sz*(1-hd)+.095*hd; sz=sz*(1-lg)+.105*lg; sz=sz*(1-wg)+.12*wg
    rng=np.random.default_rng(5); cd=rng.choice(len(X),150000,replace=False); cd=cd[mk[cd]>.35]; tr=cKDTree(X[cd]); live=np.ones(len(cd),bool); sd=[]
    for i in range(len(cd)):
        if live[i]: sd.append(cd[i]); live[tr.query_ball_point(X[cd[i]],sz[cd[i]]*.60)]=False
    sd=np.array(sd); print('vảy',len(sd)); st=cKDTree(X[sd]); HT=np.zeros(len(X),'f4'); ED=np.zeros(len(X),'f4'); TN=np.zeros(len(X),'f4'); TIP=np.zeros(len(X),'f4'); tone=rng.random(len(sd)).astype('f4')
    for a in range(0,len(X),150000):
        x=X[a:a+150000]; _,j=st.query(x,k=12,workers=2); J=sd[j]; d=x[:,None]-X[J]; s=sz[J]; u=(d*T[J]).sum(-1)/s; b=np.cross(N[J],T[J]); v=np.abs((d*b).sum(-1))/s; h=np.abs((d*N[J]).sum(-1))/s; wd=.60*np.sqrt(np.clip(1-np.clip(u,0,1)**2.2,0,1))*np.clip(1+.5*np.clip(u,-1,0),0,1); ok=(v<wd)&(u<1)&(u>-.8)&(h<.8); pr=np.where(ok,u,-9); k=pr.argmax(1); g=np.arange(len(x)); uu,vv,wd_=u[g,k],v[g,k],wd[g,k]; o=pr[g,k]>-8; t=np.clip((uu+.8)/1.8,0,1); H=(.25+.75*t)*(1-.38*(vv/np.maximum(wd_,.05))**2)+.10*np.exp(-(vv/.07)**2)*t; rim=np.minimum((wd_-vv)/.12,(1-uu)/.22); HT[a:a+150000]=np.where(o,H*np.clip(rim*2.5+.35,0,1),.08)*s[g,k]; ED[a:a+150000]=np.where(o,np.clip(rim,0,1),0); TN[a:a+150000]=tone[j[g,k]]; TIP[a:a+150000]=np.where(o,ss(.45,.95,uu)*np.clip(1-vv/.5,0,1),0)
    G=lambda x,fill=0.:(lambda y:(y.__setitem__(M,x),y)[1])(np.full((S,S)+x.shape[1:],fill,'f4')); id_=nd.distance_transform_edt(~M,return_distances=False,return_indices=True); ex=lambda y:y[tuple(id_)]
    def ns3(P,k,seed=0):
        r=np.random.default_rng(seed).random((32,32,32)).astype('f4'); return nd.map_coordinates(r,((P*k)%32).T,order=1,mode='grid-wrap')
    n1=.6*ns3(X,1.3)+.4*ns3(X,3.1,1); n2=.6*ns3(X,14,2)+.4*ns3(X,37,3)
    kh=np.load(f'{ra}/khe.npy').astype('f4')/255; kh=cv2.GaussianBlur(cv2.resize(kh,(S,S),interpolation=cv2.INTER_CUBIC),(0,0),1.6).clip(0,1); aot=kh[M]
    bel=(mk<.35)&(hd<.4)&(ro>.4)&(col.mean(1)>.05); plate=(X[:,2]*2.4+X[:,1]*(X[:,2]>1.5)*1.6)%1; horn=(mk<.35)&~bel&(ro<.46)&(ro>.2); eye=(ro<.2)&(col[:,0]>.25); gan=ns3(X*[1,.35,1],26,4)
    H=HT*np.clip(mk,0,1)*.30+np.where(bel,(plate**.7)*.055+.006*n2,0)+np.where(horn,.010*gan,0)+.004*n2; E=np.where(bel,ss(0,.10,plate),np.where(mk>.35,ED,1)); K=np.where(mk>.35,TIP,np.where(bel,ss(.6,1,plate),0))
    Hm=ex(G(H)); px=np.sqrt(M.sum()/ (0.5*np.linalg.norm(np.cross(p[F[:,1]]-p[F[:,0]],p[F[:,2]]-p[F[:,0]]),axis=1).sum())); print('điểm ảnh/đơn vị',px); Hm=cv2.GaussianBlur(Hm.astype('f4'),(0,0),.7)*float(px); gx=cv2.Sobel(Hm,cv2.CV_32F,1,0,ksize=3)/8; gy=cv2.Sobel(Hm,cv2.CV_32F,0,1,ksize=3)/8; nr=np.dstack([-gx,-gy,np.ones_like(gx)]); nr/=L(nr); luu=lambda t,a,s,q_=88:cv2.imwrite(f'{ra}/{t}.jpg',cv2.resize(a.astype('f4'),(s,s),interpolation=cv2.INTER_AREA).clip(0,255).astype('u1'),[1,q_]); luu('rong-noi',(nr[...,::-1]*.5+.5)*255,S,86)
    hx=lambda t:np.array([int(t[i:i+2],16)/255 for i in(0,2,4)],'f4')**2.2; mix=lambda a,b,k:a*(1-k[:,None])+b*k[:,None]; lum=col.mean(1); up=np.clip(N[:,1],0,1); cav=np.clip((aot-.15)/.65,0,1)**.9
    for ten in('rong','bang'):
        if ten=='rong':
            c0=col*(1.55-.35*n1)[:,None]; c0=mix(c0,c0*[1.9,.75,.6],np.where(mk>.35,.55,0)); c0*=(1+.55*(TN-.5)*(mk>.35))[:,None]; c0=mix(c0,hx('b4481c')*(.5+.6*n1)[:,None],K*np.where(bel,.35,.42)); c0=mix(c0,hx('e0b070'),np.where(horn,.35*gan,0)); gapc=hx('0a0404')
        else:
            l=np.clip(lum*3.2,0,1)**.55; dk=ss(.15,.7,l); c0=mix(np.tile(hx('0c2650'),(len(l),1)),hx('3a83bd'),dk); c0=mix(c0,hx('a9d6ee'),ss(.6,1.,l)*np.where(bel,1,.55)); c0*=(1+.5*(TN-.5)*(mk>.35))[:,None]; c0=mix(c0,hx('b4e2fa'),K*.38); c0=mix(c0,hx('e6f5ff'),np.where(mk>.35,ss(.62,.98,up+.45*(n1-.5))*.5,0)); c0=mix(c0,hx('a4dcfa')*(.45+.7*gan)[:,None],np.where(horn,.85,0)); c0=np.where(eye[:,None],np.array([.25,.95,1.]),c0); gapc=hx('0a1c34')
        c0=mix(c0,gapc,np.where((mk>.35)|bel,(1-E)*.72,0)); c0*=(.80+.4*n2)[:,None]*(.42+.62*cav)[:,None]; C=ex(G(np.clip(c0,0,1)))**(1/2.2)*255; luu(ten+'-mau',C[...,::-1],S,87)
        em=np.where(eye[:,None],(hx('ff9a1c') if ten=='rong' else hx('5fe8ff')),0); luu(ten+'-sang',ex(G(em.astype('f4')))[...,::-1]**(1/2.2)*255,512,90)
    R=np.where(eye,.12,np.where(horn,.38,np.where(bel,.5,.62-.26*ED*(.4+.6*TN))))+.12*(n2-.5); luu('rong-pbr',np.dstack([ex(G(0*R)),ex(G(R.astype('f4')))*255,ex(G(aot*(.45+.55*E)))*255]),1024,88)
    # ---------- màng cánh: ba mảnh cạnh nhau, u xuống mép, v ngang giữa hai ngón ----------
    Hh,Ww=1024,1536; Y,Xx=np.mgrid[:Hh,:Ww].astype('f4'); U=(Y/Hh-.006)/.988; tt=np.floor(Xx/512); V=((Xx/512)%1-.01)/.98; r2=np.random.default_rng(8); fb=lambda sy,sx,o=4:sum(.55**k*cv2.resize(r2.random((int(Hh/sy*2**k)+3,int(Ww/sx*2**k)+3)).astype('f4'),(Ww,Hh),interpolation=cv2.INTER_CUBIC) for k in range(o))/sum(.55**k for k in range(o)); f1,f2,f3=fb(170,170),fb(40,40),fb(110,60)
    ve=np.zeros((Hh,Ww),'f4')
    for t in range(3):
        ox=t*512; root=[(ox+256+ (r2.random()-.5)*20,8)]
        for i in range(6):   # gân chính toả từ khớp, mỗi gân tẽ nhánh dần
            tx=ox+30+452*i/5; pts=[(ox+256+(tx-ox-256)*(s**.75)+10*np.sin(s*7+i*2),s*1010) for s in np.linspace(.02,1,40)]
            for a,b,s in zip(pts,pts[1:],np.linspace(1,.2,39)): cv2.line(ve,tuple(int(q_) for q_ in a),tuple(int(q_) for q_ in b),1.,max(1,int(5*s)),cv2.LINE_AA)
            for k in range(7,38,3):
                x,y=pts[k]; s_=(-1)**(k//3+i); an=1.05+.3*r2.random(); ln_=60+110*r2.random(); w_=2
                for g in range(9): x2,y2=x+s_*np.cos(an)*ln_/9*1.15,y+np.sin(an)*ln_/9; cv2.line(ve,(int(np.clip(x,ox+2,ox+509)),int(y)),(int(np.clip(x2,ox+2,ox+509)),int(y2)),.75*(1-g/11),w_ if g<4 else 1,cv2.LINE_AA); x,y=x2,y2; an+=(r2.random()-.42)*.35
    vs=cv2.GaussianBlur(ve,(0,0),1.1); vg=cv2.GaussianBlur(ve,(0,0),7); fin=np.exp(-(np.minimum(V,1-V)/.045)**2); wr=.5+.5*np.sin(V*46+5*f1*3+U*4); Hm=.9*vs+.35*wr*(.3+.7*U)+.5*f2+fin*.8; Hm=cv2.GaussianBlur(Hm.astype('f4'),(0,0),1)*7; gx=cv2.Sobel(Hm,5,1,0)/8; gy=cv2.Sobel(Hm,5,0,1)/8; nr=np.dstack([-gx,-gy,np.ones_like(gx)]); nr/=L(nr); cv2.imwrite(f'{ra}/rong-canhnoi.jpg',((nr[...,::-1]*.5+.5)*255).astype('u1')[::1],[1,86])
    saw=np.abs(((V*3.5+.4*(f3-.5))%1)-.5)*2; ed=.995-.035*saw*(.4+f2)-.05*np.clip(f1-.55,0,1); al=U<ed; hole=(f2>.80)&(U>.72)&(U<.95); al=(al&~hole)|(np.minimum(V,1-V)<.012); mx=lambda a,b,k:a*(1-k[...,None])+b*k[...,None]
    for ten,(a,b,v_,e_) in dict(rong=('4a120c','b8431f','240807','e08038'),bang=('17406f','6db4dc','0c2a50','d8f0fc')).items():
        c0=mx(np.tile(hx(a),(Hh,Ww,1)),hx(b),np.clip(.15+.75*U*(.5+f1)+.25*(f2-.5),0,1)); c0=mx(c0,hx(v_),np.clip(.8*vs+.35*vg+.55*fin+.55*ss(.22,.0,U),0,1)); c0=mx(c0,hx(e_),.35*ss(.90,1.,U/ed)); c0*=(.75+.5*f2)[...,None]*(.8+.35*wr)[...,None]; C=(np.clip(c0,0,1)**(1/2.2)*255).astype('u1'); cv2.imwrite(f'{ra}/{ten}-canh.webp',np.dstack([C[...,::-1],(al*255).astype('u1')]),[cv2.IMWRITE_WEBP_QUALITY,86])
if __name__=='__main__': dict(luoi=lambda a,b,c:luoi(a,b,int(c)),khe=khe,to=to)[sys.argv[1]](*sys.argv[2:])
