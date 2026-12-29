# <python có bpy> chieu.py <ảnh xem thử hoặc -> <web> [web nữa...] : dựng vật lớn trong chiêu bằng Blender, nướng bóng khe vào màu, gói thành chieu.json và chieu.bin
# khien khiên băng, trang trăng máu, vanh mặt đồng hồ, rang bánh răng, kimdai và kimngan hai kim, thuong thương sấm, gai tinh thể băng
import sys,math,json,numpy as np,bpy,bmesh; from mathutils import Vector,Matrix,noise; from mathutils.bvhtree import BVHTree
XEM,W=sys.argv[1],sys.argv[2:]; rng=np.random.default_rng(7); pi=math.pi
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(min(1,max(0,(x-a)/(b-a))))
def mau(h): return (np.array([int(h[i:i+2],16) for i in (1,3,5)])/255)**2.2
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene; KHOI={}
def vat(bm=None,data=None,mods=(),mt=None):
    if data is None: data=bpy.data.meshes.new('m'); bm.to_mesh(data); bm.free()
    o=bpy.data.objects.new('o',data); sc.collection.objects.link(o)
    if mt is not None: o.matrix_world=mt
    for k,v in mods:
        m=o.modifiers.new(k,k)
        for a,b in v.items(): setattr(m,a,b)
    bpy.context.view_layer.update(); e=o.evaluated_get(bpy.context.evaluated_depsgraph_get()); me=e.to_mesh(); me.calc_loop_triangles(); M=o.matrix_world
    p=np.array([tuple(M@v.co) for v in me.vertices]); f=np.array([tuple(t.vertices) for t in me.loop_triangles]); e.to_mesh_clear(); bpy.data.objects.remove(o); return p,f
def goi(ten,L,phang=1,khe=.45,manh=.6): # L: danh sách (đỉnh, tam giác, hàm màu(p,n)->(rgb,rực))
    P,N,C=[],[],[]; n0=0; F=[]
    for p,f,mf in L:
        a=p[f]; n=np.cross(a[:,1]-a[:,0],a[:,2]-a[:,0]); s=np.linalg.norm(n,axis=1); f=f[s>1e-10]; a=p[f]; n=n[s>1e-10]/s[s>1e-10][:,None]
        if phang: q=a.reshape(-1,3); m=np.repeat(n,3,0); g=np.arange(len(q)).reshape(-1,3); tam=np.repeat(a.mean(1),3,0)
        else:
            q=p; m=np.zeros_like(p); [np.add.at(m,f[:,k],n) for k in range(3)]; m/=np.maximum(np.linalg.norm(m,axis=1),1e-9)[:,None]; g=f; tam=q
        c=np.array([np.r_[mf(x,y,z)] for x,y,z in zip(q,m,tam)]); P.append(q); N.append(m); C.append(c); F.append(g+n0); n0+=len(q)
    P,N,C,F=map(np.concatenate,(P,N,C,F)); bv=BVHTree.FromPolygons([tuple(x) for x in P],[tuple(map(int,t)) for t in F]); D=rng.normal(size=(36,3)); D/=np.linalg.norm(D,axis=1)[:,None]
    o=np.array([np.mean([bv.ray_cast(Vector(p+n*.012),Vector(t if t@n>0 else -t),khe)[0] is not None for t in D]) for p,n in zip(P,N)]); C[:,:3]*=(1-manh*np.clip(o*1.2,0,1))[:,None]
    if phang: # gộp đỉnh trùng hoàn toàn
        k,i,r=np.unique(np.round(np.c_[P,N,C]*900),axis=0,return_index=True,return_inverse=True); P,N,C=P[i],N[i],C[i]; F=r.ravel()[F]
    KHOI[ten]=(P,N,np.clip(np.c_[np.clip(C[:,:3],0,1)**(1/2.2),C[:,3]],0,1),F); print(ten,len(P),len(F),P.min(0).round(2),P.max(0).round(2))
