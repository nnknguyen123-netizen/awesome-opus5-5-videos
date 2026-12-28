# <python có bpy> sutu.py <khối sư tử .ply> <web> : bằng Blender giảm lưới, nướng bóng khe, gắn xương, diễn cảnh đứng gác và cảnh gầm, rồi gói thành linh-sutu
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
bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active=o; m=o.modifiers.new('d','DECIMATE'); m.ratio=min(1,24000/len(o.data.polygons)); bpy.ops.object.modifier_apply(modifier='d'); me=o.data; P=lay(me); N=gn[[T.find(p)[1] for p in P]]; w=Yy(P)
# bóng khe: tỉ lệ tia bị chắn quanh từng đỉnh
rng=np.random.default_rng(1); D=rng.normal(size=(56,3)); D/=np.linalg.norm(D,axis=1)[:,None]; khe=np.array([np.mean([bv.ray_cast(Vector(p+n*.012),Vector(t if t@n>0 else -t),.45)[0] is not None for t in D]) for p,n in zip(P,N)]); khe=np.clip(khe*1.5,0,1)
# xương: tên, cha, gốc, ngọn (x, y, z trục web)
XG=[('hips',None,(-.05,1.05,-.6),(-.05,1.05,-.15)),('spine','hips',(-.05,1.05,-.15),(-.05,1.05,.35)),('chest','spine',(-.05,1.05,.35),(-.05,1.2,.62)),('neck1','chest',(-.05,1.2,.62),(-.05,1.55,.85)),('head','neck1',(-.05,1.55,.85),(0,1.68,1.4)),('jaw','head',(0,1.52,1.08),(.02,1.38,1.32)),
 ('tail1','hips',(0,1.12,-.78),(0,.9,-1)),('tail2','tail1',(0,.9,-1),(0,.68,-1.2)),('tail3','tail2',(0,.68,-1.2),(0,.6,-1.42))]
def chan(ten,dk):   # tâm chân ở từng độ cao, đo từ khối
    r=[]
    for y in (.72,.42,.14,.04):
        k=dk&(abs(w[:,1]-y)<.05); r.append((w[k,0].mean(),y,w[k,2].mean()))
    return r
for t,s in (('l',1),('r',-1)):
    for k,c in (('F',w[:,2]>.35),('H',w[:,2]<-.3)):
        a=chan(k,c&((w[:,0]+.05)*s>0)&(w[:,1]<.8)&(w[:,2]>-1.02)); XG+=[(k+'a'+t,'chest' if k=='F' else 'hips',(a[0][0]*.8,.95,.6 if k=='F' else -.58),a[1]),(k+'b'+t,k+'a'+t,a[1],a[2]),(k+'c'+t,k+'b'+t,a[2],(a[3][0],.05,a[2][2]+.16))]
ar=bpy.data.armatures.new('x'); A=bpy.data.objects.new('x',ar); sc.collection.objects.link(A); bpy.context.view_layer.objects.active=A; bpy.ops.object.mode_set(mode='EDIT')
for t,c,h,g in XG: e=ar.edit_bones.new(t); e.head=b3(*h); e.tail=b3(*g); e.parent=ar.edit_bones[c] if c else None
bpy.ops.object.mode_set(mode='OBJECT'); bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); A.select_set(True); bpy.context.view_layer.objects.active=A; bpy.ops.object.parent_set(type='ARMATURE_AUTO')
ten=[x[0] for x in XG]; G=np.zeros((len(P),len(ten))); gi={g.index:ten.index(g.name) for g in o.vertex_groups}
for i,x in enumerate(me.vertices):
    for g in x.groups: G[i,gi[g.group]]=g.weight
