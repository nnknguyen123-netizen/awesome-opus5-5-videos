# <python có bpy> phuong.py <ảnh xem thử hoặc -> <web> [web nữa...] : dựng phượng hoàng trong Blender, từng chiếc lông một, gắn xương, cho vỗ cánh rồi gói thành linh-phuong
# trục web: x sang ngang, y lên trên, z về phía đầu. sải cánh chừng 4, thân và đuôi dài chừng 5
import sys,math,numpy as np,bpy; from mathutils import Vector,Quaternion; from mathutils.bvhtree import BVHTree
sys.path.insert(0,__file__.rsplit('/',1)[0]); from goi import goi
XEM,W=sys.argv[1],sys.argv[2:]; b3=lambda x,y,z:Vector((x,-z,y)); A_=lambda *a:np.array(a,float); don=lambda v:v/max(np.linalg.norm(v),1e-9)
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((np.asarray(x,float)-a)/(b-a),0,1)); rng=np.random.default_rng(4)
def mau(h): h=h.lstrip('#'); return (np.array([int(h[i:i+2],16) for i in (0,2,4)])/255)**2.2
DO,CAM,VANG,TRANG,SAM,NAU,MO,NGA,MAN=map(mau,('#b01812','#f2580c','#ffae20','#ffe9a0','#560a18','#86141a','#2b2624','#f1ecc8','#a01440'))
def dai(t,*M): # dải màu qua các mốc
    for (a,x),(b,y) in zip(M,M[1:]):
        if t<=b: return x+(y-x)*float(ss(a,b,t))
    return M[-1][1]
# xương: tên, cha, gốc, ngọn
XG=[('hips',None,(0,0,-.42),(0,0,-.12)),('spine','hips',(0,0,-.12),(0,.0,.12)),('chest','spine',(0,.0,.12),(0,.05,.42)),
 ('neck1','chest',(0,.05,.4),(0,.19,.58)),('neck2','neck1',(0,.19,.58),(0,.29,.7)),('neck3','neck2',(0,.29,.7),(0,.36,.8)),('head','neck3',(0,.36,.8),(0,.38,1.1)),
 ('tail1','hips',(0,.0,-.5),(0,.0,-1.05)),('tail2','tail1',(0,.0,-1.05),(0,-.02,-1.65)),('tail3','tail2',(0,-.02,-1.65),(0,-.04,-2.3)),('tail4','tail3',(0,-.04,-2.3),(0,-.02,-3)),('tail5','tail4',(0,-.02,-3),(0,.04,-3.7))]
VAI,KHU,CO,TAY,NGON=A_(.13,.1,.26),A_(.58,.2,.1),A_(1.08,.24,.42),A_(1.45,.23,.36),A_(2,.2,.2)
for t,s in (('l',1),('r',-1)):
    m=lambda v:(v[0]*s,v[1],v[2]); XG+=[('canh1'+t,'chest',m(VAI),m(KHU)),('canh2'+t,'canh1'+t,m(KHU),m(CO)),('canh3'+t,'canh2'+t,m(CO),m(TAY)),('canh4'+t,'canh3'+t,m(TAY),m(NGON))]
ten=[x[0] for x in XG]; vt={t:i for i,t in enumerate(ten)}
P,F,C,U,L,G,NH=[],[],[],[],[],[],[]   # đỉnh, tam giác, màu, ngang lông, dọc lông, trọng số, nhóm (0 đặc, 1 lông)
def them(p,f,c,u,l,g,n):
    k=len(P); P.extend(p); F.extend([[a+k for a in t]+[n] for t in f]); C.extend(c); U.extend(u); L.extend(l); G.extend(g)
def dot(ts,z,mem=.09): # trọng số theo z dọc chuỗi đốt ts (từ đầu về đuôi hay ngược lại đều được)
    z0=[XG[vt[t]][2][2] for t in ts]; w=np.zeros(len(ten)); d=1 if z0[-1]>z0[0] else -1; x=1.
    for i in range(len(ts)-1,0,-1): k=float(ss(-mem,mem,(z-z0[i])*d)); w[vt[ts[i]]]=x*k; x*=1-k
    w[vt[ts[0]]]=x; return w
