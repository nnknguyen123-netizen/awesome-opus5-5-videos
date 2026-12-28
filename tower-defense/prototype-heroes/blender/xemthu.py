# python xemthu.py <tên> <ra.jpg> [góc độ,...]: ảnh xem nhanh tư thế gốc
import sys,math; from chung import *; import bpy,cv2; from mathutils import Vector
t=sys.argv[1]; gs=[float(a) for a in (sys.argv[3] if len(sys.argv)>3 else '180,140,75').split(',')]; m,P=doc(t,LAM if os.path.exists(LAM+t+'.json') else None); sach(); sc=bpy.context.scene; W0=os.path.abspath(WEB)+'/'
def tim(n): return LAM+n if os.path.exists(LAM+n) else W0+n
def vl(ten):
    k=t+'-vai' if ten=='choang' else (t if ten=='than' else ten); s='' if ten=='choang' else '-'; a=bpy.data.materials.new(ten); a.use_nodes=True; N=a.node_tree.nodes; L=a.node_tree.links; b=N['Principled BSDF']
    def tx(n,cs): q=N.new('ShaderNodeTexImage'); q.image=bpy.data.images.load(tim(n)); q.image.colorspace_settings.name=cs; return q
    c=tx(k+('.webp' if ten=='choang' else '-mau.jpg'),'sRGB'); L.new(c.outputs[0],b.inputs['Base Color']); 
    if ten=='choang': L.new(c.outputs[1],b.inputs['Alpha'])
    n=tx(k+s+'noi.jpg','Non-Color'); q=N.new('ShaderNodeNormalMap'); L.new(n.outputs[0],q.inputs['Color']); L.new(q.outputs[0],b.inputs['Normal']); p=tx(k+s+'pbr.jpg','Non-Color'); z=N.new('ShaderNodeSeparateColor'); L.new(p.outputs[0],z.inputs[0]); L.new(z.outputs[1],b.inputs['Roughness']); L.new(z.outputs[2],b.inputs['Metallic']); e=tx(k+s+'sang.jpg','sRGB'); L.new(e.outputs[0],b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value=1.5; return a
for ten,d in P:
    if ten.startswith('v_') or 'u' not in d: continue
    o=luoi(ten,B(d['p'].astype(float)),d['f'],d['u']/65535,n=B(d['n'][:,:3].astype(float))); o.data.materials.append(vl(ten))
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.42,.5,.6,1); w.node_tree.nodes['Background'].inputs[1].default_value=.75
cd=bpy.data.cameras.new('c'); cam=bpy.data.objects.new('c',cd); sc.collection.objects.link(cam); sc.camera=cam; cd.lens=62; l=bpy.data.lights.new('s','SUN'); l.energy=3.2; l.angle=.15; su=bpy.data.objects.new('s',l); sc.collection.objects.link(su)
sc.render.engine='CYCLES'; sc.cycles.samples=16; sc.cycles.use_denoising=True; sc.cycles.max_bounces=3; sc.render.resolution_x=520; sc.render.resolution_y=800; sc.view_settings.view_transform='Khronos PBR Neutral'; R=[]
for g in gs:
    a=math.radians(g); d=Vector((math.sin(a),-math.cos(a),0)); cam.location=d*4.3+Vector((0,0,1.5)); tg=Vector((0,0,1.02)); cam.rotation_euler=(tg-cam.location).to_track_quat('-Z','Y').to_euler(); s=Vector((-math.cos(a),-math.sin(a),0))*.7+d+Vector((0,0,1.1)); su.rotation_euler=(-s).to_track_quat('-Z','Y').to_euler(); f=f'{os.path.abspath(LAM)}/_x{t}.png'; sc.render.filepath=f; bpy.ops.render.render(write_still=True); R.append(cv2.imread(f))
cv2.imwrite(sys.argv[2],np.hstack(R),[1,90])
