# python vukhi.py tach <tên> <ảnh> ...  rồi khoi.py, rồi python vukhi.py mau <tên> ...
import os,sys,time; os.chdir('/tmp/claude-0/s/382149440108/scratchpad/hy'); sys.path.insert(0,'chay')
import numpy as np,cv2,trimesh,xatlas,fast_simplification as fs; from scipy import ndimage as nd; from scipy.spatial import cKDTree
KL={'v_vesna':dict(thep=.7,sang=[(125,160,120,150)]),'v_seraphine':dict(vang=.8,sang=[(92,125,140,150)]),'v_volkar':dict(thep=.8,sang=[(88,118,130,170)]),'v_yselda':dict(thep=.5,sang=[(88,112,90,190)]),'v_mira':dict(vang=.6,sang=[(35,80,120,110)]),'v_borin':dict(vang=.8,thep=.7),'v_roland':dict(vang=.8,thep=.9),'v_khien':dict(vang=.8,thep=.85),'v_elara':dict(vang=.7),'v_torvald':dict(thep=.75),'v_finn':dict(thep=.85),'v_tobin':dict(thep=.7),'v_chua':dict(thep=.75,sang=[(0,10,205,185)]),'v_tuky':dict(thep=.8,sang=[(92,118,105,175)]),'v_quy':dict(thep=.7,sang=[(3,28,190,185)])}
DAY={'v_tobin':.42}; NGANG={'v_borin'}; TRI={'v_mira':2500,'v_khien':4000,'v_vesna':3000}
if sys.argv[1]=='tach':
    import torch; from mang import N; from chuan import nen
    net=N(); k=torch.load('w/esr.pth',map_location='cpu',weights_only=True); net.load_state_dict(k.get('params_ema',k)); net.eval(); torch.set_num_threads(4)
    for a in sys.argv[2:]:
        t,f=a.split('='); im=cv2.imread(f).astype(np.float32)
        if t in NGANG: im=cv2.rotate(im,cv2.ROTATE_90_COUNTERCLOCKWISE)
        m=cv2.imread(f'zi_ra/{t}.mask.png',0); m=(cv2.rotate(m,cv2.ROTATE_90_COUNTERCLOCKWISE) if t in NGANG else m)>127; ys,xs=np.where(m); y0,y1,x0,x1=max(0,ys.min()-10),ys.max()+11,max(0,xs.min()-10),xs.max()+11; q=im[y0:y1,x0:x1]/255; h,w=q.shape[:2]; s=2; o=np.zeros((h*4,w*4,3),np.float32)
        for y in range(0,h,192):
            b0,b1=max(0,y-16),min(h,y+208)
            with torch.inference_mode(),torch.autocast('cpu',dtype=torch.bfloat16): r=net(torch.from_numpy(q[b0:b1,:,::-1].copy()).permute(2,0,1)[None]).float()[0].permute(1,2,0).numpy()[...,::-1]
            e=min(h,y+192); o[y*4:e*4]=r[(y-b0)*4:(e-b0)*4]
        o=cv2.resize(o.clip(0,1)*255,(w*s,h*s),interpolation=cv2.INTER_AREA); al=cv2.GaussianBlur(cv2.resize(m[y0:y1,x0:x1].astype(np.float32),(w*s,h*s),interpolation=cv2.INTER_CUBIC),(0,0),1.5).clip(0,1)*255; I=np.dstack([o,al]).round().astype(np.uint8); os.makedirs('t/'+t,exist_ok=True); cv2.imwrite(f't/{t}/vk4.png',I); f=min(1,1100/max(I.shape[:2])); J=cv2.resize(I,None,fx=f,fy=f,interpolation=cv2.INTER_AREA); cv2.imwrite(f't/{t}/vk_front.png',J); cv2.imwrite(f't/{t}/vk_back.png',J[:,::-1]); print(t,I.shape)
else:
    from mau3 import phu,chat
    for t in sys.argv[2:]:
        T0=time.time(); P=lambda *a:print(t,f'{time.time()-T0:.0f}s',*a,flush=True); I=cv2.imread(f't/{t}/vk4.png',-1); ys,xs=np.where(I[...,3]>128); H=ys.max()-ys.min(); m=trimesh.load(f't/{t}/vk.ply',process=False); cc=trimesh.graph.connected_components(m.face_adjacency,nodes=np.arange(len(m.faces)),min_len=800); m.update_faces(np.concatenate(cc)); m.remove_unreferenced_vertices(); v=np.array(m.vertices); lo,hi=v.min(0),v.max(0); s=1/(hi[1]-lo[1]); sx=(xs.max()-xs.min())/H/(hi[0]-lo[0]); P('x/y',round(sx/s,3)); xc=(xs.max()+xs.min())/2
        v=np.stack([(v[:,0]-(lo[0]+hi[0])/2)*sx,(v[:,1]-lo[1])*s,(v[:,2]-(lo[2]+hi[2])/2)*s*DAY.get(t,1)],1); n0=np.array(m.vertex_normals); a,b=fs.simplify(v.astype(np.float32),np.array(m.faces).astype(np.int32),target_count=TRI.get(t,5000)); _,i=cKDTree(v).query(a,k=4); n=n0[i].mean(1); n/=np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-6)
        S=1024; at=xatlas.Atlas(); at.add_mesh(a.astype(np.float32),b.astype(np.uint32),n.astype(np.float32)); po=xatlas.PackOptions(); po.resolution=S; po.padding=3; at.generate(xatlas.ChartOptions(),po); r,F,uv=at[0]; v,n,F=a[r].astype(float),n[r],F.astype(int)
        c,_,_,_=phu(v,n,F,uv,[(I,1),(I[:,::-1].copy(),-1)],1.,P,S,H,xc,ys.max(),occ=.01,flo=0.) if abs(xc-I.shape[1]/2)<3 else phu(v,n,F,uv,[(I,1)],1.,P,S,H,xc,ys.max(),occ=9,flo=0.)
        A=chat(c,KL.get(t,{})); [x.save(f't/{t}/{k}.jpg',quality=88) for x,k in zip(A,('mau','noi','pbr','sang'))]; np.savez(f't/{t}/uv.npz',v=v,n=n,f=F,uv=uv); mt=trimesh.visual.material.PBRMaterial(baseColorTexture=A[0],normalTexture=A[1],metallicRoughnessTexture=A[2],emissiveTexture=A[3],emissiveFactor=[1,1,1],metallicFactor=1.,roughnessFactor=1.); trimesh.Trimesh(v-[0,.5,0],F,vertex_normals=n,process=False,visual=trimesh.visual.TextureVisuals(uv=np.stack([uv[:,0],1-uv[:,1]],1),material=mt)).export(f't/{t}/xem.glb'); P('xong',len(F))