THAN=['hips','spine','chest','neck1','neck2','neck3','head']; DUOI=['hips','tail1','tail2','tail3','tail4','tail5']; than_g=lambda z:dot(THAN,z,.07); duoi_g=lambda z:dot(DUOI,z,.25)
# ---------- ống uốn theo đường ----------
def ong(D,rx,ry,m,mauf,gf,dong=1):
    n=len(D); p,c,g,f=[],[],[],[]
    for i in range(n):
        t=don(D[min(i+1,n-1)]-D[max(i-1,0)]); r=don(np.cross(A_(0,1,0) if abs(t[1])<.95 else A_(0,0,1 if t[1]<0 else -1),t)); u=np.cross(t,r)
        for k in range(m): a=k/m*2*math.pi; q=D[i]+r*math.cos(a)*rx[i]+u*math.sin(a)*ry[i]; p.append(q); c.append(mauf(i/(n-1),math.sin(a),q)); g.append(gf(q))
    for i in range(n-1):
        for k in range(m): a,b=i*m+k,i*m+(k+1)%m; f+=[[a,b,b+m],[a,b+m,a+m]]
    if dong:
        for i,s in ((0,1),(n-1,-1)):
            k0=len(p); p.append(D[i]); c.append(c[i*m]); g.append(g[i*m]); f+=[[k0,i*m+(k+1)%m,i*m+k][::s] for k in range(m)]
    them(p,f,c,[.5]*len(p),[0]*len(p),g,0)
def muot(M,n): # đường cong Catmull-Rom qua các mốc nhiều chiều
    M=np.array(M,float); Q=np.vstack([2*M[0]-M[1],M,2*M[-1]-M[-2]]); o=[]
    for x in np.linspace(0,len(M)-1,n): i=min(int(x),len(M)-2); t=x-i; a,b,c,d=Q[i:i+4]; o.append(.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3))
    return np.array(o)
def long(goc,huong,up,dai_,rong,g,mauf,cong=0.,be=0.,n=7,hinh=None,vong=.12,xoan=0.,cot=3,song=0.,pha=0.,luon=0.):
    huong=don(huong); up=don(up-huong*(up@huong)); ng=np.cross(huong,up); hinh=hinh or (lambda t:(math.sin(math.pi*min(1,t*.86+.09))**.7)*(1-.35*t)); p,c,u,l,gg,f=[],[],[],[],[],[]; tam=goc.copy(); d=huong.copy(); vet=.45 if cot==3 else .3; buoc=dai_/(n-1)
    for i in range(n):
        t=i/(n-1); w=rong*hinh(t) if i<n-1 else .002; tl=xoan*t; e1=ng*math.cos(tl)+up*math.sin(tl); e2=up*math.cos(tl)-ng*math.sin(tl)
        for k in np.linspace(-1,1,cot): p.append(tam+e1*w*k+e2*w*vong*(1-abs(k))-d*k*k*w*vet); c.append(mauf(t,abs(k))); u.append((k+1)/2); l.append(t); gg.append(g(p[-1],t))
        d=don(d-up*cong/(n-1)+ng*be/(n-1)+(ng*math.cos(t*9+pha)+up*math.sin(t*8+pha*1.7))*song*t); d=don(huong+(ng*math.sin(t*9+pha)*.7+up*math.sin(t*7.5+pha*1.7))*luon*min(1,t*3)+ng*be*t) if luon else d; tam=tam+d*buoc
    for i in range(n-1):
        for k in range(cot-1): a=i*cot+k; f+=[[a,a+cot,a+cot+1],[a,a+cot+1,a+1]]
    them(p,f,c,u,l,gg,1)
