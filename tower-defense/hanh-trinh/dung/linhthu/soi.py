# <python có bpy> soi.py <khối sói .ply> <web> [web nữa...] : như sutu.py cho sói tuyết, bốn nhịp chạy, đứng, cắn, hú, gói thành linh-soi
import sys,math,numpy as np,bpy; from mathutils import Vector,Quaternion,Matrix; from mathutils.bvhtree import BVHTree; from mathutils.kdtree import KDTree
sys.path.insert(0,__file__.rsplit('/',1)[0]); from goi import goi
PLY,W=sys.argv[1:3]; ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((np.asarray(x,float)-a)/(b-a),0,1))
B=lambda p:np.c_[p[:,0],-p[:,2],p[:,1]]; Yy=lambda p:np.c_[p[:,0],p[:,2],-p[:,1]]; b3=lambda x,y,z:Vector((x,-z,y))
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.wm.ply_import(filepath=PLY); o=bpy.context.selected_objects[0]; me=o.data; sc=bpy.context.scene
def lay(m,k='co'): a=np.empty(len(m.vertices)*3,'f4'); m.vertices.foreach_get(k,a); return a.reshape(-1,3).astype(float)
# tìm hướng thân, xoay mặt về +z, cao 2, chân chạm đất
v=lay(me); q=v[v[:,1]>np.percentile(v[:,1],35)][:,[0,2]]; q=q-q.mean(0); d=np.linalg.eigh(q.T@q)[1][:,1]; d*=np.sign(d@(v[v[:,1]>np.percentile(v[:,1],92)][:,[0,2]].mean(0)-v[:,[0,2]].mean(0)))
v=np.c_[v[:,0]*d[1]-v[:,2]*d[0],v[:,1],v[:,0]*d[0]+v[:,2]*d[1]]; v[:,1]-=v[:,1].min(); v*=2/v[:,1].max(); v[:,0]-=np.median(v[:,0]); v[:,2]-=(v[:,2].min()+v[:,2].max())/2
me.vertices.foreach_set('co',B(v).astype('f4').ravel()); me.update(); bpy.context.view_layer.objects.active=o; o.select_set(True)
goc=lay(me); gn=np.empty(len(me.vertices)*3,'f4'); me.vertex_normals.foreach_get('vector',gn); gn=gn.reshape(-1,3); T=KDTree(len(goc)); [T.insert(p,i) for i,p in enumerate(goc)]; T.balance(); bv=BVHTree.FromObject(o,bpy.context.evaluated_depsgraph_get())
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.separate(type='LOOSE'); bpy.ops.object.mode_set(mode='OBJECT'); L=sorted([x for x in sc.objects if x.type=='MESH'],key=lambda x:-len(x.data.vertices)); o=L[0]; [bpy.data.objects.remove(x) for x in L[1:]]
bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active=o; m=o.modifiers.new('d','DECIMATE'); m.ratio=min(1,14000/len(o.data.polygons)); bpy.ops.object.modifier_apply(modifier='d'); me=o.data; P=lay(me); N=gn[[T.find(p)[1] for p in P]]; w=Yy(P)
# bóng khe: tỉ lệ tia bị chắn quanh từng đỉnh
rng=np.random.default_rng(1); D=rng.normal(size=(56,3)); D/=np.linalg.norm(D,axis=1)[:,None]; khe=np.array([np.mean([bv.ray_cast(Vector(p+n*.012),Vector(t if t@n>0 else -t),.45)[0] is not None for t in D]) for p,n in zip(P,N)]); khe=np.clip(khe*1.5,0,1)
# xương: tên, cha, gốc, ngọn (x, y, z trục web). chân đo từ khối
XG=[('hips',None,(0,1.2,-.58),(0,1.18,-.2)),('spine','hips',(0,1.18,-.2),(0,1.15,.15)),('chest','spine',(0,1.15,.15),(0,1.2,.52)),('neck1','chest',(0,1.2,.52),(.04,1.55,.8)),('head','neck1',(.04,1.55,.8),(.1,1.6,1.25)),('jaw','head',(.08,1.5,.95),(.12,1.42,1.18)),
 ('tail1','hips',(0,1.2,-.7),(0,.93,-.85)),('tail2','tail1',(0,.93,-.85),(0,.66,-.98)),('tail3','tail2',(0,.66,-.98),(0,.4,-1.2))]
