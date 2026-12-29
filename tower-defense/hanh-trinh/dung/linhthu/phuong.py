# <python có bpy> phuong.py <ảnh xem thử hoặc -> <web> [web nữa...] : dựng phượng hoàng trong Blender, từng chiếc lông một, gắn xương, cho vỗ cánh rồi gói thành linh-phuong
# trục web: x sang ngang, y lên trên, z về phía đầu. sải cánh chừng 4, thân và đuôi dài chừng 5
import sys,math,numpy as np,bpy; from mathutils import Vector,Quaternion; from mathutils.bvhtree import BVHTree
sys.path.insert(0,__file__.rsplit('/',1)[0]); from goi import goi
XEM,W=sys.argv[1],sys.argv[2:]; b3=lambda x,y,z:Vector((x,-z,y)); A_=lambda *a:np.array(a,float); don=lambda v:v/max(np.linalg.norm(v),1e-9)
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((np.asarray(x,float)-a)/(b-a),0,1)); rng=np.random.default_rng(4)
def mau(h): h=h.lstrip('#'); return (np.array([int(h[i:i+2],16) for i in (0,2,4)])/255)**2.2
DO,CAM,VANG,TRANG,SAM,NGOC,LAM=map(mau,('#b3130a','#f0520c','#ffab1c','#ffe9a0','#5a0808','#12c8b0','#0b3f8c'))
def dai(t,*M): # dải màu qua các mốc
    for (a,x),(b,y) in zip(M,M[1:]):
        if t<=b: return x+(y-x)*float(ss(a,b,t))
    return M[-1][1]