# ---------- tinh thể băng: lăng trụ sáu cạnh lệch, ngọn vát nhọn ----------
def tinh_the(r,h,m=6,lech=.25,ngon=.3):
    bm=bmesh.new(); a0=rng.uniform(0,6); g=[(1+rng.uniform(-lech,lech)*.8,a0+i/m*2*pi+rng.uniform(-.18,.18)) for i in range(m)]; V=[]
    for y,k in ((0,.72),(h*.22,1),(h*(1-ngon),.84)): V.append([bm.verts.new((math.cos(a)*r*q*k,math.sin(a)*r*q*k,y+(rng.uniform(-.12,.12)*h*ngon if y>h*.5 else 0))) for q,a in g])
    d=bm.verts.new((rng.uniform(-.4,.4)*r,rng.uniform(-.4,.4)*r,h)); b=bm.verts.new((0,0,-.02*h))
    for i in range(m):
        j=(i+1)%m; bm.faces.new((V[0][i],V[0][j],V[1][j],V[1][i])); bm.faces.new((V[1][i],V[1][j],V[2][j],V[2][i])); bm.faces.new((V[2][i],V[2][j],d)); bm.faces.new((V[0][j],V[0][i],b))
    return bm
def huong(p,d,xoay=0): return Matrix.Translation(Vector(p))@Vector(d).to_track_quat('Z','Y').to_matrix().to_4x4()@Matrix.Rotation(xoay,4,'Z')
BD,BV,BS,BT=map(mau,('#0d3f86','#2f8fdc','#a4e2ff','#f2fdff'))
def bang(p0,d,h): # màu tinh thể: gốc thẫm, ngọn sáng
    p0,d=np.array(p0,float),np.array(d,float); d/=np.linalg.norm(d)
    def f(p,n,c): t=np.clip((p-p0)@d/h,0,1); k=BD+(BV-BD)*ss(0,.45,t)+(BS-BV)*ss(.35,.9,t); return np.r_[k*(.85+.3*noise.noise(Vector(c*7))),.12+.5*t**2]
    return f
# ---------- khiên băng: thân góc cạnh nhiều mặt cắt như băng đẽo, sống giữa, khung dày, sừng băng, ngọc lục giác ----------
from mathutils.geometry import delaunay_2d_cdt
VIEN=[(0,-1.3),(.42,-1.0),(.7,-.42),(.76,.35),(.66,.86),(.3,1.0),(0,.86),(-.3,1.0),(-.66,.86),(-.76,.35),(-.7,-.42),(-.42,-1.0)]; L=[]; xz=lambda p:np.c_[p[:,0],p[:,2],-p[:,1]]
def trong(x,y,k=1.):
    c=0; n=len(VIEN)
    for a in range(n):
        (x1,y1),(x2,y2)=[(u*k,v*k) for u,v in (VIEN[a],VIEN[(a+1)%n])]
        if (y1>y)!=(y2>y) and x<(x2-x1)*(y-y1)/(y2-y1)+x1: c^=1
    return c
cong=lambda x:.2-.42*abs(x)-.1*x*x; HAT=[(0,y) for y in (-.95,-.5,-.1,.3,.7)]+[(s*.34,y) for s in (1,-1) for y in (-.72,-.2,.4,.75)]
while len(HAT)<44:
    q=(rng.uniform(-.75,.75),rng.uniform(-1.25,1))
    if trong(*q,.9) and all(math.hypot(q[0]-a,q[1]-b)>.17 for a,b in HAT): HAT.append(q)