def tam(k,y): k=k&(abs(w[:,1]-y)<.05); return (float(np.mean([w[k,0].min(),w[k,0].max()])),y,float(np.mean([w[k,2].min(),w[k,2].max()])))
for t,s in (('l',1),('r',-1)):
    b=w[:,0]*s>.04; f=b&(w[:,2]>.35)&(w[:,1]<.68); h=b&(w[:,2]<-.2)&(w[:,2]>-.8); a=tam(f,.6); c=tam(f,.2); d=tam(h,.5); e=tam(h,.17); x=a[0]
    XG+=[('Fa'+t,'chest',(x*.8,1.05,.55),(x,.7,a[2]-.04)),('Fb'+t,'Fa'+t,(x,.7,a[2]-.04),c),('Fc'+t,'Fb'+t,c,(c[0],.04,c[2]+.2)),
         ('Ha'+t,'hips',(d[0]*.75,1.08,-.45),(d[0],.74,d[2]+.24)),('Hb'+t,'Ha'+t,(d[0],.74,d[2]+.24),(d[0],.5,d[2]-.02)),('Hc'+t,'Hb'+t,(d[0],.5,d[2]-.02),(e[0],.15,e[2]-.04)),('Hd'+t,'Hc'+t,(e[0],.15,e[2]-.04),(e[0],.04,e[2]+.18))]
    print(t,a,c,d,e)
ar=bpy.data.armatures.new('x'); A=bpy.data.objects.new('x',ar); sc.collection.objects.link(A); bpy.context.view_layer.objects.active=A; bpy.ops.object.mode_set(mode='EDIT')
for t,c,h,g in XG: e=ar.edit_bones.new(t); e.head=b3(*h); e.tail=b3(*g); e.parent=ar.edit_bones[c] if c else None
bpy.ops.object.mode_set(mode='OBJECT'); bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); A.select_set(True); bpy.context.view_layer.objects.active=A; bpy.ops.object.parent_set(type='ARMATURE_AUTO')
ten=[x[0] for x in XG]; G=np.zeros((len(P),len(ten))); gi={g.index:ten.index(g.name) for g in o.vertex_groups}
for i,x in enumerate(me.vertices):
    for g in x.groups: G[i,gi[g.group]]=g.weight
print('đỉnh không có trọng số',int((G.sum(1)<.01).sum()))
# hàm dưới và mõm đặt tay: chỉ phần dưới khe miệng mới theo hàm. bờm theo đầu mềm dần xuống ngực
J,H,K=ten.index('jaw'),ten.index('head'),ten.index('neck1'); G/=np.maximum(G.sum(1),1e-6)[:,None]; G[G.sum(1)<.01,ten.index('spine')]=1
jw=ss(.93,1.02,w[:,2])*(1-ss(1.475,1.505,w[:,1]-.06*(w[:,2]-1.1)))*ss(1.36,1.4,w[:,1]); G[:,J]=0; hd=ss(1.42,1.66,w[:,1]+.45*(w[:,2]-.85))*ss(.45,.85,w[:,2]); G*=(1-hd)[:,None]; G[:,H]+=hd; G*=(1-jw)[:,None]; G[:,J]+=jw
# chân trái không ăn chân phải, đuôi không ăn chân
for n,t in enumerate(ten):
    if t[0] in 'FH' and t!='head': G[:,n]*=ss(-.03,.05,w[:,0]*(1 if t[-1]=='l' else -1))*(1 if t[0]=='F' else ss(-.95,-.8,w[:,2]))
