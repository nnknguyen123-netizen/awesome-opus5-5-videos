# dùng chung cho các bước Blender. Đặt LAM = thư mục làm việc, WEB = thư mục có <tên>.json/.bin gốc
import os,json,numpy as np
LAM=os.environ.get('LAM','./'); WEB=os.environ.get('WEB','web/'); T3=os.environ.get('T3','t/')
DT=dict(p='<f4',n='i1',i='u1',w='u1',f='<u4',u='<u2',c='u1'); SH=dict(p=3,n=4,i=4,w=4,f=3,u=2,c=4)
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((np.asarray(x,float)-a)/(b-a),0,1))
def doc(k,W=None):
    W=W or WEB; m=json.load(open(W+k+'.json')); b=open(W+k+'.bin','rb').read(); P=[]
    for q in m['parts']: P.append((q['ten'],{a:np.frombuffer(b,DT[a],q[a][1],q[a][0]).reshape(-1,SH[a]).copy() for a in DT if a in q}))
    return m,P
def ghi(duong,m,P):
    out=b''; info=[]
    for ten,d in P:
        e={'ten':ten}
        for a in d: out+=b'\0'*(-len(out)%4); r=d[a].astype(DT[a]).ravel(); e[a]=[len(out),int(r.size)]; out+=r.tobytes()
        info.append(e)
    json.dump(dict(m,bytes=len(out),parts=info),open(duong+'.json','w'),separators=(',',':')); open(duong+'.bin','wb').write(out)
B=lambda v:np.stack([v[:,0],-v[:,2],v[:,1]],1); Y=lambda v:np.stack([v[:,0],v[:,2],-v[:,1]],1)   # web <-> blender
def luoi(ten,v,f,uv=None,n=None):
    import bpy
    me=bpy.data.meshes.new(ten); me.from_pydata(v.tolist(),[],f.tolist())
    if uv is not None:
        l=me.uv_layers.new(name='uv'); i=np.empty(len(me.loops),int); me.loops.foreach_get('vertex_index',i); q=uv[i].copy(); q[:,1]=1-q[:,1]; l.data.foreach_set('uv',q.astype('f4').ravel())
    me.polygons.foreach_set('use_smooth',np.ones(len(me.polygons),bool)); me.update()
    if n is not None: me.normals_split_custom_set_from_vertices((n/np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-6)).tolist())
    o=bpy.data.objects.new(ten,me); bpy.context.scene.collection.objects.link(o); return o
def sach(): import bpy; bpy.ops.wm.read_factory_settings(use_empty=True)
def xuong(m):
    # ma trận xương ở tư thế gốc, trục web
    q2=lambda q:(lambda x,y,z,w:np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]]))(*q); L={}
    def g(i):
        if i in L: return L[i]
        b=m['bones'][i]; a=np.eye(4); a[:3,:3]=q2(b['r']); a[:3,3]=b['t']; L[i]=g(b['parent'])@a if b['parent']>=0 else a; return L[i]
    return {b['name']:g(i) for i,b in enumerate(m['bones'])}
def ao(d,khac,sz,sp,kc):
    """nướng bóng khe bằng Cycles. d: phần lưới, khac: các lưới che thêm"""
    import bpy
    sach(); sc=bpy.context.scene; o=luoi('a',B(d['p'].astype(float)),d['f'],d['u']/65535,n=B(d['n'][:,:3].astype(float)))
    for k in khac: luoi('k',B(k['p'].astype(float)),k['f'])
    im=bpy.data.images.new('ao',sz,sz,float_buffer=True); a=bpy.data.materials.new('a'); a.use_nodes=True; t=a.node_tree.nodes.new('ShaderNodeTexImage'); t.image=im; a.node_tree.nodes.active=t; o.data.materials.append(a)
    w=bpy.data.worlds.new('w'); sc.world=w; w.light_settings.distance=kc; sc.render.engine='CYCLES'; sc.cycles.samples=sp; sc.cycles.use_denoising=False; bpy.context.view_layer.objects.active=o; o.select_set(True)
    bpy.ops.object.bake(type='AO',margin=12); z=np.empty(sz*sz*4,'f4'); im.pixels.foreach_get(z); return z.reshape(sz,sz,4)[::-1,:,0].copy()