Q=[Vector(v) for v in VIEN]+[Vector(q) for q in HAT]; n=len(VIEN); o=delaunay_2d_cdt(Q,[(i,(i+1)%n) for i in range(n)],[],1,1e-5); q3=[(v.x,-(cong(v.x)+(0 if i<n else rng.uniform(-.035,.045))),v.y) for i,v in enumerate(o[0])]
bm=bmesh.new(); V=[bm.verts.new(q) for q in q3]; [bm.faces.new([V[i] for i in t]) for t in o[2]]; bmesh.ops.recalc_face_normals(bm,faces=bm.faces); p,f=vat(bm,mods=[('SOLIDIFY',dict(thickness=.1,offset=0))])
def mkhien(p,n,c): k=.5+.5*noise.noise(Vector(c*9)); return np.r_[(BD*1.2+(BV-BD)*(.25+.75*k)+(BS-BV)*(.5*ss(.35,.95,n[2]*.6+n[1]*.6+.2)*k+.25*ss(-.5,1.1,p[1]))),.06+.12*k]
L.append((xz(p),f,mkhien)); chuyen=lambda q:(q[0],-q[2],q[1])  # web sang trục Blender
def thanh(a,b,r,day,mf): # thanh vát cạnh nối hai điểm
    u,v=Vector(chuyen(a)),Vector(chuyen(b)); d=v-u; bm=bmesh.new(); bmesh.ops.create_cube(bm,size=1); x=d.normalized(); y=Vector((0,-1,0)); z=x.cross(y).normalized(); y=z.cross(x); R=Matrix((x,y,z)).transposed().to_4x4(); q,f=vat(bm,mods=[('BEVEL',dict(width=.2,segments=1))],mt=Matrix.Translation((u+v)/2)@R@Matrix.Diagonal((d.length+r*.5,day,r,1))); L.append((xz(q),f,mf))
khung=lambda p,n,c:np.r_[BV*.7+(BT-BV*.7)*ss(-.2,.95,n[2]*.7+n[1]*.5),.22]
for i in range(n): a,b=VIEN[i],VIEN[(i+1)%n]; thanh((*a,cong(a[0])+.03),(*b,cong(b[0])+.03),.12,.2,khung)
thanh((0,-1.2,cong(0)+.03),(0,-.42,cong(0)+.05),.07,.14,khung); thanh((0,.5,cong(0)+.05),(0,.84,cong(0)+.03),.07,.14,khung)
def xep(p0,d,r,h,**k): p,f=vat(tinh_the(r,h,**k),mt=huong(p0,d,rng.uniform(0,6))); return p,f,bang(p0,d,h)
def them(p0,d,r,h,**k): p,f,_=xep(chuyen(p0),chuyen(d),r,h,**k); L.append((xz(p),f,bang(p0,d,h)))
for s in (1,-1): # sừng băng lớn vươn lên hai vai, mảnh băng nhỏ dần xuống dưới
    for x,y,h,r,dx in ((.62,.86,.78,.1,.42),(.72,.6,.5,.085,.75),(.76,.3,.36,.07,.95),(.73,-.05,.3,.06,1.1),(.68,-.42,.26,.055,1.2),(.5,-.85,.24,.05,1.)): them((s*x,y,cong(x)+.02),(s*dx,1 if y>-.5 else -.35,.08),r,h,ngon=.55)
    for x,y,h,r in ((.42,.97,.5,.08),(.2,.93,.36,.07)): them((s*x,y,cong(x)+.02),(s*x*.5,1,.0),r,h,ngon=.5)
them((0,.84,cong(0)+.03),(0,1,.05),.11,.66,ngon=.55); them((0,-1.24,cong(0)),(0,-1,.0),.08,.36,ngon=.6)
gz=lambda x,y:cong(x)+.13; sang=lambda p,n,c:np.r_[BT*.95,.6]
for R,r in ((.4,.055),(.2,.035)):
    for i in range(6): a,b=[A*pi/3+pi/6 for A in (i,i+1)]; u,v=[(R*math.cos(q),.08+R*math.sin(q)) for q in (a,b)]; thanh((*u,gz(*u)),(*v,gz(*v)),r,r*1.6,sang)
