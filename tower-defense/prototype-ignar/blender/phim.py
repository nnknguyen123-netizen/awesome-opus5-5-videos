# dựng ảnh đẹp bằng Cycles: python phim.py <rộng> <cao> <mẫu> <ra>
import sys,math,random; sys.path.insert(0,'.')
from chung import *; import chung,mathutils; from mathutils import Vector
chung.W='web/'; m,P=chung.doc('ignar'); R=json.load(open('the.json')); WD,HT,SM,OUT=int(sys.argv[1]),int(sys.argv[2]),int(sys.argv[3]),sys.argv[4]; goc=sys.argv[5] if len(sys.argv)>5 else 'truoc'
sach(); sc=bpy.context.scene; import os
def img(n,cs): i=bpy.data.images.load(os.path.abspath('web/'+n)); i.colorspace_settings.name=cs; return i
def mat(ten,mau,noi,pbr,sang,em,gain=1.,al=False,met=None,ro=None):
    a=bpy.data.materials.new(ten); a.use_nodes=True; N=a.node_tree.nodes; L=a.node_tree.links; b=N['Principled BSDF']
    t=lambda n,cs:(lambda q:(setattr(q,'image',img(n,cs)),q)[1])(N.new('ShaderNodeTexImage'))
    c=t(mau,'sRGB'); g=N.new('ShaderNodeVectorMath'); g.operation='SCALE'; g.inputs[3].default_value=gain; L.new(c.outputs[0],g.inputs[0]); L.new(g.outputs[0],b.inputs['Base Color'])
    if al: L.new(c.outputs[1],b.inputs['Alpha'])
    if noi: n=t(noi,'Non-Color'); k=N.new('ShaderNodeNormalMap'); k.inputs[0].default_value=1; L.new(n.outputs[0],k.inputs['Color']); L.new(k.outputs[0],b.inputs['Normal'])
    if pbr: p=t(pbr,'Non-Color'); s=N.new('ShaderNodeSeparateColor'); L.new(p.outputs[0],s.inputs[0]); L.new(s.outputs[1],b.inputs['Roughness']); L.new(s.outputs[2],b.inputs['Metallic'])
    else: b.inputs['Metallic'].default_value=met; b.inputs['Roughness'].default_value=ro
    e=t(sang,'sRGB'); L.new(e.outputs[0],b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value=em; return a
MM={'than':mat('than','ig-mau.jpg','ig-noi.jpg','ig-pbr.jpg','ig-lua.jpg',1.7,1.45),'choang':mat('choang','ig-vai.webp','ig-vainoi.jpg','ig-vaipbr.jpg','ig-vaisang.jpg',2.2,1.1,True),'kiem':mat('kiem','ig-kiem.jpg',None,None,'ig-kiemlua.jpg',1.6,1,False,.75,.36)}
import bmesh
for (t,q),r in zip(P.items(),R):
    o=luoi(t,B(np.array(r).reshape(-1,3)),q['f'],q['u']/65535); b=bmesh.new(); b.from_mesh(o.data); bmesh.ops.remove_doubles(b,verts=b.verts,dist=2e-4); b.to_mesh(o.data); b.free(); o.data.polygons.foreach_set('use_smooth',np.ones(len(o.data.polygons),bool)); o.data.materials.append(MM[t])
# nền đá nứt dung nham
n=260; g=np.linspace(-9,9,n); X,Z=np.meshgrid(g,g); rng=np.random.default_rng(2); pt=rng.uniform(-9,9,(420,2)); from scipy.spatial import cKDTree; d,_=cKDTree(pt).query(np.stack([X,Z],-1),k=2); 
bpy.ops.mesh.primitive_plane_add(size=40,location=(0,0,-.005)); pl=bpy.context.object; a=bpy.data.materials.new('dat'); a.use_nodes=True; N=a.node_tree.nodes; L=a.node_tree.links; b=N['Principled BSDF']; tc=N.new('ShaderNodeTexCoord'); ns=N.new('ShaderNodeTexNoise'); ns.inputs['Scale'].default_value=1.3; ns.inputs['Detail'].default_value=8; mx=N.new('ShaderNodeVectorMath'); mx.operation='MULTIPLY_ADD'; mx.inputs[1].default_value=(.9,.9,.9); L.new(tc.outputs['Object'],ns.inputs['Vector']); L.new(ns.outputs['Color'],mx.inputs[0]); L.new(tc.outputs['Object'],mx.inputs[2])
vo=N.new('ShaderNodeTexVoronoi'); vo.feature='DISTANCE_TO_EDGE'; vo.inputs['Scale'].default_value=.85; L.new(mx.outputs[0],vo.inputs['Vector']); mr=N.new('ShaderNodeMapRange'); mr.inputs[1].default_value=.0; mr.inputs[2].default_value=.035; mr.inputs[3].default_value=1; mr.inputs[4].default_value=0; L.new(vo.outputs[0],mr.inputs[0]); mu=N.new('ShaderNodeMath'); mu.operation='MULTIPLY'; mr2=N.new('ShaderNodeMapRange'); mr2.inputs[1].default_value=.46; mr2.inputs[2].default_value=.62; L.new(ns.outputs[0],mr2.inputs[0]); L.new(mr.outputs[0],mu.inputs[0]); L.new(mr2.outputs[0],mu.inputs[1]); st=N.new('ShaderNodeMath'); st.operation='MULTIPLY'; st.inputs[1].default_value=2.6; L.new(mu.outputs[0],st.inputs[0]); b.inputs['Emission Color'].default_value=(1,.13,.012,1); L.new(st.outputs[0],b.inputs['Emission Strength'])
b.inputs['Base Color'].default_value=(.022,.019,.02,1); b.inputs['Roughness'].default_value=.62; bp=N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=.7; bp.inputs['Distance'].default_value=.08; ns2=N.new('ShaderNodeTexNoise'); ns2.inputs['Scale'].default_value=7; ns2.inputs['Detail'].default_value=10; L.new(tc.outputs['Object'],ns2.inputs['Vector']); L.new(ns2.outputs[0],bp.inputs['Height']); L.new(bp.outputs[0],b.inputs['Normal']); pl.data.materials.append(a)
# tàn lửa
random.seed(4); em=bpy.data.materials.new('tan'); em.use_nodes=True; e=em.node_tree.nodes['Principled BSDF']; e.inputs['Emission Color'].default_value=(1,.22,.03,1); e.inputs['Emission Strength'].default_value=5
vv=[];ff=[]
s=1 if goc=='truoc' else -1
for i in range(170):
    x,y,z=random.uniform(-2.2,2.2),random.uniform(-1.6,2.6)*s,random.random()**1.4*3; r=.0015+.0035*random.random()**3; k=len(vv); vv+=[(x+r,y,z),(x-r,y,z),(x,y+r,z),(x,y-r,z),(x,y,z+r*2.4),(x,y,z-r*2.4)]; ff+=[(k+a_,k+b_,k+c_) for a_,b_,c_ in((0,2,4),(2,1,4),(1,3,4),(3,0,4),(2,0,5),(1,2,5),(3,1,5),(0,3,5))]
me=bpy.data.meshes.new('tan'); me.from_pydata(vv,[],ff); o=bpy.data.objects.new('tan',me); sc.collection.objects.link(o); me.materials.append(em)
def den(k,loc,tg,p,sz,c):
    l=bpy.data.lights.new('l','AREA'); l.energy=p; l.size=sz; l.color=c; o=bpy.data.objects.new('l',l); o.location=loc; o.rotation_euler=(Vector(tg)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); sc.collection.objects.link(o); o.visible_camera=False
# hướng mặt trong trang: tướng quay về +x sau khi lên sân khấu
F=Vector((1,0,0)); Sd=Vector((0,1,0)); W=lambda f,s_,z:tuple(F*f+Sd*s_+Vector((0,0,z)))
sg=1 if goc=='truoc' else -1
den(0,W(3.0*sg,-2.2,3.2),(0,0,1.3),260,1.1,(1,.86,.72)); den(1,W(-2.4*sg,2.4,2.8),(0,0,1.3),420,.9,(1,.42,.14)); den(2,W(-2.2*sg,-2.8,2.2),(0,0,1.2),260,1.2,(.32,.5,1)); den(3,W(2.5*sg,3.0,1.0),(0,0,1),50,2.5,(1,.5,.25))
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.035,.025,.03,1); w.node_tree.nodes['Background'].inputs[1].default_value=1
# màn khói sau lưng: mặt phẳng phát sáng mờ
bpy.ops.mesh.primitive_plane_add(size=1,location=W(-5.5*sg,0,2)); bk=bpy.context.object; bk.scale=(16,9,1); bk.rotation_euler=(math.pi/2,0,math.pi/2); a=bpy.data.materials.new('khoi'); a.use_nodes=True; N=a.node_tree.nodes; L=a.node_tree.links; b=N['Principled BSDF']; b.inputs['Base Color'].default_value=(0,0,0,1); b.inputs['Roughness'].default_value=1; tc=N.new('ShaderNodeTexCoord'); ns=N.new('ShaderNodeTexNoise'); ns.inputs['Scale'].default_value=3.2; ns.inputs['Detail'].default_value=9; ns.inputs['Distortion'].default_value=.6; L.new(tc.outputs['UV'],ns.inputs['Vector']); gr=N.new('ShaderNodeTexGradient'); gr.gradient_type='SPHERICAL'; mp=N.new('ShaderNodeMapping'); mp.inputs['Location'].default_value=(-1.6,-.85,0); mp.inputs['Scale'].default_value=(3.2,2.6,1); L.new(tc.outputs['UV'],mp.inputs[0]); L.new(mp.outputs[0],gr.inputs[0]); mu=N.new('ShaderNodeMath'); mu.operation='MULTIPLY'; pw=N.new('ShaderNodeMath'); pw.operation='POWER'; pw.inputs[1].default_value=3.2; L.new(ns.outputs[0],pw.inputs[0]); L.new(pw.outputs[0],mu.inputs[0]); L.new(gr.outputs[1],mu.inputs[1]); st=N.new('ShaderNodeMath'); st.operation='MULTIPLY'; st.inputs[1].default_value=.55; L.new(mu.outputs[0],st.inputs[0]); L.new(st.outputs[0],b.inputs['Emission Strength']); b.inputs['Emission Color'].default_value=(1,.2,.05,1); bk.data.materials.append(a)
cd=bpy.data.cameras.new('c'); cam=bpy.data.objects.new('c',cd); sc.collection.objects.link(cam); sc.camera=cam; cd.lens=70; cd.sensor_fit='VERTICAL'; cd.sensor_height=36
loc,tg=(W(4.6,-1.0,1.05),W(0,.12,1.06)) if goc=='truoc' else ((W(-4.5,-1.5,1.35),W(0,0,1.0)) if goc=='sau' else (W(2.5,-.8,1.62),W(0,.05,1.5)))
cam.location=loc; cam.rotation_euler=(Vector(tg)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); cd.dof.use_dof=True; cd.dof.focus_distance=(Vector(tg)-Vector(loc)).length-.15; cd.dof.aperture_fstop=2.8
sc.render.engine='CYCLES'; sc.cycles.samples=SM; sc.cycles.use_denoising=True; sc.cycles.max_bounces=5; sc.render.resolution_x=WD; sc.render.resolution_y=HT; sc.view_settings.view_transform='Khronos PBR Neutral'; sc.view_settings.exposure=.15
sc.render.filepath=os.path.abspath(OUT); bpy.ops.render.render(write_still=True)
