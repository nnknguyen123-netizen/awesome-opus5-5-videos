# python khi.py <thư mục ra> [khung] [cỡ ô] [hạt] [kiểu] : tính dòng khí nóng 3D (nén giãn, bốc lên, xoáy) và ghi khoi, lua từng khung ra .npz
# kiểu: no = vụ nổ thùng thuốc, cot = cột lửa phun từ đất, chay = đám lửa cháy hoài, loc = lốc lửa, phun = luồng lửa rồng. Ba kiểu cháy hoài chạy đà trước rồi mới ghi
import sys,os,time,math,torch,numpy as np
import torch.nn.functional as Fn
RA=sys.argv[1]; KH=int(sys.argv[2]) if len(sys.argv)>2 else 48; h=float(sys.argv[3]) if len(sys.argv)>3 else .05; seed=int(sys.argv[4]) if len(sys.argv)>4 else 4
KI=sys.argv[5] if len(sys.argv)>5 else 'no'; os.makedirs(RA,exist_ok=True); torch.set_num_threads(int(os.environ.get('LUONG','4'))); torch.set_grad_enabled(False); torch.manual_seed(seed); rs=np.random.default_rng(seed)
L,H,DA,BOC,NGUOI,MUOI=dict(no=(6.,5.2,0,21,1,.95),cot=(4.6,7.4,0,26,1.7,.14),chay=(2.4,2.9,30,21,2.1,.12),loc=(4.2,5.8,40,15,1.05,.3),phun=(2.6,5.4,30,0,1.3,.2))[KI]; n=int(round(L/h/8))*8; m=int(round(H/h/8))*8; L=n*h; H=m*h; dt=1/30/3
z,y,x=torch.meshgrid((torch.arange(m)+.5)*h,(torch.arange(n)+.5)*h-L/2,(torch.arange(n)+.5)*h-L/2,indexing='ij'); O=torch.stack([x,y,z]); U=torch.zeros(3,m,n,n); T=torch.zeros(1,m,n,n); S=torch.zeros(1,m,n,n)
def lay(A,P): # nội suy tại vị trí P (mét)
    g=torch.stack([P[0]/(L/2),P[1]/(L/2),P[2]/H*2-1],-1)[None]; return Fn.grid_sample(A[None],g,mode='bilinear',padding_mode='border',align_corners=False)[0]
def chuyen(A,U,mac=True): # tải theo dòng, có bù sai số để giữ chi tiết
    a=lay(A,O-dt*U)
    if not mac: return a
    b=lay(a,O+dt*U); c=a+.5*(A-b); k=Fn.max_pool3d(A[None],3,1,1)[0]; l=-Fn.max_pool3d(-A[None],3,1,1)[0]; lo,hi=lay(l,O-dt*U),lay(k,O-dt*U); return torch.maximum(torch.minimum(c,hi),lo)
kx=2*math.pi*torch.fft.fftfreq(n,h); kz=2*math.pi*torch.fft.fftfreq(2*m,h); kr=2*math.pi*torch.fft.rfftfreq(n,h); KZ,KY,KX=torch.meshgrid(kz,kx,kr,indexing='ij'); K2=KX**2+KY**2+KZ**2; K2[0,0,0]=1
def ep(U,D): # triệt chỗ dồn nén, chừa lại phần giãn nở D. mặt đất là gương phản chiếu
    W=torch.cat([U,torch.flip(U,[1])*torch.tensor([1.,1,-1]).view(3,1,1,1)],1); D=torch.cat([D,torch.flip(D,[0])],0); F=torch.fft.rfftn(W,dim=(1,2,3)); d=1j*(KX*F[0]+KY*F[1]+KZ*F[2])-torch.fft.rfftn(D); p=-d/K2; p[0,0,0]=0
    F=F-torch.stack([1j*KX*p,1j*KY*p,1j*KZ*p]); return torch.fft.irfftn(F,s=(2*m,n,n),dim=(1,2,3))[:,:m]
def nhieu(tan,lop=3): # nhiễu mượt
    r=torch.zeros(1,m,n,n)
    for i in range(lop): f=tan*2**i; r+=Fn.interpolate(torch.randn(1,1,max(2,int(H*f)),max(2,int(L*f)),max(2,int(L*f))),(m,n,n),mode='trilinear',align_corners=False)[0]/2**i
    return r