for i in range(6): a=i*pi/3+pi/6; u,v=[(R*math.cos(a),.08+R*math.sin(a)) for R in (.2,.4)]; thanh((*u,gz(*u)),(*v,gz(*v)),.03,.05,sang)
bm=bmesh.new(); bmesh.ops.create_icosphere(bm,subdivisions=1,radius=1); q,f=vat(bm,mt=Matrix.Translation(chuyen((0,.08,.35)))@Matrix.Diagonal((.13,.1,.15,1))); L.append((xz(q),f,lambda p,n,c:np.r_[BT,1.]))
goi('khien',L)
# ---------- cụm tinh thể mọc từ đất, cao 1 ----------
L=[]; them((0,0,0),(0,1,0),.17,1,ngon=.34)
for i in range(4): a=i*1.7+.4; them((math.cos(a)*.1,0,math.sin(a)*.1),(math.cos(a)*.55,1,math.sin(a)*.55),.09,.34+.12*i%.3,ngon=.4)
goi('gai',L)
# ---------- trăng máu: hố va chạm, biển tối, tia bắn quanh hố ----------
bm=bmesh.new(); bmesh.ops.create_icosphere(bm,subdivisions=6,radius=1); HO=[]
while len(HO)<30:
    d=Vector(rng.normal(size=3)).normalized(); r=.1+.24*rng.random()**2.6
    if all(d.angle(e)>(r+q)*.62 for e,q in HO): HO.append((d,r))
D_=np.array([tuple(d) for d,_ in HO]); R_=np.array([r for _,r in HO])
def trang(d):
    a=np.arccos(np.clip(D_@d,-1,1))/R_; h=0.; s=0.; v=Vector(d)
    for i in np.where(a<4)[0]:
        x=a[i]; r=R_[i]
        if x<1: h+=r*(-.24+.3*x**2.4)*(1 if r<.12 else .75); s-=.32*(1-x**3)
        elif x<1.7: h+=r*.06*(1-(x-1)/.7)**2
        if .82<x<1.35: s+=.42*(1-abs(x-1.05)/.32) if abs(x-1.05)<.32 else 0
        if r>.075 and x<4: s+=.2*(1-x/4)*max(0,noise.noise(Vector((i*3.,math.atan2(*(np.cross(D_[i],d)[:2]))*5,0))))*2
    bien=noise.fractal(v*1.25+Vector((3,1,7)),1,2,4); h+=.008*noise.fractal(v*4,1,2,5)-.012*ss(0,.35,bien); return h,s,bien
for v in bm.verts: d=np.array(v.co); h,s,b=trang(d); v.co=v.co*(1+h)
q,f=vat(bm); MT,MS,MX=mau('#3a0407'),mau('#d8301c'),mau('#ffb890')
def mtrang(p,n,c): d=p/np.linalg.norm(p); _,s,b=trang(d); k=MS*(1-.75*ss(-.05,.4,b))+MT*ss(-.05,.4,b)*.8; k=k*(1+.55*min(0,s))+(MX-k)*max(0,min(.75,s))*.7; return np.r_[k*(.85+.25*noise.noise(Vector(d*9))),max(0,min(1,s))*.5]
goi('trang',[(q,f,mtrang)],phang=0,khe=.18,manh=.8)
# ---------- đồng hồ thời gian: vành vàng chạm nổi, số La Mã đúc, bánh răng, kim lộng ----------
V1,V2,V3,TIM=map(mau,('#7a4208','#e8a02c','#fff0b0','#b48cff')); nam=lambda p:np.c_[p[:,0],p[:,2],-p[:,1]] # Blender z lên thành web y lên
vang=lambda p,n,c:np.r_[V1+(V2-V1)*ss(-.6,.7,n[1])+(V3-V2)*ss(.55,1,n[1])*.45,.12]
def tron(R,r,z,cao,n=96,b=.25):
    bm=bmesh.new(); pr=[(R-r,-cao),(R-r,cao*(1-b)),(R-r*(1-b),cao),(R+r*(1-b),cao),(R+r,cao*(1-b)),(R+r,-cao)]; V=[[bm.verts.new((math.cos(i/n*2*pi)*x,math.sin(i/n*2*pi)*x,z+y)) for x,y in pr] for i in range(n)]
    for i in range(n):
        for k in range(6): bm.faces.new((V[i][k],V[(i+1)%n][k],V[(i+1)%n][(k+1)%6],V[i][(k+1)%6]))
    return vat(bm)
