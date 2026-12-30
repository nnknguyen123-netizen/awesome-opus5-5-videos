"""Ảnh nghệ thuật cho từng tướng: dáng ra đòn, đèn hợp với nền, dựng bằng Cycles rồi ghép lên nền vẽ riêng.
python anhtuong.py <tên> <rộng> <cao> <số mẫu> <ra.png>   cần env WEB=thư mục mô hình, RIG=thư mục rig-*.glb, NEN=thư mục nền n_<tên>.png"""
import sys,os,math; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import bpy,bmesh; from mathutils import Vector,Matrix; import numpy as np,cv2; from chung import *; from dang import dang
ten,WD,HT,SM,OUT=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]),int(sys.argv[4]),sys.argv[5]; WEB_=os.environ['WEB']; RIG=os.environ['RIG']; NEN=os.environ['NEN']
# clip, giây, áo choàng hất, xoay người, đèn chính, viền trái, viền phải, hạt (kiểu, màu), chỉnh xương
T={'ignar':('Melee_2H_Idle',.4,(12,22,30),24,(1,.80,.62),(1,.35,.10),(1,.5,.2),('tan',(40,130,255)),{}),
 'volkar':('Ranged_Magic_Summon',1.6,(16,30,40),-18,(.86,.88,1),(.35,.45,1),(.7,.4,1),('tia',(255,170,140)),{}),
 'seraphine':('Ranged_Magic_Spellcasting_Long',1.2,(8,16,22),16,(1,.95,.84),(1,.85,.5),(1,.9,.7),('bui',(150,220,255)),{}),
 'yselda':('Ranged_Magic_Summon',2.2,(12,24,30),20,(.88,.95,1),(.35,.75,1),(.5,.6,1),('tuyet',(255,250,240)),{}),
 'vesna':('Melee_Dualwield_Attack_Slice',.35,(18,30,40),-20,(.9,.84,1),(.65,.3,1),(.4,.45,1),('bui',(255,120,190)),{}),
 'torvald':('Melee_2H_Idle',.5,(0,0,0),-20,(1,.9,.8),(1,.5,.18),(.4,.6,1),('tuyet',(255,250,245)),{}),
 'borin':('Melee_2H_Idle',.4,(0,0,0),-20,(1,.88,.72),(1,.5,.15),(1,.7,.3),('tan',(60,170,255)),{}),
 'elara':('Ranged_Bow_Draw',1.2,(0,0,0),-18,(.97,1,.9),(.4,1,.45),(.8,1,.5),('bui',(150,255,190)),{}),
 'roland':('Melee_Blocking',.4,(8,18,26),16,(1,.93,.82),(1,.7,.3),(.5,.65,1),('bui',(150,210,255)),{}),
 'finn':('Melee_2H_Attack_Stab',.7,(0,0,0),-35,(1,.94,.86),(1,.75,.5),(.7,.8,1),('bui',(170,215,255)),{}),
 'mira':('Throw',.45,(0,0,0),-16,(.95,1,.9),(.35,1,.3),(.6,.4,1),('bui',(110,255,150)),{}),
 'tobin':('Ranged_2H_Aiming',.4,(0,0,0),30,(1,.92,.8),(1,.6,.25),(.9,.7,.4),('la',(40,110,220)),{}),
 'morwen':('Ranged_Magic_Summon',1.6,(16,30,40),-18,(.86,1,.96),(.2,.95,.8),(.45,.6,1),('tan',(190,235,60)),{}),
 'kaelis':('Ranged_Magic_Spellcasting_Long',1.2,(10,20,28),16,(1,.95,.86),(1,.8,.35),(.7,.45,1),('bui',(110,205,255)),{}),
 'raiden':('Melee_2H_Idle',.4,(16,28,38),22,(.94,.95,1),(1,.88,.3),(.3,.5,1),('tia',(110,235,255)),{}),
 'freya':('Ranged_Magic_Raise',.8,(12,24,32),18,(.92,.97,1),(.4,.75,1),(.55,.9,.8),('tuyet',(255,250,245)),{}),
 'gideon':('Idle_B',.6,(0,0,0),-20,(1,.9,.76),(1,.55,.18),(1,.75,.4),('tan',(60,170,255)),{}),
 'lyra':('Ranged_Bow_Draw',.9,(10,18,24),-18,(1,.94,.88),(1,.6,.5),(1,.8,.45),('la',(150,130,255)),{}),
 'pyrra':('Ranged_Magic_Spellcasting_Long',1.2,(14,26,36),18,(1,.93,.84),(.5,.2,.05),(.5,.36,.16),('tan',(50,160,255)),{}),
 'zaira':('Ranged_Magic_Raise',.8,(14,26,34),-20,(.95,.92,1),(.62,.35,1),(1,.75,.5),('tia',(255,150,200)),{}),
 'malrik':('Ranged_Magic_Spellcasting_Long',1.2,(14,26,36),18,(1,.93,.92),(1,.16,.14),(.6,.35,.7),('tan',(50,50,255)),{}),
 'halvar':('Melee_Blocking',.4,(8,18,26),-16,(.92,.97,1),(.4,.75,1),(.7,.85,1),('tuyet',(255,250,240)),{})}[ten.rstrip('35')]   # <tên>3: vũ khí thức tỉnh, <tên>5: cả giáp trụ thức tỉnh