def dh(a,d): return (torch.roll(a,-1,d)-torch.roll(a,1,d))/(2*h)
def xoay(U): return torch.stack([dh(U[2],1)-dh(U[1],0),dh(U[0],0)-dh(U[2],2),dh(U[1],2)-dh(U[0],1)])
# các cụm thuốc: một lõi giữa và những tia văng quanh
C=[]; N=20
for i in range(N): a=i/N*6.283+rs.uniform(-.3,.3); e=rs.uniform(.22,1.05); v=rs.uniform(9,14.5); C.append((np.array([math.cos(a)*.28,math.sin(a)*.28,.35]),np.array([math.cos(a)*math.cos(e),math.sin(a)*math.cos(e),math.sin(e)])*v,rs.uniform(.17,.3)))
C.append((np.array([0,0,.4]),np.array([0,0,5.5]),.46)); vien=(1-((torch.maximum(x.abs(),y.abs())-L/2+.5)/.5).clamp(0,1))*(1-((z-H+.6)/.6).clamp(0,1)); t0=time.time()
g0=nhieu(1.6); ngu=torch.exp(1.15*nhieu(3.2,3).clamp(-1.6,1.6)); rot=xoay(torch.cat([nhieu(1.2),nhieu(1.2),nhieu(1.2)]))
R2=(x**2+y**2).sqrt(); GOC=torch.atan2(y,x)
def nguon(t): # chỗ sinh lửa của bốn kiểu không phải nổ: độ đậm w, vận tốc đẩy v
    f=lay(g1,torch.stack([x,y,(z+t*2.3)%H]))[0].clamp(-1,1)
    if KI=='cot': r=.6-.22*min(1,t/.4); w=((1.15-R2/r+f*.75).clamp(0,1)*(z<.3))*max(0,min(1,(.72-t)/.3)); return w,torch.stack([x*4+(f-f.mean())*4,y*4+(torch.roll(f,9,1)-f.mean())*4,0*z+(9+34*min(1,t/.42)**1.5+14*f)]),w*(8+16*min(1,t/.4))
    if KI=='chay': w=(1.05-R2/.62+f*.5).clamp(0,1)*(z<.13); return w,torch.stack([-x*2.2,-y*2.2,0*z+1.8]),w*2
    if KI=='loc': w=(1-(R2-.62).abs()/.3+f*.6).clamp(0,1)*(z<.26)*(.55+.45*torch.sin(GOC*3+t*9)).clamp(.15,1); return w,torch.stack([-y*6,x*6,0*z+4.5]),w*2
    w=(1.25-R2/.2+f*.5).clamp(0,1)*(z<.3); return w,torch.stack([x*2+f*.9,y*2-f*.9,0*z+10.5+f*2]),w*14
g1=nhieu(2.2)
for k in range(-DA,KH):
    for s in range(3):
        t=((k+DA)*3+s)*dt; D=torch.zeros(m,n,n)
        if KI!='no':
            w,v,D=nguon(t); T=torch.maximum(T,(w*(1.15+.35*g0[0]).clamp(.6,1.6))[None]); S=torch.maximum(S,w[None]*MUOI*.6); U=U*(1-w*.7)+v*w*.7
            if KI=='loc': rr=.42+.13*z; vt=6.5*(R2/rr)*torch.exp(.5-.5*(R2/rr)**2); q=.10; U[0]+=q*(-torch.sin(GOC)*vt-U[0]-x/(R2+.1)*1.6*(z<1)); U[1]+=q*(torch.cos(GOC)*vt-U[1]-y/(R2+.1)*1.6*(z<1)); U[2]+=dt*17*torch.exp(-(R2/1.2)**2)
        elif t<.10:
            for p,v,r in C:
                q=p+v*t; w=((x-q[0])**2+(y-q[1])**2+(z-q[2])**2).sqrt()/r+g0[0]*.22; w=(1.25-w).clamp(0,1)
                T=torch.maximum(T,(w*(1.3+.5*g0[0]).clamp(.5,1.9))[None]); S=torch.maximum(S,w[None]*.55); U=U*(1-w*.55)+torch.tensor(v,dtype=torch.float32).view(3,1,1,1)*w*.55; D+=w*105*(1-t/.10)
            U+=rot*.3*(T.clamp(0,1))
        # nóng thì nở và bốc lên, muội nặng kéo xuống
        U[2]+=dt*(BOC*T[0]-.25*S[0]); w=xoay(U); a=w.norm(dim=0); G=torch.stack([dh(a,2),dh(a,1),dh(a,0)]); G=G/(G.norm(dim=0)+1e-4); e=h*(1.5*T[0].clamp(0,1)+.4)
        U+=dt*e*torch.stack([G[1]*w[2]-G[2]*w[1],G[2]*w[0]-G[0]*w[2],G[0]*w[1]-G[1]*w[0]]); D=D+3.2*(T[0]-.55).clamp(0,1)*(t<.5 or KI!='no')
        U=ep(U,D)*vien; U=U*math.exp(-(.9+(KI=='no')*3*math.exp(-((t-.13)/.12)**2))*dt); V=U; Q=chuyen(torch.cat([T,S]),V); U=chuyen(U,V); T,S=Q[:1],Q[1:]
        ng=((1.15*T+1.5*T**3)*(ngu if t<.45 or KI!='no' else 1)*(1 if t>.06 or KI!='no' else .4)*NGUOI).mul(dt).minimum(T); T=(T-ng).clamp(0); S=(S+ng*MUOI)*(1-dt*(.35+1.1*max(0,t-.7) if KI in('no','cot') else 2.2))
    if k<0: continue
    np.savez_compressed(f'{RA}/q{k+1:02d}.npz',s=S[0].numpy().astype('f2'),t=T[0].numpy().astype('f2'),h=h,L=L); 
    if k%8==0: print(k+1,round(time.time()-t0),'s','T',round(float(T.max()),2),'S',round(float(S.max()),2),'U',round(float(U.abs().max()),1),flush=True)
