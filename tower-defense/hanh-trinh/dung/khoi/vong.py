# <python có bpy> vong.py <web> [web nữa...] : vòng lửa bung ra quanh phượng hoàng. Mỗi khung là hàng trăm sợi lửa cong dựng bằng Blender, chụp phẳng rồi ghép thành khoi-vong.webp
import sys,math,json,os,tempfile,numpy as np,bpy; from mathutils import noise,Vector; from PIL import Image
W=sys.argv[1:]; N,CO=24,256; pi=math.pi; ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(min(1,max(0,(x-a)/(b-a)))); rng=np.random.default_rng(3); n3=lambda x,y,z:noise.noise(Vector((x,y,z)))
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene; sc.render.engine='CYCLES'; sc.cycles.samples=6; sc.cycles.use_denoising=False; sc.cycles.max_bounces=0; sc.render.film_transparent=True; sc.render.resolution_x=sc.render.resolution_y=CO*2; sc.view_settings.view_transform='Raw'; sc.render.image_settings.file_format='OPEN_EXR'; sc.render.image_settings.color_mode='RGBA'
cam=bpy.data.objects.new('c',bpy.data.cameras.new('c')); cam.data.type='ORTHO'; cam.data.ortho_scale=2.6; cam.location=(0,0,5); sc.collection.objects.link(cam); sc.camera=cam; w=bpy.data.worlds.new('w'); sc.world=w
mt=bpy.data.materials.new('m'); mt.use_nodes=True; t=mt.node_tree; t.nodes.clear(); e=t.nodes.new('ShaderNodeEmission'); o=t.nodes.new('ShaderNodeOutputMaterial'); t.links.new(e.outputs[0],o.inputs[0]); e.inputs[0].default_value=(1,1,1,1)
K=170; GOC=np.sort(rng.uniform(0,2*pi,K)); DAI=rng.uniform(.35,1,K); LE=rng.uniform(0,9,K); TMP=tempfile.mkdtemp(); A=[]
def soi(cu,P,r): # một sợi: điểm và độ dày từng điểm
    q=cu.splines.new('POLY'); q.points.add(len(P)-1)
    for a,(x,y),d in zip(q.points,P,r): a.co=(x,y,0,1); a.radius=d
def ria(th,u,h): # mép ngoài: thùy tròn như cánh hoa, càng nở càng rách và xoắn
    c,s=math.cos(th),math.sin(th); g=n3(c*2.2+h,s*2.2,u*1.3)*.5+n3(c*5.5,s*5.5+h,u*2)*.35+n3(c*13,s*13+h,u*3)*.18; return 1+(.05+.2*u)*g+.035*abs(math.sin(th*13+3*g))*(1-u*.4)
for i in range(N):
    u=(i+.6)/N; R=.12+.98*(1-(1-u)**2.1); cu=bpy.data.curves.new('v','CURVE'); cu.dimensions='3D'; cu.bevel_depth=1; cu.bevel_resolution=0; tan=ss(.62,1,u); day=(.0125-.006*u)
    for h in range(3): # ba lớp mép chồng nhau
        P,D=[],[]
        for k in range(321):
            th=k/320*2*pi; x=ria(th,u,h*4.1)*(1-.045*h*(1+u)); xo=(.03+.1*u)*n3(math.cos(th)*8+h,math.sin(th)*8,u*2+5); P.append((math.cos(th+xo)*R*x,math.sin(th+xo)*R*x)); rach=ss(-.45+1.05*tan,-.2+1.05*tan,n3(math.cos(th)*4+h*3,math.sin(th)*4,u*1.5+9)*1.6); D.append(day*(1.25-.35*h)*(.45+.9*abs(n3(math.cos(th)*7,math.sin(th)*7+h,u*4+2)))*rach+1e-5)
        soi(cu,P,D)
    for k in range(K): # sợi tỏa tia nối vào trong
        L=DAI[k]*(1-.62*ss(.2,1,u)); P,D=[],[]
        for j in range(15):
            f=j/14; r=R*(ria(GOC[k],u,0)-L*f); th=GOC[k]+(.05+.12*u)*f*n3(LE[k],f*2.2,u*2)*2; P.append((math.cos(th)*r,math.sin(th)*r)); D.append(day*.75*(1-f)**.7*(.5+.8*abs(n3(LE[k]+f*3,u*3,4)))*(1-ss(.55,.95,u+.25*n3(LE[k],0,1)))+1e-5)
        soi(cu,P,D)
    ob=bpy.data.objects.new('v',cu); sc.collection.objects.link(ob); cu.materials.append(mt); sc.render.filepath=f'{TMP}/k{i:02d}.exr'; bpy.ops.render.render(write_still=True); im=bpy.data.images.load(sc.render.filepath); a=np.empty(CO*CO*16,'f4'); im.pixels.foreach_get(a); a=a.reshape(CO*2,CO*2,4)[::-1,:,3]; bpy.data.images.remove(im); bpy.data.objects.remove(ob); os.remove(sc.render.filepath)
    a=a.reshape(CO,2,CO,2).mean((1,3)); fx=np.fft.fftfreq(CO)[:,None]; fy=np.fft.rfftfreq(CO)[None]; mo=lambda r:np.fft.irfft2(np.fft.rfft2(a)*np.exp(-2*(pi*r)**2*(fx**2+fy**2)),(CO,CO)); g1,g2=mo(1.6),mo(7); nong=(1-ss(.0,.75,u)); y,x=np.mgrid[:CO,:CO]/(CO-1)*2.6-1.3; d=np.hypot(x,y)/R; loi=np.clip(1-d,0,1)**.5*(d<1)*max(0,1-u*2.4)*.9
    rgb=a[...,None]*np.array([5.4,2.05+1.8*nong,.55+1.3*nong])*(1.1-.55*u)+g1[...,None]*np.array([2.6,.85+.4*nong,.1])*(1-.3*u)+(g2*1.7+loi)[...,None]*np.array([1.25,.36+.2*nong,.03]); rgb*=1-ss(.86,1,u)*.75; A.append(np.dstack([rgb,np.clip(a*.55+g2*.35+loi*.3,0,1)*(1-tan*.6)]))
M=8.; C=6; H=N//C; O=np.zeros((H*CO,C*CO,4),'f4'); y,x=np.mgrid[:CO,:CO]/(CO-1)*2-1; v=np.clip((1-np.hypot(x,y))/.06,0,1)[...,None]
for i,a in enumerate(A): O[i//C*CO:(i//C+1)*CO,i%C*CO:(i%C+1)*CO]=np.where(a.max(-1,keepdims=True)<.008,0,a)*v
O[...,:3]=(np.clip(O[...,:3],0,M)/M)**(1/3)
for d in W: Image.fromarray((O*255+.5).astype('u1'),'RGBA').save(d+'/khoi-vong.webp',quality=84,method=6,exact=True,alpha_quality=85); json.dump(dict(cot=C,hang=H,khung=list(range(1,N+1)),max=M,co=2.6,cao=2.6,tam=0,lap=False),open(d+'/khoi-vong.json','w'))
