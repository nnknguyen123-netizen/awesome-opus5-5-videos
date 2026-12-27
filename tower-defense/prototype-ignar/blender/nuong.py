# nướng bóng khe (AO) bằng Cycles cho thân và áo choàng, rồi trộn vào ảnh
import sys,cv2,time; sys.path.insert(0,'.')
from chung import *; import chung; from scipy import ndimage as nd
chung.W=__file__.rsplit('/',1)[0]+'/' if '/' in __file__ else './'; m,P=chung.doc('ignar'); W0='/lam/doi/web/'
def ao(ten,khac,sz,sp,kc):
    sach(); sc=bpy.context.scene; q=P[ten]; o=luoi(ten,B(q['p'].astype(float)),q['f'],q['u']/65535,n=B(q['n'][:,:3].astype(float)))
    for k in khac: luoi(k,B(P[k]['p'].astype(float)),P[k]['f'])
    im=bpy.data.images.new('ao',sz,sz,float_buffer=True); a=bpy.data.materials.new('a'); a.use_nodes=True; t=a.node_tree.nodes.new('ShaderNodeTexImage'); t.image=im; a.node_tree.nodes.active=t; o.data.materials.append(a)
    w=bpy.data.worlds.new('w'); sc.world=w; w.light_settings.distance=kc; sc.render.engine='CYCLES'; sc.cycles.samples=sp; sc.cycles.use_denoising=False; bpy.context.view_layer.objects.active=o; o.select_set(True); T=time.time()
    bpy.ops.object.bake(type='AO',margin=12); z=np.empty(sz*sz*4,'f4'); im.pixels.foreach_get(z); z=z.reshape(sz,sz,4)[::-1,:,0]; print(ten,time.time()-T,'s',z.mean()); return z
bt=np.load('ao.npz')['t'] if 'giu' in sys.argv else cv2.bilateralFilter(ao('than',[],2048,48,.22).astype('f4'),7,.2,3)
bc=ao('choang',[],2048,32,.12); bc=cv2.GaussianBlur(bc.astype('f4'),(0,0),3)
np.savez('ao.npz',t=bt,c=bc)