def hopd(x,y,z,a,b,c,go,bv=.25):
    bm=bmesh.new(); bmesh.ops.create_cube(bm,size=1); bmesh.ops.scale(bm,vec=(a,b,c),verts=bm.verts); return vat(bm,mods=[('BEVEL',dict(width=min(a,b,c)*bv,segments=1))],mt=Matrix.Rotation(go,4,'Z')@Matrix.Translation((x,y,z)))
L=[]
def D(m,mf=vang): L.append((nam(m[0]),m[1],mf))
for R,r,cao in ((.965,.035,.045),(.9,.012,.03),(.64,.018,.035)): D(tron(R,r,0,cao))
D(tron(.77,.115,-.012,.012,b=.1),lambda p,n,c:np.r_[mau('#1c0f3c')+TIM*.12*max(0,noise.noise(Vector(p*6))),.1])
for i in range(60): D(hopd(0,.925,.02,.007 if i%5 else .02,.03 if i%5 else .045,.02,i*pi/30))
for i,t in enumerate('XII I II III IIII V VI VII VIII IX X XI'.split()):
    c=bpy.data.curves.new('t','FONT'); c.body=t; c.size=.19 if len(t)<4 else .15; c.extrude=.02; c.bevel_depth=.004; c.bevel_resolution=0; c.resolution_u=2; c.offset=.006; c.align_x='CENTER'; c.align_y='CENTER'; D(vat(data=c,mt=Matrix.Rotation(-i*pi/6,4,'Z')@Matrix.Translation((0,.77,.02))),lambda p,n,c:np.r_[V3*(.6+.4*max(0,n[1])),.55])
for i in range(12): # nan hoa cong nối vành trong
    for s in (1,-1):
        for k in range(5): a0,a1=[i*pi/6+s*.23*math.sin(x/5*pi*.5) for x in (k,k+1)]; r0,r1=.36+.052*k,.36+.052*(k+1); u,v=Vector((math.cos(a0)*r0,math.sin(a0)*r0,0)),Vector((math.cos(a1)*r1,math.sin(a1)*r1,0)); d=v-u; bm=bmesh.new(); bmesh.ops.create_cube(bm,size=1); D(vat(bm,mt=Matrix.Translation((u+v)/2)@d.to_track_quat('X','Z').to_matrix().to_4x4()@Matrix.Diagonal((d.length*1.1,.014,.022,1))))
D(tron(.35,.014,0,.026,n=60)); goi('vanh',L,khe=.12)
def rang(R,m,nan): # bánh răng thật: răng vát, lòng khoét, nan hoa
    bm=bmesh.new(); pts=[]
    for i in range(m):
        for x,k in ((-.32,.86),(-.17,1),(.17,1),(.32,.86)): a=(i+x)/m*2*pi; pts.append((math.cos(a)*R*k,math.sin(a)*R*k))
    n=len(pts); T=[bm.verts.new((*q,.02)) for q in pts]; B=[bm.verts.new((*q,-.02)) for q in pts]; ti=[bm.verts.new((q[0]/math.hypot(*q)*R*.66,q[1]/math.hypot(*q)*R*.66,.02)) for q in pts]; bi=[bm.verts.new((v.co.x,v.co.y,-.02)) for v in ti]
    for i in range(n): j=(i+1)%n; bm.faces.new((T[i],T[j],ti[j],ti[i])[::-1]); bm.faces.new((B[i],B[j],bi[j],bi[i])); bm.faces.new((B[i],B[j],T[j],T[i])); bm.faces.new((ti[i],ti[j],bi[j],bi[i]))
    D(vat(bm)); D(tron(R*.18,R*.07,0,.035,n=24))
    for i in range(nan): D(hopd(R*.45,0,0,R*.5,R*.1,.028,i/nan*2*pi))