# xương: tên, cha, gốc, ngọn
XG=[('hips',None,(0,0,-.42),(0,0,-.12)),('spine','hips',(0,0,-.12),(0,.0,.12)),('chest','spine',(0,.0,.12),(0,.05,.42)),
 ('neck1','chest',(0,.05,.42),(0,.2,.62)),('neck2','neck1',(0,.2,.62),(0,.42,.76)),('neck3','neck2',(0,.42,.76),(0,.6,.93)),('head','neck3',(0,.6,.93),(0,.6,1.25)),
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
        t=don(D[min(i+1,n-1)]-D[max(i-1,0)]); r=don(np.cross(A_(0,1,0) if abs(t[1])<.95 else A_(0,0,-1),t)); u=np.cross(t,r)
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
# thân thon, cổ cong chữ S như hạc, đầu nhỏ
T_=muot([(0,.02,-.62,.035,.03),(0,.01,-.42,.1,.09),(0,-.01,-.12,.165,.15),(0,.0,.14,.185,.175),(0,.05,.38,.135,.14),(0,.17,.56,.082,.088),(0,.33,.67,.06,.064),(0,.48,.77,.056,.06),(0,.585,.9,.066,.066),(0,.605,1.0,.07,.066),(0,.59,1.09,.05,.05),(0,.575,1.13,.03,.034)],30)
maut=lambda t,s,q:dai(float((q[2]+.6)/1.7),(0,DO),(.35,CAM*.8),(.62,DO*1.1),(.85,CAM),(1,VANG))*(.75+.25*s)+VANG*.35*max(0,-s)
ong(T_[:,:3],T_[:,3],T_[:,4],14,maut,lambda q:than_g(q[2]+(q[1]-.05)*.25 if q[2]>.4 else q[2]))
dau=lambda q:np.eye(len(ten))[vt['head']]
# mỏ đại bàng: khoằm, nhọn. mỏ dưới ngắn hơn
B_=muot([(0,.6,1.09,.036,.036),(0,.603,1.14,.031,.036),(0,.59,1.195,.022,.027),(0,.55,1.235,.012,.015),(0,.505,1.238,.002,.002)],11); ong(B_[:,:3],B_[:,3],B_[:,4],8,lambda t,s,q:VANG*(1-.55*t)*(.8+.2*s),dau)
B_=muot([(0,.562,1.09,.026,.014),(0,.555,1.13,.02,.013),(0,.545,1.175,.004,.004)],6); ong(B_[:,:3],B_[:,3],B_[:,4],6,lambda t,s,q:VANG*.6,dau)
for s in (1,-1): # mắt rực, gờ mày sắc
    ong(np.array([[s*(.05+.017*math.sin(a)),.618,1.05+.017*math.cos(a)*-1] for a in np.linspace(.05,3.09,6)]),[.003,.012,.016,.016,.012,.003],[.003,.012,.016,.016,.012,.003],6,lambda t,k,q:TRANG*2.2,dau)
    ong(np.array([[s*.045,.632,1.1],[s*.062,.645,1.05],[s*.066,.655,.98],[s*.058,.675,.88]]),[.004,.011,.012,.002],[.004,.01,.011,.002],5,lambda t,k,q:VANG,dau)
# ---------- lông ----------
def long(goc,huong,up,dai_,rong,g,mauf,cong=0.,be=0.,n=7,hinh=None,vong=.12,xoan=0.,cot=3):
    huong=don(huong); up=don(up-huong*(up@huong)); ng=np.cross(huong,up); hinh=hinh or (lambda t:(math.sin(math.pi*min(1,t*.86+.09))**.7)*(1-.35*t)); p,c,u,l,gg,f=[],[],[],[],[],[]; tam=goc.copy(); d=huong.copy(); vet=.45 if cot==3 else .3; buoc=dai_/(n-1)
    for i in range(n):
        t=i/(n-1); w=rong*hinh(t) if i<n-1 else .002; tl=xoan*t; e1=ng*math.cos(tl)+up*math.sin(tl); e2=up*math.cos(tl)-ng*math.sin(tl)
        for k in np.linspace(-1,1,cot): p.append(tam+e1*w*k+e2*w*vong*(1-abs(k))-d*k*k*w*vet); c.append(mauf(t,abs(k))); u.append((k+1)/2); l.append(t); gg.append(g(p[-1],t))
        d=don(d-up*cong/(n-1)+ng*be/(n-1)); tam=tam+d*buoc
    for i in range(n-1):
        for k in range(cot-1): a=i*cot+k; f+=[[a,a+cot,a+cot+1],[a,a+cot+1,a+1]]
    them(p,f,c,u,l,gg,1)
# lông vảy phủ ngực, lưng, cổ
D=T_[:,:3]
for i in np.linspace(2,27,24):
    j=int(i); t=don(D[j+1]-D[j-1]); r=A_(1,0,0); u=np.cross(t,r); c0=D[j]; rx,ry=T_[j,3],T_[j,4]; m=max(8,int(rx*80)); co_=j>16
    for k in range(m):
        a=(k+(int(round((i-2)*23/25))%2)*.5)/m*2*math.pi; no=don(r*math.cos(a)/rx+u*math.sin(a)/ry); q=c0+r*math.cos(a)*rx*.97+u*math.sin(a)*ry*.97; z=float((q[2]+.6)/1.7); k0=rng.uniform(.8,1.12)
        long(q,-t+no*.24,no,.17 if co_ else .24,.036 if co_ else .062,lambda p,t_,w=than_g(q[2]+(q[1]-.05)*.25 if q[2]>.4 else q[2]):w,lambda t_,e,z=z,k0=k0:(dai(z,(0,DO),(.4,CAM),(.65,DO*1.2),(.9,CAM*1.1))*(1-t_)+VANG*t_**2*.95+CAM*t_*(1-t_))*k0*(1-.2*e),cong=.5,n=4)
# mào: bảy sợi dài vuốt ngược ra sau, đầu sợi hình giọt lửa
giot=lambda t:.16+.2*(1-t)+.95*float(ss(.5,.76,t)*(1-ss(.76,1,t)))
for k in range(7):
    a=(k-3)/3; h=1-abs(a)
    long(A_(a*.035,.655+h*.012,1.0-abs(a)*.03),A_(a*.8,.5+h*.75,-1),A_(a*.5,1,.6),.42+h*.3,.05,lambda p,t:dau(p),lambda t,e:dai(t,(0,DO),(.5,CAM),(.8,VANG),(1,TRANG))*(1.15-.2*e),cong=.55+.35*h,be=-a*.3,n=15,hinh=giot)
# ---------- cánh ----------
def canh_g(s):
    t='l' if s>0 else 'r'; ks=['chest']+[f'canh{i}{t}' for i in (1,2,3,4)]
    def g(x,mem=.13):
        w=np.zeros(len(ten)); r=1.
        for i,x0 in ((4,1.62),(3,CO[0]),(2,KHU[0]),(1,.17)): k=float(ss(-mem,mem,x-x0)) if i>1 else float(ss(-.06,.06,x-x0)); w[vt[ks[i]]]=r*k; r*=1-k
        w[vt['chest']]=r; return w
    return g
mc=lambda k0,a=DO,b=CAM,c=VANG:lambda t,e:dai(t,(0,a),(.42,a*.45+b*.55),(.72,b),(1,c*1.1))*k0*(1-.16*e)
for s in (1,-1):
    g=canh_g(s); M=A_(s,1,1); tay=muot([VAI*[.6,1,1],VAI,KHU,CO,TAY,A_(1.62,.22,.31)],15); r=np.interp(np.linspace(0,1,15),[0,.2,.5,.75,1],[.07,.085,.058,.045,.015])
    ong((tay*M)[::s] if 1 else 0,(r*.8)[::s],(r*.6)[::s],8,lambda t,k,q:DO*(.75+.25*k),lambda q:g(abs(q[0])))
    def dat_long(x,z0,y,go,L_,w,mf,cong,be=0,n=7,up=(0,1,0),h=None): # go: góc lệch khỏi hướng về đuôi, tính ra phía đầu cánh
        q=A_(x,y,z0)*M; hu=A_(math.sin(go)*s,-.03,-math.cos(go)); goc_x=x
        long(q,hu,A_(up[0]*s,up[1],up[2]),L_,w,lambda p,t,gx=goc_x,go=go:g(gx+(abs(p[0])-gx)*.55),mf,cong=cong,be=be*s,n=n,hinh=h)
    tr=lambda x:(np.interp(x,tay[:,0],tay[:,2]),np.interp(x,tay[:,0],tay[:,1]))
    nhon=lambda t:min(1,t*5+.35)*(1-float(ss(.55,1,t))**1.5)
    for i in range(12): # lông cánh sơ cấp xòe như ngón tay
        k=i/11; x=1.06+.56*k**.9; z,y=tr(x); dat_long(x,z-.01,y-.012*(1-k)-.004*(i%2),.34+1.12*k**1.1,1.34-.12*abs(k-.5)-.42*k**3,.066,mc(rng.uniform(.92,1.08)),-.32,be=.3-.3*k,n=9,h=nhon)
    for i in range(14): # thứ cấp
        k=i/13; x=.2+.86*k; z,y=tr(x); dat_long(x,z-.02,y-.02-.004*(i%2),.02+.38*k,.78+.42*k**1.5,.078,mc(rng.uniform(.9,1.05)),-.12,be=.12,n=7)
    for hang,(L1,w,dy,sl,mm) in enumerate(((.5,.058,.012,20,(SAM*.6+DO*.4,DO,CAM*1.1)),(.31,.05,.03,24,(DO,CAM,VANG)),(.17,.036,.046,26,(CAM,VANG,VANG)))): # ba lớp lông phủ
        for i in range(sl):
            k=(i+.5*(hang%2))/(sl-1); x=.17+min(1,k)*1.43; z,y=tr(x); dat_long(x,z+.015*hang,y+dy,.05+.95*max(0,k-.15)**1.5*(1-.12*hang),L1*(1+.25*math.sin(k*3.1)),w,mc(rng.uniform(.9,1.1),*mm),.12,n=5 if hang<2 else 4)
    for i in range(30): # lông tơ ôm mép trước cánh, che kín xương
        for v_,(dy,dz,up_) in enumerate(((.034,.035,(0,1,.35)),(.012,.06,(0,.35,1)),(-.035,.03,(0,-1,.4)))):
            x=.12+(i+.33*v_)/29.7*1.5; z,y=tr(x); k=.75+.45*(1-x/1.7); dat_long(x,z+dz*k,y+dy*k,.25+.75*max(0,x-.9),.17,.034,mc(rng.uniform(.9,1.1),DO,CAM,VANG),.35,n=4,up=up_)
# ---------- đuôi: bảy dải thật dài có mắt ngọc, thêm lông gốc ngắn xòe quạt ----------
def mat(t): return max((.5-.22*t)*(.45+.75*(1-(t*8)%1)) if t<.77 else .2,float(ss(.74,.86,t))*math.sqrt(max(0,1-((t-.885)/.118)**2))*1.0)
def mau_mat(t,e):
    r=math.hypot((t-.885)/.1,e*1.02)
    if t>.77: return dai(min(r,1.3),(0,LAM*1.4),(.32,NGOC*1.3),(.52,TRANG),(.8,VANG),(1.05,CAM),(1.3,DO))
    return dai(t,(0,DO),(.4,CAM),(.77,VANG))*(1-.15*e)
for i in range(7):
    a=(i-3)/3; L_=3.35-.9*abs(a)**1.5
    long(A_(a*.05,.03-.02*abs(a),-.5),A_(a*.34,.06,-1),A_(0,1,0),L_,.17,lambda p,t:duoi_g(p[2]),mau_mat,cong=.12-.22*(1-abs(a)),be=a*(.18-.75*(i%2)*.4),n=49,cot=5,hinh=mat,vong=.08,xoan=a*.35)
for s in (1,-1): # hai dải lụa xoắn ngoài cùng
    long(A_(s*.05,.0,-.48),A_(s*.62,.0,-1),A_(0,1,0),2.5,.05,lambda p,t:duoi_g(p[2]),lambda t,e:dai(t,(0,DO),(.5,CAM),(1,TRANG)),cong=-.35,be=-s*1.05,n=22,hinh=lambda t:.4+.6*math.sin(t*3.1),xoan=s*2.2)
for i in range(13):
    a=(i-6)/6; long(A_(a*.07,.045-.02*abs(a),-.42),A_(a*.62,.05,-1),A_(0,1,0),.85-.3*abs(a),.075,lambda p,t:duoi_g(p[2]),mc(1,SAM*.5+DO*.5,DO*1.1,VANG),cong=-.1,n=7)
for s in (1,-1): # chân co dưới bụng, vuốt vàng
    ong(np.array([[s*.07,-.12,-.05],[s*.08,-.2,-.2],[s*.08,-.19,-.42]]),[.05,.03,.014],[.05,.03,.014],6,lambda t,k,q:CAM if t<.5 else VANG,lambda q:np.eye(len(ten))[0])
    for d in (-1,0,1): ong(np.array([[s*.08,-.19,-.41],[s*.08+d*.03,-.2,-.49],[s*.08+d*.045,-.235,-.55]]),[.011,.01,.001],[.011,.01,.001],4,lambda t,k,q:VANG*.8,lambda q:np.eye(len(ten))[0])
P=np.array(P); C=np.array(C); U=np.array(U); L=np.array(L); G=np.array(G); F=np.array(F); F=F[np.argsort(F[:,3],kind='stable')]; dac=int((F[:,3]==0).sum())*3; F=F[:,:3]
a=P[F]; nt=np.cross(a[:,1]-a[:,0],a[:,2]-a[:,0]); N=np.zeros_like(P); [np.add.at(N,F[:,k],nt) for k in range(3)]; N/=np.maximum(np.linalg.norm(N,axis=1),1e-12)[:,None]
# mặt ống phải quay ra ngoài
print('đỉnh',len(P),'tam giác',len(F),'đặc',dac//3,'khung',P.min(0).round(2),P.max(0).round(2))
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
    for i,(e,l,f) in enumerate(((( 3.9,2.9,4.4),(0,.1,-.95),.0),((7,1.6,-1),(0,.1,-1.1),.12),((0.01,9.6,-1.1),(0,0,-1.15),.3),((1.5,1.15,2.5),(0,.4,.7),.5))):
        bay(f); bpy.context.view_layer.update(); cam.location=b3(*e); cam.rotation_euler=(b3(*l)-b3(*e)).to_track_quat('-Z','Y').to_euler(); sc.render.filepath=f'{XEM}{i}.png'; bpy.ops.render.render(write_still=True)