print('đỉnh không có trọng số',int((G.sum(1)<.01).sum()))
# hàm dưới và mõm đặt tay: chỉ phần dưới khe miệng mới theo hàm. bờm theo đầu mềm dần xuống ngực
J,H,K=ten.index('jaw'),ten.index('head'),ten.index('neck1'); G/=np.maximum(G.sum(1),1e-6)[:,None]; G[G.sum(1)<.01,ten.index('spine')]=1
jw=ss(1.1,1.17,w[:,2])*(1-ss(1.5,1.545,w[:,1]+.12*(w[:,2]-1.2)))*ss(1.25,1.32,w[:,1]); G[:,J]=0; hd=ss(1.35,1.6,w[:,1]+.35*(w[:,2]-.85))*ss(.3,.62,w[:,2]); G*=(1-hd)[:,None]; G[:,H]+=hd; G*=(1-jw)[:,None]; G[:,J]+=jw
top=np.argsort(-G,1)[:,:4]; gw=np.take_along_axis(G,top,1); gw/=gw.sum(1)[:,None]; gw=np.round(gw*255); gw[:,0]+=255-gw.sum(1)
# chân đứng yên bằng IK, thân nhún được
bpy.ops.object.mode_set(mode='POSE'); PB=A.pose.bones
for k in 'FH':
    for t in 'lr':
        E=bpy.data.objects.new('dich',None); E.location=b3(*dict((x[0],x[3]) for x in XG)[k+'b'+t]); sc.collection.objects.link(E); c=PB[k+'b'+t].constraints.new('IK'); c.target=E; c.chain_count=2; E.name='d'+k+t
        E.rotation_euler=(0,0,0); r=PB[k+'c'+t].constraints.new('COPY_ROTATION'); R=bpy.data.objects.new('r',None); R.matrix_world=ar.bones[k+'c'+t].matrix_local; sc.collection.objects.link(R); r.target=R
def dat(t,rx=0,ry=0,rz=0,loc=None):   # góc theo trục web: x ngẩng cúi, y quay ngang, z nghiêng
    b=PB[t]; r=ar.bones[t].matrix_local.to_quaternion(); q=Quaternion((1,0,0),rx)@Quaternion((0,0,1),ry)@Quaternion((0,-1,0),rz); b.rotation_mode='QUATERNION'; b.rotation_quaternion=r.inverted()@q@r
    if loc is not None: b.location=r.inverted()@b3(*loc)
def chup():
    bpy.context.view_layer.update(); F=[]
    for t,_,h,_ in XG: M=PB[t].matrix@ar.bones[t].matrix_local.inverted(); p=M@b3(*h); q=M.to_quaternion(); F.append([p.x,p.z,-p.y,q.x,q.z,-q.y,q.w])
    return F
def moc(t,*M):   # đường cong mượt qua các mốc (giây, giá trị)
    M=list(M); i=max(0,min(len(M)-2,sum(1 for a in M if a[0]<=t)-1)); (a,x),(b,y)=M[i],M[i+1]; return x+(y-x)*float(ss(a,b,t))
K_=[]
for i in range(24):
    f=i/24*2*math.pi; s,c=math.sin(f),math.cos(f); dat('hips',loc=(0,-.012+.012*c,0)); dat('spine',.012*s); dat('chest',-.015*s); dat('neck1',.12+.03*s,.03*c); dat('head',.1+.03*math.sin(f-.6),.05*c); dat('jaw',-.22+.03*s)
    for j in (1,2,3): dat(f'tail{j}',.08*math.sin(f-j*.7)-(.12 if j>1 else 0),.22*math.sin(f-j*.8))
    K_.append(chup())
for i in range(36):
    t=i/35*1.5; g=moc(t,(0,0),(.36,0),(.52,1),(1.1,1),(1.5,0)); lay_=moc(t,(0,0),(.34,1),(.52,0),(1.5,0)); run=g*math.sin(t*46)
    dat('hips',.02*g-.05*lay_,loc=(0,-.10*lay_-.02*g,-.12*lay_+.13*g)); dat('spine',.07*lay_-.05*g); dat('chest',.14*lay_-.13*g,0,.01*run); dat('neck1',.12+.26*lay_-.26*g,.02*run); dat('head',.1+.22*lay_-.30*g,.025*run,.03*run); dat('jaw',-.22-.08*lay_+.50*g+.02*run)
    for j in (1,2,3): dat(f'tail{j}',.25*lay_-.38*g+.06*math.sin(t*9-j),.3*math.sin(t*7-j*.8))
    K_.append(chup())
me.calc_loop_triangles(); F=np.empty(len(me.loop_triangles)*3,'i4'); me.loop_triangles.foreach_get('vertices',F); F=F.reshape(-1,3)
goi(W+'/linh-sutu',w,Yy(N),top,gw,F,len(F)*3,[dict(name=t,parent=ten.index(c) if c else -1,p=h) for t,c,h,_ in XG],dict(dung=[0,24],gam=[24,36]),K_,khe); print(len(P),len(F))
