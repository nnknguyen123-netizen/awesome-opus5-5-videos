"""Duỗi chân các thế đứng của bộ động tác KayKit (CC0): nâng hông, bàn chân giữ nguyên chỗ và hướng, gối tính lại bằng IK hai đốt.
python thechan.py <thư mục rig gốc> <thư mục ra> ..."""
import sys,os,json,struct,shutil,numpy as np
CL={'Idle_A':.4,'Idle_B':.42,'Melee_2H_Idle':.33,'Melee_Unarmed_Idle':.45,'Ranged_Bow_Idle':.5,'Melee_Blocking':.5}   # phần góc gập còn lại
def mq(q): x,y,z,w=q; return np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])
def qr(R):
    K=np.array([[R[0,0]-R[1,1]-R[2,2],0,0,0],[R[0,1]+R[1,0],R[1,1]-R[0,0]-R[2,2],0,0],[R[0,2]+R[2,0],R[1,2]+R[2,1],R[2,2]-R[0,0]-R[1,1],0],[R[2,1]-R[1,2],R[0,2]-R[2,0],R[1,0]-R[0,1],np.trace(R)]])/3; w,v=np.linalg.eigh(K); return v[:,-1]
def quay(a,c): a,c=a/np.linalg.norm(a),c/np.linalg.norm(c); v=np.cross(a,c); K=np.array([[0,-v[2],v[1]],[v[2],0,-v[0]],[-v[1],v[0],0]]); return np.eye(3)+K+K@K/(1+a@c)
def truc(n,g): n=n/np.linalg.norm(n); K=np.array([[0,-n[2],n[1]],[n[2],0,-n[0]],[-n[1],n[0],0]]); return np.eye(3)+np.sin(g)*K+(1-np.cos(g))*K@K
def lay(x,y,t):
    if len(x)<2: return y[0]
    i=int(np.clip(np.searchsorted(x,t)-1,0,len(x)-2)); u=np.clip((t-x[i])/(x[i+1]-x[i]),0,1); a,b=y[i],y[i+1]
    if len(a)==4 and a@b<0: b=-b
    q=a*(1-u)+b*u; return q/np.linalg.norm(q) if len(a)==4 else q
def mot(f,ra):
    d=bytearray(open(f,'rb').read()); n=struct.unpack('<I',d[12:16])[0]; j=json.loads(d[20:20+n]); o=20+n+8; N=j['nodes']; nm=[x.get('name','').replace('.','') for x in N]; cha={c:i for i,x in enumerate(N) for c in x.get('children',[])}
    def vt(i): a=j['accessors'][i]; ct=a['componentType']; k={'SCALAR':1,'VEC3':3,'VEC4':4}[a['type']]; v=j['bufferViews'][a['bufferView']]; return o+v.get('byteOffset',0)+a.get('byteOffset',0),a['count'],k,ct
    def doc(i): s,c,k,ct=vt(i); t={5126:'<f4',5122:'<i2'}[ct]; z=np.frombuffer(bytes(d[s:s+c*k*np.dtype(t).itemsize]),t).reshape(c,k).astype(float); return z/(32767 if ct==5122 else 1)
    dung={}
    for a in j['animations']:
        for s in a['samplers']: dung.setdefault(s['output'],set()).add(a['name'])
    for a in j['animations']:
        if a['name'] not in CL: continue
        giu=CL[a['name']]; T={}
        for c in a['channels']: s=a['samplers'][c['sampler']]; T[(nm[c['target']['node']],c['target']['path'])]=(doc(s['input'])[:,0],doc(s['output']),s['output'])
        def fk(t):
            M={}
            def go(i):
                if i in M: return M[i]
                x=N[i]; r=T.get((nm[i],'rotation')); p=T.get((nm[i],'translation')); k=np.eye(4); k[:3,:3]=mq(lay(r[0],r[1],t) if r else x.get('rotation',[0,0,0,1])); k[:3,3]=lay(p[0],p[1],t) if p else x.get('translation',[0,0,0]); M[i]=go(cha[i])@k if i in cha else k; return M[i]
            [go(i) for i in range(len(N))]; return {nm[i]:M[i] for i in M},{nm[i]:i for i in M}
        def nang_(M):   # hông nâng tới mức chân thẳng hơn trong hai chân đạt góc cần
            L=[]
            for s in 'lr':
                H,K,A=[M[b+s][:3,3] for b in('upperleg','lowerleg','foot')]; a1,b1=np.linalg.norm(K-H),np.linalg.norm(A-K); g=np.arccos(np.clip((K-H)@(A-K)/a1/b1,-1,1)); r=np.sqrt(a1*a1+b1*b1+2*a1*b1*np.cos(g*giu)); h=A-H; ho=np.hypot(h[0],h[2]); L.append(np.sqrt(max(r*r-ho*ho,1e-6))+h[1])
            return max(0.,min(L))
        new={}
        def giai(t):
            M,_=fk(t); hp=M['hips']; out={}; up=np.array([0,nang_(M),0])
            for s in 'lr':
                U,W,F=[M[b+s] for b in('upperleg','lowerleg','foot')]; H,K,A=U[:3,3]+up,W[:3,3]+up,F[:3,3]; a1,b1=np.linalg.norm(K-H),np.linalg.norm(A+up-K); D=np.linalg.norm(A-H); D=min(D,(a1+b1)*.9995); g1=np.arccos(np.clip((D*D-a1*a1-b1*b1)/2/a1/b1,-1,1)); ax=np.cross(K-H,A+up-K); g0=np.arccos(np.clip((K-H)@(A+up-K)/a1/b1,-1,1))
                RW=truc(ax,g1-g0)@W[:3,:3]; A1=K+truc(ax,g1-g0)@(A+up-K); Q=quay(A1-H,A-H); RU=Q@U[:3,:3]; RW=Q@RW; pU=M[cha_n['upperleg'+s]][:3,:3]; out['upperleg'+s]=qr(pU.T@RU); out['lowerleg'+s]=qr(RU.T@RW); out['foot'+s]=qr(RW.T@F[:3,:3])
            p=M[cha_n['hips']]; out['hips']=np.linalg.inv(p[:3,:3])@(hp[:3,3]+up-p[:3,3]); return out
        cha_n={nm[c]:nm[p] for c,p in cha.items()}
        for (b,k),(x,y,ac) in list(T.items()):
            if b in('upperlegl','upperlegr','lowerlegl','lowerlegr','footl','footr') and k=='rotation' or (b,k)==('hips','translation'):
                assert dung[ac]=={a['name']},(a['name'],b,dung[ac]); v=np.array([giai(t)[b] for t in x])
                if k=='rotation':
                    for i in range(len(v)):
                        r=y[i] if i==0 else v[i-1]
                        if v[i]@r<0: v[i]=-v[i]
                new[ac]=v
        for ac,v in new.items(): s,c,k,ct=vt(ac); w=(v*32767).round().clip(-32767,32767).astype('<i2').tobytes() if ct==5122 else v.astype('<f4').tobytes(); d[s:s+len(w)]=w
        print(a['name'],'kênh',len(new))
    for r in ra: open(os.path.join(r,os.path.basename(f)),'wb').write(d)
if __name__=='__main__':
    for f in sorted(os.listdir(sys.argv[1])):
        if f.endswith('.glb'): mot(os.path.join(sys.argv[1],f),[r for r in sys.argv[2:] if os.path.exists(os.path.join(r,f))])
