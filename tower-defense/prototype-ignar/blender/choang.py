# mô phỏng áo choàng vải rủ trên lưng tướng
import sys,time; sys.path.insert(0,'.')
from chung import *; from mathutils.bvhtree import BVHTree
from scipy.ndimage import gaussian_filter1d
m,P=doc('ignar'); v=P['than']['p']; f=P['than']['f']; t=BVHTree.FromPolygons(B(v).tolist(),f.tolist())
NU,NV=101,72; u=np.linspace(-1,1,NU); w=np.linspace(0,1,NV); U,Vv=np.meshgrid(u,w)
XM=.262; tx=u*XM; ty=1.555+.095*np.abs(u)**1.8
def lung(x,y):
    h=t.ray_cast((x,2,y),(0,-1,0)); return -h[0].y if h[0] else 0
tz=np.array([min(lung(x+a,y+b) for a in(-.015,0,.015) for b in(-.02,-.01,0)) for x,y in zip(tx,ty)]); tz=gaussian_filter1d(tz,5)-.012+.05*np.abs(u)**6
from scipy.spatial import ConvexHull
K=v[(np.abs(v[:,0])<.30)&(v[:,1]<1.60)&(v[:,2]<.05)]; K=K[K[:,2]<.05]; H=ConvexHull(K); hv=K[H.vertices]; mp=-np.ones(len(K),int); mp[H.vertices]=np.arange(len(hv)); hf=mp[H.simplices]
ht=BVHTree.FromPolygons(B(hv).tolist(),hf.tolist())
def khuon(x,y):
    h=ht.ray_cast((x,2,y),(0,-1,0)); return -h[0].y if h[0] else 0
rng=np.random.default_rng(7); ph=U*np.pi*6.5+.7*np.sin(U*4.1+.6)+.5*np.sin(U*9+2)
A=.017+.062*Vv**.8; s=np.sin(ph)*(.75+.25*np.sin(U*5+1)); wd=XM+.24*Vv**.8; x=U*wd+.25*A*np.cos(ph)*0
y=ty[None]*(1-Vv)+(.15+.05*np.abs(U)**2)*Vv; z=tz[None]-(.03+.2*Vv**.7)*np.minimum(1,Vv*6)+A*s-A*np.minimum(1,Vv*8)
zk=np.array([khuon(a,b) for a,b in zip(x.ravel(),y.ravel())]).reshape(x.shape); lim=zk-.02; hh=np.minimum(1,Vv*7); z=np.where(Vv>0,np.minimum(z,lim*hh+z*(1-hh)),z)-0
p=np.stack([x,y,z],-1).reshape(-1,3); I=np.arange(NU*NV).reshape(NV,NU); q=np.stack([I[:-1,:-1],I[1:,:-1],I[1:,1:],I[:-1,1:]],-1).reshape(-1,4)
sach(); sc=bpy.context.scene; sc.frame_start=1; sc.frame_end=60; sc.render.fps=30
b=luoi('nguoi',B(hv),hf); bpy.context.view_layer.objects.active=b; b.select_set(True); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.object.mode_set(mode='OBJECT'); b.modifiers.new('c','COLLISION'); b.collision.thickness_outer=.012; b.collision.cloth_friction=2
c=luoi('vai',B(p),q); g=c.vertex_groups.new(name='ghim'); g.add(list(range(NU)),1,'REPLACE'); [g.add(list(range(j*NU,j*NU+NU)),float(max(.12,.6*.6**j)),'REPLACE') for j in range(1,NV)]
k=c.modifiers.new('v','CLOTH'); S=k.settings; S.quality=5; S.mass=.35; S.tension_stiffness=S.compression_stiffness=25; S.shear_stiffness=8; S.bending_stiffness=.6; S.tension_damping=8; S.compression_damping=8; S.air_damping=2; S.vertex_group_mass='ghim'; S.pin_stiffness=1
C=k.collision_settings; C.distance_min=.012; C.collision_quality=2; C.use_self_collision=len(sys.argv)>1; C.self_distance_min=.006
bpy.ops.object.select_all(action='DESELECT'); T=time.time()
for i in range(1,61): sc.frame_set(i)
e=c.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); o=np.empty(len(e.vertices)*3,'f4'); e.vertices.foreach_get('co',o); o=Y(o.reshape(-1,3)); print(time.time()-T,'s',o.min(0),o.max(0),np.abs(o-p).max())
np.savez('vai.npz',p=o,p0=p,NU=NU,NV=NV,top=np.stack([tx,ty,tz],1))