L=[]; rang(.31,20,6); goi('rang',L,khe=.1)
def kim(ten,dai,w): # kim lộng: lưỡi lá rỗng giữa, mũi nhọn, vòng tròn
    global L
    L=[]; bm=bmesh.new(); O=[(0,dai),(w*.35,dai*.86),(w*.25,dai*.8),(w,dai*.55),(w*.8,dai*.4),(w*.3,dai*.24),(w*.3,-.1)]; I=[(0,dai*.72),(0,dai*.72),(w*.03,dai*.7),(w*.6,dai*.54),(w*.45,dai*.42),(0,dai*.32),(0,dai*.31)]
    for s in (1,-1):
        A=[[bm.verts.new((s*x,y,z)) for x,y in Q] for z in (.024,-.012) for Q in (O,I)]
        for i in range(6):
            for a,b in ((A[0],A[1]),(A[3],A[2]),(A[2],A[0]),(A[1],A[3])):
                try: bm.faces.new((a[i],a[i+1],b[i+1],b[i])[::s])
                except ValueError: pass
    bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=1e-4); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); m=lambda p,n,c:np.r_[V2+(V3-V2)*max(0,n[1]),.5]; D(vat(bm),m); D(tron(.05,.022,.0,.03,n=20),m); goi(ten,L,khe=.06)
kim('kimdai',.86,.085); kim('kimngan',.56,.1)
# ---------- thương sấm: mũi chĩa xuống, thân bọc tia chớp gãy khúc, vòng vàng ----------
L=[]; TT,TD=mau('#f6eaff'),mau('#4a1ca0'); W3=lambda p:np.c_[p[:,0],p[:,2],-p[:,1]]
def D2(m,mf): L.append((W3(m[0]),m[1],mf))
def luoi(pts,day,mf,go=0): # tấm gãy khúc vát cạnh: pts [(x,y)] bao kín theo chiều ngược kim
    bm=bmesh.new(); V=[bm.verts.new((x,0,y)) for x,y in pts]; g=[bm.edges.new((V[i],V[(i+1)%len(V)])) for i in range(len(V))]; bmesh.ops.triangle_fill(bm,use_beauty=True,edges=g); D2(vat(bm,mods=[('SOLIDIFY',dict(thickness=day,offset=0)),('BEVEL',dict(width=day*.3,segments=1))],mt=Matrix.Rotation(go,4,'Z')),mf)
sam=lambda p,n,c:np.r_[TIM*.8+(TT-TIM)*(.5+.5*noise.noise(Vector(c*4))),.75]
for g in (0,pi/2): luoi([(0,0),(.2,.62),(.34,1.0),(.17,.94),(.12,1.3),(-.12,1.3),(-.17,.94),(-.34,1.0),(-.2,.62)],.07,lambda p,n,c:np.r_[TD+(TT-TD)*ss(0,1,abs(n[0])+abs(n[2])*.6)*(1-ss(.5,1.3,p[1])*.4),.35+.5*(1-ss(0,1.2,p[1]))],g)
for g in range(3): luoi([(.05,1.2),(.17,1.75),(.08,1.72),(.2,2.35),(.1,2.3),(.19,2.95),(.09,2.9),(.13,3.7),(0,3.05),(.03,3.0),(-.05,2.4),(.03,2.45),(-.04,1.8),(.02,1.84),(-.04,1.2)],.05,sam,g*2*pi/3)
for y,R in ((1.3,.12),(1.42,.09),(2.6,.13)): D2((tron(R,.035,y,.04,n=20)),lambda p,n,c:np.r_[V2*(.7+.3*abs(n[1])),.15])
for i in range(4): a=i*pi/2+pi/4; luoi([(.1,1.32),(.42,1.72),(.3,1.68),(.36,2.05),(.12,1.55)],.05,sam,a)
goi('thuong',L,khe=.15)
# ---------- gói ----------
o=b''; J={}
for ten,(P,N,C,F) in KHOI.items():
    lo,hi=P.min(0),P.max(0); assert len(P)<65536; I={}
    for k,a,t in (('p',(P-lo)/(hi-lo)*65535,'<u2'),('f',F,'<u2'),('n',np.c_[N*127,np.zeros(len(N))],'i1'),('c',C*255,'u1')): a=np.round(a).astype(t).ravel(); o+=b'\0'*(-len(o)%4); I[k]=[len(o),int(a.size)]; o+=a.tobytes()
    J[ten]=dict(info=I,lo=lo.round(5).tolist(),hi=hi.round(5).tolist())