T_=muot([(0,.03,-.64,.05,.045),(0,.0,-.44,.13,.12),(0,-.035,-.12,.2,.2),(0,-.02,.17,.235,.24),(0,.07,.4,.205,.21),(0,.18,.57,.152,.155),(0,.285,.71,.118,.122),(0,.365,.83,.108,.108),(0,.385,.94,.088,.082),(0,.375,1.01,.058,.056),(0,.365,1.04,.042,.044)],30)
maut=lambda t,s,q:dai(float((q[2]+.6)/1.7),(0,SAM),(.5,NAU),(.8,DO),(.95,CAM),(1,VANG))*(.8+.2*s)
zt=lambda q:q[2]+(q[1]-.05)*.25 if q[2]>.4 else q[2]
ong(T_[:,:3],T_[:,3],T_[:,4],16,maut,lambda q:than_g(zt(q)))
dau=lambda q:np.eye(len(ten))[vt['head']]; den=lambda k:lambda t,s,q:MO*(1+.9*max(0,s))*k+VANG*.25*(t<.12)
# mỏ đại bàng đen bóng, khoằm nhọn. mỏ dưới ngắn
B_=muot([(0,.385,1.02,.044,.046),(0,.392,1.075,.036,.043),(0,.377,1.125,.027,.034),(0,.343,1.162,.017,.023),(0,.302,1.178,.008,.011),(0,.268,1.176,.001,.0015)],16); ong(B_[:,:3],B_[:,3],B_[:,4],10,den(1),dau)
B_=muot([(0,.335,1.01,.034,.018),(0,.325,1.08,.024,.015),(0,.312,1.13,.004,.005)],6); ong(B_[:,:3],B_[:,3],B_[:,4],8,den(.7),dau)
for s in (1,-1): # mắt rực dưới gờ mày sắc
    ong(np.array([[s*(.066+.014*math.sin(a)),.4,.96-.019*math.cos(a)] for a in np.linspace(.05,3.09,6)]),[.003,.011,.015,.015,.011,.003],[.003,.011,.015,.015,.011,.003],7,lambda t,k,q:TRANG*2.5,dau)
    ong(np.array([[s*.05,.408,1.03],[s*.078,.426,.975],[s*.092,.435,.91],[s*.09,.45,.82]]),[.005,.013,.014,.002],[.004,.012,.013,.002],6,lambda t,k,q:CAM*.8,dau)
# lông vảy: đầu cổ vàng cam rực, vòng cổ dưới sáng như than hồng, ngực bụng nâu đỏ sẫm có tim lông cháy
D=T_[:,:3]
for h,j in enumerate(np.linspace(2,27.4,25)):
    j=int(round(j)); t=don(D[j+1]-D[j-1]); r_=A_(1,0,0); u=np.cross(t,r_); c0=D[j]; rx,ry=T_[j,3],T_[j,4]; m=max(9,int(rx*88)); z=c0[2]
    for k in range(m):
        a=(k+(h%2)*.5+rng.uniform(-.12,.12))/m*2*math.pi; no=don(r_*math.cos(a)/rx+u*math.sin(a)/ry); q=c0+r_*math.cos(a)*rx*.97+u*math.sin(a)*ry*.97; k0=rng.uniform(.75,1.15); duoi=max(0,-no[1]) # phía ngực
        co=float(ss(.3,.62,z)); ruc=float(ss(.12,.3,z)*(1-ss(.36,.52,z)))*(.35+.65*duoi)
        def mf(t_,e,co=co,ruc=ruc,k0=k0,z=z):
            nen=(SAM+(NAU-SAM)*.7)*(1-co)+DO*co; ngon=(NAU*1.5)*(1-co)+CAM*1.1*co; k=nen+(ngon-nen)*t_**1.3; vien=(e if t_<.8 else 1)*ss(.3,.8,t_)
            k=k+(VANG-k)*float(vien)*(.16+.55*co+.8*ruc if z<.86 else .8); return k*k0
        jb=max(0,j-3); tb=don(D[jb+1]-D[max(jb-1,0)]); ub=np.cross(tb,r_); qb=D[jb]+r_*math.cos(a)*T_[jb,3]+ub*math.sin(a)*T_[jb,4]; hu=don(qb-q) if j>3 else -t
        long(q+no*.004,hu+no*(.2+.12*ruc),no,(.2 if z>.5 else .27)*(1+.35*ruc)*(.7 if z>.86 else 1),.042 if z>.5 else .066,lambda p,t_,w=than_g(zt(q)):w,mf,cong=.45,n=5)