G/=np.maximum(G.sum(1),1e-6)[:,None]; G[G.sum(1)<.01,0]=1
top=np.argsort(-G,1)[:,:4]; gw=np.take_along_axis(G,top,1); gw/=gw.sum(1)[:,None]; gw=np.round(gw*255); gw[:,0]+=255-gw.sum(1)
bpy.ops.object.mode_set(mode='POSE'); PB=A.pose.bones; IK=[]
for k,g,n in (('F','c',2),('H','d',3)):
    for t in 'lr':
        E=bpy.data.objects.new('dich',None); E.location=b3(*dict((x[0],x[2]) for x in XG)[k+g+t]); sc.collection.objects.link(E); c=PB[k+chr(ord(g)-1)+t].constraints.new('IK'); c.target=E; c.chain_count=n; IK.append(c)
        r=PB[k+g+t].constraints.new('COPY_ROTATION'); R=bpy.data.objects.new('r',None); R.matrix_world=ar.bones[k+g+t].matrix_local; sc.collection.objects.link(R); r.target=R; IK.append(r)
def dat(t,rx=0,ry=0,rz=0,loc=None):   # góc theo trục web: x ngẩng cúi, y quay ngang, z nghiêng
    b=PB[t]; r=ar.bones[t].matrix_local.to_quaternion(); q=Quaternion((1,0,0),rx)@Quaternion((0,0,1),ry)@Quaternion((0,-1,0),rz); b.rotation_mode='QUATERNION'; b.rotation_quaternion=r.inverted()@q@r
    if loc is not None: b.location=r.inverted()@b3(*loc)
def chup():
    bpy.context.view_layer.update(); F=[]
    for t,_,h,_ in XG: M=PB[t].matrix@ar.bones[t].matrix_local.inverted(); p=M@b3(*h); q=M.to_quaternion(); F.append([p.x,p.z,-p.y,q.x,q.z,-q.y,q.w])
    return F
def moc(t,*M):   # đường cong mượt qua các mốc (giây, giá trị)
    M=list(M); i=max(0,min(len(M)-2,sum(1 for a in M if a[0]<=t)-1)); (a,x),(b,y)=M[i],M[i+1]; return x+(y-x)*float(ss(a,b,t))
# phi nước đại: chân tựa bốn móng lần lượt sau trái, sau phải, trước trái, trước phải. góc âm là đưa chân ra trước
def dinh(K,xa): # vị trí đỉnh theo xương để đo móng chạm đất
    o=np.zeros((len(xa),3)); r=w[xa]
    for n,(p,x) in enumerate(zip([x[2] for x in XG],K)):
        g=(gw[xa]*(top[xa]==n)).sum(1)/255
        if g.max()==0: continue
        q=np.array(x[3:]); v_=r-np.array(p); u=q[:3]; c=2*np.cross(u,v_); o+=g[:,None]*(v_+q[3]*c+np.cross(u,c)+np.array(x[:3]))
    return o
mong=np.where(w[:,1]<.1)[0]
def moc3(f,*M): # vòng kín qua các mốc pha 0..1
    M=sorted(M); M=[(M[-1][0]-1,M[-1][1])]+M+[(M[0][0]+1,M[0][1])]; f%=1
    for (a,x),(b,y) in zip(M,M[1:]):
        if a<=f<=b: return x+(y-x)*float(ss(a,b,f))
def chay(i,y):
    f=i/24; T_=2*math.pi; gap=math.cos(T_*(f-.02)) # 1 lúc co người, -1 lúc duỗi dài
    dat('hips',-.13*math.cos(T_*(f-.12)),loc=(0,y,0)); dat('spine',.15*gap); dat('chest',.12*gap); dat('neck1',.1-.16*gap); dat('head',.02-.1*gap); dat('jaw',.1+.05*gap)
    for j in (1,2,3): dat(f'tail{j}',[.55,.16,.1][j-1]+.14*math.cos(T_*f-j*.8),.06*math.sin(T_*f-j))
    for k,t,p in (('H','l',.02),('H','r',.1),('F','l',.46),('F','r',.56)):
        g=f-p # 0 là lúc móng chạm đất phía trước, .3 là lúc rời đất phía sau
        if k=='H': dat('Ha'+t,moc3(g,(0,-.62),(.3,.55),(.45,.4),(.75,-.72))); dat('Hb'+t,moc3(g,(0,.12),(.12,.2),(.3,-.1),(.52,.95),(.75,.75))); dat('Hc'+t,moc3(g,(0,-.02),(.12,-.25),(.3,.35),(.52,-.7),(.75,-.6))); dat('Hd'+t,moc3(g,(0,.25),(.12,.2),(.3,-.55),(.42,.7),(.75,.55)))
        else: dat('Fa'+t,moc3(g,(0,-.72),(.3,.62),(.48,.3),(.78,-.85))); dat('Fb'+t,moc3(g,(0,.12),(.15,.0),(.3,-.1),(.52,-1.35),(.75,-.7),(.9,.05))); dat('Fc'+t,moc3(g,(0,.3),(.15,0),(.3,-.45),(.42,.9),(.62,1.3),(.85,.5)))