for x in W: json.dump(J,open(x+'/chieu.json','w'),separators=(',',':')); open(x+'/chieu.bin','wb').write(o)
print('chieu',len(o))
# ---------- ảnh xem thử ----------
if XEM!='-':
    mt=bpy.data.materials.new('m'); mt.use_nodes=True; nt=mt.node_tree; bs=next(n for n in nt.nodes if n.type=='BSDF_PRINCIPLED'); vc=nt.nodes.new('ShaderNodeVertexColor'); vc.layer_name='c'; nt.links.new(vc.outputs[0],bs.inputs['Base Color']); nt.links.new(vc.outputs[0],bs.inputs['Emission Color']); ml=nt.nodes.new('ShaderNodeMath'); ml.operation='MULTIPLY'; ml.inputs[1].default_value=1.4; nt.links.new(vc.outputs[1],ml.inputs[0]); nt.links.new(ml.outputs[0],bs.inputs['Emission Strength']); bs.inputs['Roughness'].default_value=.3; bs.inputs['Metallic'].default_value=.25
    w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.12,.14,.2,1); s=bpy.data.objects.new('s',bpy.data.lights.new('s','SUN')); s.data.energy=3.5; s.rotation_euler=(.8,.3,.5); sc.collection.objects.link(s); cam=bpy.data.objects.new('c',bpy.data.cameras.new('c')); sc.collection.objects.link(cam); sc.camera=cam
    sc.render.engine='CYCLES'; sc.cycles.samples=16; sc.cycles.use_denoising=False; sc.render.resolution_x=sc.render.resolution_y=520; sc.view_settings.view_transform='Standard'; b3=lambda v:Vector((v[0],-v[2],v[1]))
    for i,(ds,e,l) in enumerate(((['khien'],(1.6,.9,4.4),(0,.15,0)),(['trang'],(0,.3,3.6),(0,0,0)),(['vanh','rang','kimdai','kimngan'],(0,3.1,1.7),(0,0,.05)),(['thuong'],(2,3,7.4),(0,1.85,0)),(['gai'],(1,1.2,2.4),(0,.45,0)))):
        O=[]
        for t in ds:
            P,N,C,F=KHOI[t]; me=bpy.data.meshes.new(t); me.from_pydata([tuple(b3(p)) for p in P],[],F.tolist()); ca=me.color_attributes.new('c','FLOAT_COLOR','POINT'); ca.data.foreach_set('color',np.c_[C[:,:3]**2.2,C[:,3]].astype('f4').ravel()); me.materials.append(mt); me.polygons.foreach_set('use_smooth',[t=='trang']*len(F)); ob=bpy.data.objects.new(t,me); sc.collection.objects.link(ob); O.append(ob)
            if t=='kimngan': ob.rotation_euler=(0,0,1.9); ob.location=(0,0,.03)
        cam.location=b3(e); cam.rotation_euler=(b3(l)-b3(e)).to_track_quat('-Z','Y').to_euler(); sc.render.filepath=f'{XEM}{i}.png'; bpy.ops.render.render(write_still=True); [bpy.data.objects.remove(x) for x in O]
