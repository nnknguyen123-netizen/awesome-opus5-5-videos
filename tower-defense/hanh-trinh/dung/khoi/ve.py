# <python có bpy> ve.py <thư mục .npz> <thư mục ra> <khung,...|a-b> <bề ngang ảnh> <mẫu> [kiểu, như khi.py] : đưa khói và lửa vào Blender, chiếu nắng như trong trận, vẽ bằng Cycles ra EXR nền trong
import sys,os,math,numpy as np,bpy; from mathutils import Vector
# góc nhìn mỗi kiểu: bề ngang và bề cao khung hình (mét), tâm khung cao bao nhiêu, máy chúc xuống mấy độ, khói đặc cỡ nào, lửa chói cỡ nào, nhiễu thưa cỡ nào
KI=sys.argv[6] if len(sys.argv)>6 else 'no'; RONG_,CAO,TAM,GOC,DAC,CHOI,THUA=dict(no=(5.2,5.2,1.55,36,14.,24.,3.4),cot=(3.4,6.8,2.75,30,4.5,11.,3.4),chay=(2.1,2.8,1.08,22,3.,12.,6.),loc=(3.5,5.0,2.1,20,4.5,10.,3.4),phun=(2.2,5.5,2.6,0,5.,13.,4.5))[KI]
VAO,RA,KH,CO,SP=sys.argv[1],sys.argv[2],sys.argv[3],int(sys.argv[4]),int(sys.argv[5]); KH=list(range(int(KH.split('-')[0]),int(KH.split('-')[1])+1)) if '-' in KH else [int(a) for a in KH.split(',')]; os.makedirs(RA,exist_ok=True)
bpy.utils.expose_bundled_modules(); import openvdb as vdb
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene; bpy.context.preferences.view.show_splash=False
M=bpy.data.materials.new('khoi'); M.use_nodes=True; N=M.node_tree.nodes; K=M.node_tree.links; N.clear(); out=N.new('ShaderNodeOutputMaterial'); pv=N.new('ShaderNodeVolumePrincipled'); K.new(pv.outputs[0],out.inputs['Volume']); pv.inputs['Color'].default_value=(.2,.17,.15,1); pv.inputs['Anisotropy'].default_value=.2; pv.inputs['Density Attribute'].default_value=''
def at(n): q=N.new('ShaderNodeAttribute'); q.attribute_name=n; return q.outputs['Fac']
def toan(p,a,b): q=N.new('ShaderNodeMath'); q.operation=p; [K.new(v,q.inputs[i]) if not isinstance(v,(int,float)) else setattr(q.inputs[i],'default_value',v) for i,v in enumerate((a,b))]; return q.outputs[0]
s,t=at('density'),at('lua'); tc=N.new('ShaderNodeTexCoord'); nz=N.new('ShaderNodeTexNoise'); nz.noise_dimensions='4D'; nz.inputs['Detail'].default_value=5; nz.inputs['Roughness'].default_value=.62; nz.inputs['Distortion'].default_value=.5; K.new(tc.outputs['Object'],nz.inputs['Vector']); nf=nz.outputs[0]
gam=toan('MAXIMUM',toan('SUBTRACT',s,toan('MULTIPLY',toan('MAXIMUM',toan('SUBTRACT',nf,.36),0),1.9)),0); K.new(toan('MULTIPLY',gam,DAC),pv.inputs['Density']); t0=t; t=toan('MULTIPLY',t0,toan('MAXIMUM',toan('SUBTRACT',1.95,toan('MULTIPLY',nf,2.0)),.1))
cr=N.new('ShaderNodeValToRGB'); e=cr.color_ramp; e.elements[0].position=.16; e.elements[0].color=(0,0,0,1); e.elements[1].position=1; e.elements[1].color=(1,.46,.09,1)
for p,c in((.28,(.30,.012,0,1)),(.42,(1,.07,.002,1)),(.66,(1,.2,.012,1))): x=e.elements.new(p); x.color=c
K.new(t if KI=='no' else toan('MULTIPLY',t,.62),cr.inputs[0]); K.new(cr.outputs[0],pv.inputs['Emission Color']); K.new(toan('MULTIPLY',toan('POWER',t,3.4),CHOI),pv.inputs['Emission Strength'])
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; b=w.node_tree.nodes['Background']; b.inputs[0].default_value=(.62,.72,.9,1); b.inputs[1].default_value=.8
l=bpy.data.objects.new('nang',bpy.data.lights.new('nang','SUN')); l.data.energy=4.5; l.data.color=(1,.93,.8); l.rotation_euler=(math.radians(38),0,math.radians(-42)); sc.collection.objects.link(l)
c=bpy.data.objects.new('may',bpy.data.cameras.new('may')); sc.collection.objects.link(c); sc.camera=c; c.data.type='ORTHO'; c.data.ortho_scale=max(RONG_,CAO); g=math.radians(GOC); d=Vector((0,-math.cos(g),math.sin(g))); c.location=Vector((0,0,TAM))+d*14; c.rotation_euler=(-d).to_track_quat('-Z','Y').to_euler()
sc.render.engine='CYCLES'; cy=sc.cycles; cy.samples=SP; cy.use_denoising=True; cy.volume_bounces=2; cy.volume_biased=True; cy.volume_step_rate=2; cy.volume_max_steps=160; cy.max_bounces=3; sc.render.film_transparent=True; sc.render.resolution_x=CO; CY=round(CO*CAO/RONG_); sc.render.resolution_y=CY; sc.render.image_settings.file_format='OPEN_EXR'; sc.render.image_settings.color_mode='RGBA'; sc.view_settings.view_transform='Standard'
for k in KH:
    nz.inputs['W'].default_value=k*(.022 if KI in('no','cot') else .035); nz.inputs['Scale'].default_value=THUA/(.75+.5*min(1,k/20) if KI in('no','cot') else 1)
    q=np.load(f'{VAO}/q{k:02d}.npz'); h,L=float(q['h']),float(q['L']); G=[]
    for ten,a in(('density',q['s']),('lua',q['t'])):
        a=np.ascontiguousarray(a.astype('f4').transpose(2,1,0)); a[a<.012]=0; v=vdb.FloatGrid(); v.copyFromArray(a); v.name=ten; v.gridClass=vdb.GridClass.FOG_VOLUME; X=vdb.createLinearTransform([[h,0,0,0],[0,h,0,0],[0,0,h,0],[-L/2,-L/2,0,1]]); v.transform=X; G.append(v)
    f=f'{RA}/v{k:02d}.vdb'; vdb.write(f,grids=G); bpy.ops.object.volume_import(filepath=f); o=bpy.context.object; o.location=(0,0,0); o.rotation_euler=(0,0,0); o.data.materials.append(M); sc.render.filepath=f'{RA}/k{k:02d}.exr'; bpy.ops.render.render(write_still=True); bpy.data.objects.remove(o); os.remove(f); i=bpy.data.images.load(f'{RA}/k{k:02d}.exr'); p=np.empty(len(i.pixels),'f4'); i.pixels.foreach_get(p); np.save(f'{RA}/k{k:02d}.npy',p.reshape(CY,CO,4)[::-1].astype('f2')); bpy.data.images.remove(i); os.remove(f'{RA}/k{k:02d}.exr')