# mào lửa: nhiều sợi mảnh dài ngắn khác nhau, uốn lượn ngược ra sau
for s_ in (1,-1):
    for h,(x0,z0,L1,ngang) in enumerate(((.035,.93,.8,.35),(.05,.88,1.15,.6),(.045,.82,.95,.9))): long(A_(s_*x0,.45-.02*h,z0),A_(s_*ngang*.6,1.25,-.3-.35*h),A_(0,.3,1),L1,.03,lambda p,t:dau(p),lambda t,e:dai(t,(0,SAM*.8),(.55,NAU),(.85,CAM),(1,VANG)),cong=1.25,be=s_*.3,n=14,hinh=lambda t:(.8+.35*math.sin(t*9))*(1-t**4)+.05,vong=.6,song=.1,pha=h)
nhonl=lambda t:(.55+.5*math.sin(t*3.1))*(1-t)**.55+.1
for i in range(38):
    h=i/37; a=rng.uniform(-1,1); z0=.99-.27*h; y0=.455+.02*math.sin(h*3)-.05*abs(a)**2-.07*h*0; L0=(.2+.5*math.sin(math.pi*min(1,h*.75+.12)))*rng.uniform(.75,1.2)*(1-.35*abs(a))
    long(A_(a*.075,y0,z0),A_(a*.75,.95-.35*h+rng.uniform(-.15,.2),-1),A_(a*.4,1,.5),L0*1.12,.025,lambda p,t:dau(p),lambda t,e:dai(t,(0,DO),(.2,CAM),(.6,VANG),(1,VANG*.6+TRANG*.4))*(1.15-.2*e),cong=rng.uniform(-.3,.9),be=-a*.4,n=14,hinh=nhonl,vong=.4,song=.3,pha=rng.uniform(0,6))
# ---------- cánh ----------
def canh_g(s):
    t='l' if s>0 else 'r'; ks=['chest']+[f'canh{i}{t}' for i in (1,2,3,4)]
    def g(x,mem=.13):
        w=np.zeros(len(ten)); r=1.
        for i,x0 in ((4,1.62),(3,CO[0]),(2,KHU[0]),(1,.17)): k=float(ss(-mem,mem,x-x0)) if i>1 else float(ss(-.06,.06,x-x0)); w[vt[ks[i]]]=r*k; r*=1-k
        w[vt['chest']]=r; return w
    return g
def mc(k0,a=SAM,b=NAU,c=CAM,ruc=.0,moc=.55,nga=0): # nga: ngọn trắng ngà từ mốc này
    if nga: h=mc(k0,a,b,c,ruc,moc); return lambda t,e: (lambda w: h(t,e)*(1-w)+NGA*(.62+.38*e)*w)(float(ss(nga-.05,nga+.05,t+.07*e)))
    man=rng.random()*.6; b=b+(MAN-b)*man
    return mc0(k0,a,b,c,ruc,moc)
def mc0(k0,a,b,c,ruc,moc): # lông cánh: gốc sẫm, tim lông cháy dần ra ngọn, viền ngọn vàng
    def f(t,e):
        k=dai(t,(0,a),(moc*.8,b),(1,c)); tim=(1-e)*float(ss(moc-.2,moc+.15,t))*(1-.85*float(ss(.72,1,t))); k=k+(VANG*.62+CAM*.42-k)*tim*(.45+ruc); return (k+(CAM*1.1-k)*e*float(ss(.6,1,t))*(.35+ruc*.4))*k0*(1-.12*e)
    return f