for c in IK: c.influence=0
K_=[]; san=[]
for i in range(24): chay(i,0); san.append(float(dinh(chup(),mong)[:,1].min()))
san=np.array(san); tu=np.array([1. if (i/24)%1<.4 or .46<=(i/24)<.86 else 0. for i in range(24)]); print('móng thấp nhất',san.round(2))
hang=-san; bay=np.array([max(0,math.sin((i/24-.86)/.16*math.pi)) if .86<i/24<1.02 else 0 for i in range(24)]); y=hang+.06*bay; y=np.array([(y[i-1]+2*y[i]+y[(i+1)%24])/4 for i in range(24)]); print('thân',y.round(2))
for i in range(24): chay(i,float(y[i])); K_.append(chup())
for c in IK: c.influence=1
for b in PB: b.rotation_mode='QUATERNION'; b.rotation_quaternion=(1,0,0,0); b.location=(0,0,0)
for i in range(24):
    f=i/24*2*math.pi; s,c=math.sin(f),math.cos(f); dat('hips',loc=(0,-.03+.012*c,0)); dat('spine',.012*s); dat('chest',-.015*s); dat('neck1',.22+.03*s,.03*c); dat('head',-.05+.03*math.sin(f-.6),.05*c); dat('jaw',.08+.05*s)
    for j in (1,2,3): dat(f'tail{j}',.05*math.sin(f-j*.7),.2*math.sin(f-j*.8))
    K_.append(chup())
for i in range(14): # cắn: thu người, chồm tới, giật đầu
    t=i/24; l=moc(t,(0,0),(.12,1),(.24,0),(.6,0)); g=moc(t,(0,0),(.12,0),(.25,1),(.38,.85),(.58,0)); m_=moc(t,(0,.1),(.16,.75),(.25,.7),(.3,-.02),(.42,-.02),(.58,.1)); lac=g*math.sin(t*38)*(t>.28)
    dat('hips',.1*l+.06*g,loc=(0,-.12*l-.06*g,-.16*l+.24*g)); dat('spine',.08*l+.05*g); dat('chest',.1*l+.08*g); dat('neck1',-.2*l+.5*g,.12*lac); dat('head',-.12*l-.42*g,.2*lac,.12*lac); dat('jaw',m_)
    for j in (1,2,3): dat(f'tail{j}',.35*g-.1*l,.12*math.sin(t*14-j))
    K_.append(chup())
for i in range(34): # hú: cúi lấy hơi, ngửa cổ hú dài, hạ xuống
    t=i/24; l=moc(t,(0,0),(.2,1),(.42,0),(1.4,0)); g=moc(t,(0,0),(.18,0),(.45,1),(1.12,1),(1.4,0)); r=g*math.sin(t*30)
    dat('hips',-.1*g+.03*l,loc=(0,-.17*g-.05*l,-.05*g)); dat('spine',-.07*g+.05*l); dat('chest',-.1*g+.08*l); dat('neck1',.35*l-.42*g+.01*r); dat('head',.2*l-.62*g+.015*r); dat("jaw",.08+.62*g+.03*r)
    for j in (1,2,3): dat(f'tail{j}',-.12*g,.1*math.sin(t*4-j*.8))
    K_.append(chup())
me.calc_loop_triangles(); F=np.empty(len(me.loop_triangles)*3,'i4'); me.loop_triangles.foreach_get('vertices',F); F=F.reshape(-1,3)
for x in W: goi(x+'/linh-soi',w,Yy(N),top,gw,F,len(F)*3,[dict(name=t,parent=ten.index(c) if c else -1,p=h) for t,c,h,_ in XG],dict(chay=[0,24],dung=[24,24],can=[48,14],hu=[62,34]),K_,khe)
print(len(P),len(F))
