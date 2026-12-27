# đọc và ghi mô hình của trang web, đổi trục sang Blender (z lên, mặt nhìn về -y)
import json,numpy as np,bpy
W='/lam/doi/web/'
DT=dict(p='<f4',n='i1',i='u1',w='u1',f='<u4',u='<u2',c='u1'); SH=dict(p=3,n=4,i=4,w=4,f=3,u=2,c=4)
def doc(k):
    m=json.load(open(W+k+'.json')); b=open(W+k+'.bin','rb').read(); P={}
    for q in m['parts']: P[q['ten']]={a:np.frombuffer(b,DT[a],q[a][1],q[a][0]).reshape(-1,SH[a]).copy() for a in DT if a in q}
    return m,P
def ghi(duong,m,P):
    out=b''; info=[]
    for ten,d in P.items():
        e={'ten':ten}
        for a in d: out+=b'\0'*(-len(out)%4); r=d[a].astype(DT[a]).ravel(); e[a]=[len(out),int(r.size)]; out+=r.tobytes()
        info.append(e)
    m=dict(m,bytes=len(out),parts=info); json.dump(m,open(duong+'.json','w'),separators=(',',':')); open(duong+'.bin','wb').write(out)
B=lambda v:np.stack([v[:,0],-v[:,2],v[:,1]],1)      # web -> blender
Y=lambda v:np.stack([v[:,0],v[:,2],-v[:,1]],1)      # blender -> web
def luoi(ten,v,f,uv=None,n=None):
    me=bpy.data.meshes.new(ten); me.from_pydata(v.tolist(),[],f.tolist()); 
    if uv is not None:
        l=me.uv_layers.new(name='uv'); i=np.empty(len(me.loops),int); me.loops.foreach_get('vertex_index',i); q=uv[i].copy(); q[:,1]=1-q[:,1]; l.data.foreach_set('uv',q.astype('f4').ravel())
    me.polygons.foreach_set('use_smooth',np.ones(len(me.polygons),bool)); me.update()
    if n is not None: me.normals_split_custom_set_from_vertices((n/np.linalg.norm(n,axis=1,keepdims=True)).tolist())
    o=bpy.data.objects.new(ten,me); bpy.context.scene.collection.objects.link(o); return o
def sach(): bpy.ops.wm.read_factory_settings(use_empty=True)
def xuongtg(m):
    # ma trận xương ở tư thế gốc, trục web
    M=[]
    def q2(q): x,y,z,w=q; return np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])
    L={}
    def g(i):
        if i in L: return L[i]
        b=m['bones'][i]; a=np.eye(4); a[:3,:3]=q2(b['r']); a[:3,3]=b['t']; L[i]=g(b['parent'])@a if b['parent']>=0 else a; return L[i]
    return {b['name']:g(i) for i,b in enumerate(m['bones'])}