for s in (1,-1):
    g=canh_g(s); M=A_(s,1,1); tay=muot([VAI*[.6,1,1],VAI,KHU,CO,TAY,A_(1.62,.22,.31)],15); r=np.interp(np.linspace(0,1,15),[0,.2,.5,.75,1],[.09,.115,.075,.055,.018])
    ong((tay*M)[::s] if 1 else 0,(r*.8)[::s],(r*.6)[::s],8,lambda t,k,q:NAU*(.75+.25*k),lambda q:g(abs(q[0])))
    def dat_long(x,z0,y,go,L_,w,mf,cong,be=0,n=7,up=(0,1,0),h=None): # go: góc lệch khỏi hướng về đuôi, tính ra phía đầu cánh
        q=A_(x,y,z0)*M; hu=A_(math.sin(go)*s,-.03,-math.cos(go)); goc_x=x
        long(q,hu,A_(up[0]*s,up[1],up[2]),L_,w,lambda p,t,gx=goc_x,go=go:g(gx+(abs(p[0])-gx)*.55),mf,cong=cong,be=be*s,n=n,hinh=h)
    tr=lambda x:(np.interp(x,tay[:,0],tay[:,2]),np.interp(x,tay[:,0],tay[:,1]))
    nhon=lambda t:min(1,t*4+.4)*(1-.16*float(ss(.45,.7,t)))*math.sqrt(max(0,1-float(ss(.72,1.01,t))**2.2))
    for i in range(11): # lông cánh sơ cấp: bản rộng, tách rời như ngón tay
        k=i/10; x=1.06+.56*k**.9; z,y=tr(x); dat_long(x,z-.01,y-.02*(1-k)-.005*(i%2),.3+1.12*k**1.05,1.42-.1*abs(k-.6)-.34*k**4,.098-.018*k,mc(rng.uniform(.92,1.08),SAM,DO,DO*1.7,.45,.34,.86),-.42,be=.26-.3*k,n=11,h=nhon)
    for i in range(14): # thứ cấp: đuôi cánh rộng, ngọn tròn
        k=i/13; x=.17+.9*k; z,y=tr(x); dat_long(x,z-.02,y-.03-.004*(i%2),.0+.34*k,.86+.36*k**1.4,.1,mc(rng.uniform(.88,1.08),SAM*.8,NAU,DO*1.2,.12,.6,.84),-.14,be=.1,n=8,h=nhon)
    for hang,(L1,w,dy,sl,mm) in enumerate(((.62,.082,.016,17,(SAM*.8,SAM*1.2,CAM,.5,.5,.82)),(.42,.066,.036,21,(SAM,NAU,CAM*.9,.25,.6,.88)),(.27,.05,.054,25,(NAU,NAU*1.15,DO,.0,.8)),(.17,.04,.07,28,(NAU,NAU*1.3,CAM*.7,.0,.85)))): # bốn lớp lông phủ, lớp ngoài có dải than hồng
        for i in range(sl):
            k=(i+.5*(hang%2))/(sl-1); x=.15+min(1,k)*1.45; z,y=tr(x); dat_long(x,z+.018*hang,y+dy,.02+.95*max(0,k-.15)**1.5*(1-.12*hang),L1*(1+.25*math.sin(k*3.1)),w,mc(rng.uniform(.85,1.15),*mm),.14,n=6 if hang<2 else 4,h=nhon if hang<2 else None)
    for i in range(30): # lông tơ ôm mép trước cánh, che kín xương
        for v_,(dy,dz,up_) in enumerate(((.034,.035,(0,1,.35)),(.012,.06,(0,.35,1)),(-.035,.03,(0,-1,.4)))):
            x=.12+(i+.33*v_)/29.7*1.5; z,y=tr(x); k=.75+.45*(1-x/1.7); dat_long(x,z+dz*k,y+dy*k,.25+.75*max(0,x-.9),.18,.042,mc(rng.uniform(.85,1.15),NAU,NAU*1.3,CAM*.75),.35,n=4,up=up_)