clip,giay,hat,goc,DC,VT,VP,HAT,them=T
if ten=='ignar5': DC=(.80,.84,1)   # giáp đen: đèn chính trung tính để không ngả nâu
if ten=='tobin5': DC=(.85,.88,1); clip,giay,goc='Ranged_2H_Reload',.15,20
if ten=='torvald5': goc=30
if ten=='halvar5': goc=8   # để khiên không che mặt
if ten=='pyrra5': clip,giay,goc='Ranged_Magic_Raise',.8,-20
if ten=='roland5': clip,giay='Melee_Block_Attack',.35
if ten=='seraphine5': clip,giay,goc='Ranged_Magic_Summon',2.25,14   # chừa chỗ cho đôi cánh
if 'DANG' in os.environ: clip,giay,goc=(lambda q:(q[0],float(q[1]),float(q[2])))(os.environ['DANG'].split(','))
IG=ten=='ignar'; pre='ig' if IG else ten
sach(); sc=bpy.context.scene
def img(n,cs): i=bpy.data.images.load(os.path.abspath(WEB_+'/'+n)); i.colorspace_settings.name=cs; return i
def mat(t,mau,noi,pbr,sang,em,gain,al=False,ao=False,met=None,ro=None):
    a=bpy.data.materials.new(t); a.use_nodes=True; N=a.node_tree.nodes; L=a.node_tree.links; b=N['Principled BSDF']; tx=lambda n,cs:(lambda q:(setattr(q,'image',img(n,cs)),q)[1])(N.new('ShaderNodeTexImage')); c=tx(mau,'sRGB'); g=N.new('ShaderNodeVectorMath'); g.operation='SCALE'; g.inputs[3].default_value=gain; L.new(c.outputs[0],g.inputs[0]); L.new(g.outputs[0],b.inputs['Base Color'])
    if al: L.new(c.outputs[1],b.inputs['Alpha'])
    if noi: n=tx(noi,'Non-Color'); k=N.new('ShaderNodeNormalMap'); L.new(n.outputs[0],k.inputs['Color']); L.new(k.outputs[0],b.inputs['Normal'])
    if pbr: p=tx(pbr,'Non-Color'); s=N.new('ShaderNodeSeparateColor'); L.new(p.outputs[0],s.inputs[0]); L.new(s.outputs[1],b.inputs['Roughness']); L.new(s.outputs[2],b.inputs['Metallic'])
    else: b.inputs['Metallic'].default_value=met; b.inputs['Roughness'].default_value=ro
    e=tx(sang,'sRGB'); L.new(e.outputs[0],b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value=em; return a
# MAT=<nâng>,<bề rộng>,<ngang>,<xoay>: ảnh cận mặt vuông. Đứng yên, bỏ vũ khí, quay mặt về máy ảnh, mặt nằm giữa khung
MAT=[float(x) for x in os.environ['MAT'].split(',')] if 'MAT' in os.environ else None
if MAT: clip,giay,hat='Idle_A',.3,(0,0,0)
P=dang(WEB_,ten,RIG,clip,giay,hat,them);
if MAT: P=[x for x in P if x[0] in('than','choang')]; goc=-dang.dau[1]+MAT[3]
day=min(p[:,1].min() for t,p,f,u in P if t=='than'); cao=0; HET=[]
for t,p,f,u in P:
    p=p-[0,day,0]
    if t=='than': cao=p[:,1].max(); q=pre
    else: q=t
    o=luoi(t,B(p),f,u); b=bmesh.new(); b.from_mesh(o.data); bmesh.ops.remove_doubles(b,verts=b.verts,dist=2e-4); b.to_mesh(o.data); b.free(); o.data.polygons.foreach_set('use_smooth',np.ones(len(o.data.polygons),bool)); o.rotation_euler=(0,0,math.radians(goc))
    if t=='choang': m=mat(t,pre+'-vai.webp',pre+'-vainoi.jpg',pre+'-vaipbr.jpg',pre+'-vaisang.jpg',1.6,.9 if ten.rstrip('5')=='yselda' else 1.1,True)
    elif t=='kiem': m=mat(t,'ig-kiem.jpg',None,None,'ig-kiemlua.jpg',1.6,1,met=.75,ro=.36)
    elif t=='than' and IG: m=mat(t,'ig-mau.jpg','ig-noi.jpg','ig-pbr.jpg','ig-lua.jpg',1.7,1.45)
    else: m=mat(t,q+'-mau.jpg',q+'-noi.jpg',q+'-pbr.jpg',q+'-sang.jpg',.7 if ten.rstrip('5')=='yselda' else 1.5,{'pyrra':.72,'yselda':.95,'seraphine':1.05,'ignar':.72,'vesna':.8,'tobin':.7}.get(ten.rstrip('5'),1.25) if t=='than' else {'yselda':.95,'seraphine':1.05}.get(ten.rstrip('5'),1.25))
    o.data.materials.append(m); HET.append(B(p)@np.array([[math.cos(math.radians(goc)),math.sin(math.radians(goc)),0],[-math.sin(math.radians(goc)),math.cos(math.radians(goc)),0],[0,0,1]]))
if hasattr(dang,'day'):
    e=[Vector(B(np.array([p-[0,day,0]]))[0]) for p in dang.day]; q=bpy.data.materials.new('day'); q.use_nodes=True; k=q.node_tree.nodes['Principled BSDF']; k.inputs['Base Color'].default_value=(.8,1,.75,1); k.inputs['Emission Color'].default_value=(.5,1,.45,1); k.inputs['Emission Strength'].default_value=1.2; R=Matrix.Rotation(math.radians(goc),4,'Z')
    for a,b in((e[0],e[1]),(e[1],e[2])):
        a,b=R@a,R@b; bpy.ops.mesh.primitive_cylinder_add(radius=.005,depth=(b-a).length,location=(a+b)/2,rotation=(b-a).to_track_quat('Z','Y').to_euler()); bpy.context.object.data.materials.append(q)
def den(loc,tg,p,sz,c): l=bpy.data.lights.new('l','AREA'); l.energy=p; l.size=sz; l.color=c; o=bpy.data.objects.new('l',l); o.location=loc; o.rotation_euler=(Vector(tg)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); sc.collection.objects.link(o); o.visible_camera=False
den((-2.0,-3.0,3.0),(0,0,1.2),230,1.2,[.5+.5*a for a in DC]); den((-2.6,2.0,2.4),(0,0,1.2),340,.9,VT); den((2.6,1.8,2.0),(0,0,1.2),310,1.0,VP); den((2.6,-2.8,.9),(0,0,1),22,2.4,VT)
bpy.ops.mesh.primitive_plane_add(size=12); bpy.context.object.is_shadow_catcher=True
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(*[.25*a+.05 for a in DC],1); w.node_tree.nodes['Background'].inputs[1].default_value=.55
cd=bpy.data.cameras.new('c'); cam=bpy.data.objects.new('c',cd); sc.collection.objects.link(cam); sc.camera=cam; cd.lens=62; cd.sensor_fit='VERTICAL'; cd.sensor_height=36; 
H_=np.concatenate(HET)[::7]; f=62/36*2; xa=9.
for _ in range(6):   # tiến lại gần nhất mà cả người lẫn vũ khí còn nằm trọn trong khung
    u=H_[:,0]/(xa+H_[:,1]); w_=H_[:,2]/(xa+H_[:,1]); xg=(u.min()+u.max())/2*xa; zc=(w_.max()*xa+0)/2-.02; xa=max(cao*2.12,(np.abs(H_[:,0]-xg)*f*HT/WD/.95-H_[:,1]).max(),(np.abs(H_[:,2]-zc)*f/.93-H_[:,1]).max())
tg=Vector((xg,0,zc)); loc=Vector((xg,-xa,zc-cao*.10)); cam.location=loc; cam.rotation_euler=(tg-loc).to_track_quat('-Z','Y').to_euler()
if MAT:   # máy ảnh ngang tầm mắt, ống kính dài để mặt không bị méo
    p=dang.dau[0]-[0,day,0]; g=math.radians(goc); q=B(np.array([p]))[0]; tg=Vector((q[0]*math.cos(g)-q[1]*math.sin(g)+MAT[2],q[0]*math.sin(g)+q[1]*math.cos(g),q[2]+MAT[0])); cd.lens=36*3/MAT[1]; cam.location=tg+Vector((0,-3,.0)); cam.rotation_euler=(math.pi/2,0,0)
    den((-.5,-1.6,tg.z+.35),tg,5,.8,[.6+.4*a for a in DC])
sc.render.engine='CYCLES'; sc.cycles.samples=SM; sc.cycles.use_denoising=True; sc.cycles.max_bounces=5; sc.render.film_transparent=True; sc.render.resolution_x=WD; sc.render.resolution_y=HT; sc.view_settings.view_transform='Khronos PBR Neutral'; sc.view_settings.exposure=-.25 if MAT else .2; sc.render.image_settings.color_mode='RGBA'; tam=os.path.abspath(OUT)[:-4]+'_nguoi.png'; sc.render.filepath=tam; bpy.ops.render.render(write_still=True)
# ghép: nền làm mờ nhẹ theo chiều sâu, quầng sáng sau lưng, hạt trước và sau, tối góc
F=cv2.imread(tam,-1).astype('f4')/255; A=F[...,3:]; bg=cv2.imread(f'{NEN}/n_{ten.rstrip('35')}.png').astype('f4')/255; h0,w0=bg.shape[:2]; s=max(WD/w0,HT/h0); bg=cv2.resize(bg,(round(w0*s),round(h0*s)),interpolation=cv2.INTER_CUBIC); y0=(bg.shape[0]-HT)//2; x0=(bg.shape[1]-WD)//2; bg=bg[y0:y0+HT,x0:x0+WD].clip(0,1); bg=cv2.GaussianBlur(bg,(0,0),WD/420)
Y,X=np.mgrid[:HT,:WD].astype('f4'); r=np.hypot((X-WD/2)/(WD*.5),(Y-HT*.42)/(HT*.46)); vt=np.array(VT[::-1],'f4'); bg=bg*(.86+.0*r[...,None])+vt*(np.exp(-r**2*2.2)*.16)[...,None]
rng=np.random.default_rng(3)
def hatve(n,lon,mo):
    L=np.zeros((HT,WD,3),'f4'); k,c=HAT; c=np.array(c,'f4')/255
    for _ in range(n):
        x,y=rng.random()*WD,rng.random()**.8*HT; z=lon*(.4+rng.random()**2*1.6)*WD/1000; a=.35+.65*rng.random()
        if k in('tan','tia'): d=rng.normal(size=2)*z*1.6; d[1]=-abs(d[1])-z; cv2.line(L,(int(x),int(y)),(int(x+d[0]),int(y+d[1])),(c*a).tolist(),max(1,int(z*.5)),cv2.LINE_AA)
        elif k=='la': cv2.ellipse(L,(int(x),int(y)),(max(1,int(z*1.7)),max(1,int(z*.7))),rng.random()*180,0,360,(c*a*[1,.6+.8*rng.random(),1]).tolist(),-1,cv2.LINE_AA)
        else: cv2.circle(L,(int(x),int(y)),max(1,int(z)),(c*a*.8).tolist(),-1,cv2.LINE_AA)
    return cv2.GaussianBlur(L,(0,0),mo)+.5*cv2.GaussianBlur(L,(0,0),mo*4)
C=bg+hatve(30 if MAT else 150,2.0,WD/900)*.8; C=C*(1-A)+F[...,:3]*A; C=C+hatve(5 if MAT else 26,4.2,WD/330)*.7; q=np.clip(C-.62,0,1); C=C+(.25 if MAT else .55)*cv2.GaussianBlur(q,(0,0),WD/60)+.35*cv2.GaussianBlur(q,(0,0),WD/18)
C=C*(1-.42*np.clip(np.hypot((X/WD-.5)/.62,(Y/HT-.47)/.62)-.62,0,1)[...,None]**1.3); cv2.imwrite(OUT,(C.clip(0,1)*255).astype('u1')); os.remove(tam); print('xong',ten,flush=True)
