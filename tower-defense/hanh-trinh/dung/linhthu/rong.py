# <python có bpy> rong.py <web> <thư mục nhip.json> : giảm lưới rồng trùm bằng Blender, gói cùng nhịp bay thành linh-rong.bin/.json
import sys,json,numpy as np,bpy; from mathutils.kdtree import KDTree
W,L=sys.argv[1:3]; m=json.load(open(W+'/rong.json')); b=open(W+'/rong.bin','rb').read(); I=m['info']; g=lambda k,t,s:np.frombuffer(b,t,I[k][1],I[k][0]).reshape(-1,s)
p,n,bi,bw,f=g('p','<f4',3),g('n','i1',I['n'][1]//(I['p'][1]//3)),g('i','u1',4),g('w','u1',4),g('f','<u4',3); so=m['solid']//3
def giam(f,muc):
    u,r=np.unique(f,return_inverse=True); q=p[u]; k,r2=np.unique(np.round(q*2000).astype(int),axis=0,return_inverse=True); v=np.zeros((len(k),3)); v[r2.ravel()]=q; F=r2.ravel()[r.reshape(-1,3)]; F=F[(F[:,0]!=F[:,1])&(F[:,1]!=F[:,2])&(F[:,2]!=F[:,0])]
    bpy.ops.wm.read_factory_settings(use_empty=True); me=bpy.data.meshes.new('a'); me.from_pydata(v.tolist(),[],F.tolist()); o=bpy.data.objects.new('a',me); bpy.context.scene.collection.objects.link(o); bpy.context.view_layer.objects.active=o; d=o.modifiers.new('d','DECIMATE'); d.ratio=min(1,muc/len(F)); bpy.ops.object.modifier_apply(modifier='d'); me=o.data; me.calc_loop_triangles()
    a=np.empty(len(me.vertices)*3,'f4'); me.vertices.foreach_get('co',a); t=np.empty(len(me.loop_triangles)*3,'i4'); me.loop_triangles.foreach_get('vertices',t); a=a.reshape(-1,3); T=KDTree(len(u))
    for i,x in enumerate(q): T.insert(x,i)
    T.balance(); j=u[[T.find(x)[1] for x in a]]; return a,n[j][:,:3],bi[j],bw[j],t.reshape(-1,3)
A,B=giam(f[:so],19000),giam(f[so:],3000); z=len(A[0]); P,N,X,G=[np.concatenate([A[i],B[i]]) for i in range(4)]; F=np.concatenate([A[4],B[4]+z]); nh=json.load(open(L+'/nhip.json')); C={}; K=[]
for k,v in nh.items(): C[k]=[len(K),len(v)]; K+=v
sys.path.insert(0,__file__.rsplit('/',1)[0]); from goi import goi
goi(W+'/linh-rong',P,N,X,G,F,len(A[4])*3,m['bones'],C,K); print(len(P),len(F))