# ---------- đuôi: chín lông công nhiều mắt, bốn dải lụa uốn lượn dài nhất, quạt lông nhọn ở gốc ----------
MAT=5; vong_=lambda t:(min(1,max(0,(t-.3)/.7))*MAT)%1 if t<.999 else 1.
def mat(t):
    if t<.3: return .3+.5*t/.3
    v=vong_(t); return (.6+.4*math.sin(pi_*min(1,v*.93+.05)))*(1.15-.35*v if t<.86 else 1.3*max(.06,1-max(0,(v-.45)/.55)**1.6))
def mau_mat(t,e):
    if t<.3: return dai(t,(0,SAM),(.3,DO))*(1-.2*e)+CAM*(1-e)**2*.4
    v=vong_(t); rr=math.hypot((v-.5)/.42,e*1.05); k=dai(min(rr,1.6),(0,SAM*.7),(.3,MAN),(.42,NGA),(.62,VANG),(.95,CAM),(1.25,DO)); return k*(.4+.6*float(ss(.0,.22,v)))
pi_=math.pi
for i in range(9):
    a=(i-4)/4; L_=2.75-.8*abs(a)**1.5-.22*(i%2)
    long(A_(a*.07,.035-.03*abs(a)-.015*(i%2),-.5),A_(a*.5,.02-.05*(i%2),-1),A_(0,1,0),L_,.14,lambda p,t:duoi_g(p[2]),mau_mat,cong=.12-.1*(1-abs(a)),be=a*.22,n=52,cot=5,hinh=mat,vong=.1,xoan=a*.35,song=.02,pha=i)
for i in range(4): # dải lụa
    a=(-1,-.4,.4,1)[i]; long(A_(a*.08,.0,-.52),A_(a*.75,.12-.1*abs(a),-1),A_(0,1,.1),4.6-.8*abs(a),.12,lambda p,t:duoi_g(p[2]),lambda t,e:dai(t,(0,SAM),(.25,NAU+(MAN-NAU)*.5),(.6,DO*1.1),(.85,CAM),(1,VANG))*(1+.35*e),cong=.1,be=-a*.5,n=44,cot=3,hinh=lambda t:(.35+.65*math.sin(t*11+i)**2)*(1-t)**.35*min(1,t*8+.3),vong=.25,xoan=a*1.6,luon=.85,pha=i*2.1)
for i in range(15):
    a=(i-7)/7; long(A_(a*.08,.045-.02*abs(a)-.02*(i%2),-.44),A_(a*.5,-.04*(i%2),-1),A_(0,1,0),1.75-.65*abs(a)-.4*(i%2),.085,lambda p,t:duoi_g(p[2]),mc(rng.uniform(.9,1.1),SAM,DO,CAM,.4,.35),cong=.05,be=a*.1,n=10,hinh=nhon,song=.03,pha=i)
for s in (1,-1): # đùi lông, chân buông dưới bụng, vuốt cong
    Z=np.eye(len(ten))[0]; ong(np.array([[s*.09,-.13,-.12],[s*.1,-.24,-.2],[s*.1,-.33,-.27]]),[.085,.062,.028],[.085,.062,.028],8,lambda t,k,q:NAU*(1+.4*t),lambda q:Z); ong(np.array([[s*.1,-.31,-.26],[s*.1,-.42,-.27],[s*.1,-.47,-.25]]),[.022,.019,.024],[.022,.019,.024],7,lambda t,k,q:VANG*.22+MO,lambda q:Z)
    for k in range(9): a=k/9*6.28; long(A_(s*.09+.06*math.cos(a),-.15,-.13+.06*math.sin(a)),A_(math.cos(a)*.25,-1,-.55+math.sin(a)*.2),A_(math.cos(a),.2,math.sin(a)),.2,.045,lambda p,t:Z,mc(rng.uniform(.85,1.1),NAU,DO,CAM),cong=.3,n=4)
    for go,L1 in ((-.5,.13),(0,.15),(.5,.13),(3.14,.1)): x,z=math.sin(go),math.cos(go); q=lambda k,y:[s*.1+x*L1*k,y,-.25+z*L1*k]; ong(np.array([q(0,-.465),q(.45,-.455),q(.8,-.49),q(1,-.56)]),[.018,.016,.013,.001],[.018,.016,.013,.001],6,lambda t,k,q:(VANG*.2+MO) if t<.6 else MO*.6,lambda q:Z)
P=np.array(P); C=np.array(C); U=np.array(U); L=np.array(L); G=np.array(G); F=np.array(F); F=F[np.argsort(F[:,3],kind='stable')]; dac=int((F[:,3]==0).sum())*3; F=F[:,:3]
a=P[F]; nt=np.cross(a[:,1]-a[:,0],a[:,2]-a[:,0]); N=np.zeros_like(P); [np.add.at(N,F[:,k],nt) for k in range(3)]; N/=np.maximum(np.linalg.norm(N,axis=1),1e-12)[:,None]
# mặt ống phải quay ra ngoài
assert len(P)<65536; print('đỉnh',len(P),'tam giác',len(F),'đặc',dac//3,'khung',P.min(0).round(2),P.max(0).round(2))
# bóng khe nướng vào màu bằng tia của Blender
bv=BVHTree.FromPolygons([tuple(p) for p in P],[tuple(int(x) for x in f) for f in F]); D=rng.normal(size=(40,3)); D/=np.linalg.norm(D,axis=1)[:,None]; long_=L>0
khe=np.array([np.mean([bv.ray_cast(Vector(p+(t if l or t@n>0 else -t)*.02),Vector(t if l or t@n>0 else -t),.3)[0] is not None for t in D]) for p,n,l in zip(P,N,long_)]); C=C*(1-.55*np.clip(khe*1.15,0,1))[:,None]
# ---------- xương và nhịp bay trong Blender ----------
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene; ar=bpy.data.armatures.new('x'); A=bpy.data.objects.new('x',ar); sc.collection.objects.link(A); bpy.context.view_layer.objects.active=A; bpy.ops.object.mode_set(mode='EDIT')
for t,c,h,g in XG: e=ar.edit_bones.new(t); e.head=b3(*h); e.tail=b3(*g); e.parent=ar.edit_bones[c] if c else None
bpy.ops.object.mode_set(mode='POSE'); PB=A.pose.bones
def dat(t,rx=0,ry=0,rz=0,loc=None): # góc theo trục web: x ngẩng cúi, y quay ngang, z nghiêng
    b=PB[t]; r=ar.bones[t].matrix_local.to_quaternion(); q=Quaternion((1,0,0),rx)@Quaternion((0,0,1),ry)@Quaternion((0,-1,0),rz); b.rotation_mode='QUATERNION'; b.rotation_quaternion=r.inverted()@q@r
    if loc is not None: b.location=r.inverted()@b3(*loc)
def chup():
    bpy.context.view_layer.update(); o=[]
    for t,_,h,_ in XG: M=PB[t].matrix@ar.bones[t].matrix_local.inverted(); p=M@b3(*h); q=M.to_quaternion(); o.append([p.x,p.z,-p.y,q.x,q.z,-q.y,q.w])
    return o
def bay(f): # một nhịp vỗ: đập xuống xòe rộng, nhấc lên khép khuỷu, đầu cánh trễ sau vai
    w=2*math.pi*f; S=lambda tr:math.cos(w-tr); len_=max(0,-math.sin(w-.35)) # lúc đang nhấc lên
    dat('hips',.05*math.sin(w),loc=(0,-.09*S(-.2),0)); dat('spine',-.03*math.sin(w)); dat('chest',-.05*math.sin(w-.3))
    dat('neck1',.07*S(.4)); dat('neck2',-.03*S(.6)); dat('neck3',.05*S(.9)); dat('head',-.09*S(.6))
    for j in range(1,6): dat(f'tail{j}',.05*S(.9+j*.75)*(1+.3*j),.045*math.sin(w-j*.8))
    for t,s in (('l',1),('r',-1)):
        dat('canh1'+t,.1*math.sin(w),s*.12*len_,s*(.12+.56*S(0))); dat('canh2'+t,0,-s*.3*len_,s*(.02+.3*S(.65)-.22*len_)); dat('canh3'+t,0,s*.3*len_,s*(-.02+.26*S(1.1)-.2*len_)); dat('canh4'+t,-.08*math.sin(w),s*.12*len_,s*(.02+.3*S(1.55)))
K_=[]
for i in range(24): bay(i/24); K_.append(chup())
top=np.argsort(-G,1)[:,:4]; gw=np.take_along_axis(G,top,1); gw/=gw.sum(1)[:,None]; gw=np.round(gw*255); gw[:,0]+=255-gw.sum(1)
srgb=np.clip(C,0,1)**(1/2.2)
for x in W: goi(x+'/linh-phuong',P,N,top,gw,F,dac,[dict(name=t,parent=vt[c] if c else -1,p=h) for t,c,h,_ in XG],dict(bay=[0,24]),K_,L,np.c_[srgb,U])
# ---------- ảnh xem thử ----------
if XEM!='-':
    for ob in list(sc.objects): ob.select_set(False)
    me=bpy.data.meshes.new('p'); me.from_pydata([tuple(b3(*p)) for p in P],[],F.tolist()); ca=me.color_attributes.new('c','FLOAT_COLOR','POINT'); ca.data.foreach_set('color',np.c_[C,np.ones(len(C))].astype('f4').ravel()); o=bpy.data.objects.new('p',me); sc.collection.objects.link(o); me.polygons.foreach_set('use_smooth',[True]*len(F))
    for i,t in enumerate(ten): v=o.vertex_groups.new(name=t); [v.add([int(j)],float(G[j,i]),'REPLACE') for j in np.where(G[:,i]>.004)[0]]
    o.modifiers.new('a','ARMATURE').object=A; mt=bpy.data.materials.new('m'); mt.use_nodes=True; nt=mt.node_tree; bs=next(n for n in nt.nodes if n.type=='BSDF_PRINCIPLED'); vc=nt.nodes.new('ShaderNodeVertexColor'); vc.layer_name='c'; nt.links.new(vc.outputs[0],bs.inputs['Base Color']); nt.links.new(vc.outputs[0],bs.inputs['Emission Color']); bs.inputs['Emission Strength'].default_value=.45; bs.inputs['Roughness'].default_value=.45; me.materials.append(mt)
    w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.05,.06,.1,1); w.node_tree.nodes['Background'].inputs[1].default_value=1.2
    s=bpy.data.objects.new('s',bpy.data.lights.new('s','SUN')); s.data.energy=3.2; s.rotation_euler=(.7,.35,.4); sc.collection.objects.link(s); cam=bpy.data.objects.new('c',bpy.data.cameras.new('c')); sc.collection.objects.link(cam); sc.camera=cam; cam.data.lens=50
    sc.render.engine='CYCLES'; sc.cycles.samples=12; sc.cycles.use_denoising=False; sc.render.resolution_x=640; sc.render.resolution_y=520; sc.view_settings.view_transform='Standard'
    for i,(e,l,f) in enumerate((((3.4,1.0,4.3),(.1,.12,-.85),.2),((7,1.6,-1),(0,.1,-1.1),.12),((0.01,9.6,-1.1),(0,0,-1.15),.3),((1.5,.75,2.3),(0,.22,.5),.0))):
        bay(f); bpy.context.view_layer.update(); cam.location=b3(*e); cam.rotation_euler=(b3(*l)-b3(*e)).to_track_quat('-Z','Y').to_euler(); sc.render.filepath=f'{XEM}{i}.png'; bpy.ops.render.render(write_still=True)
