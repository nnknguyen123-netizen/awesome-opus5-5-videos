# python thap.py <web> <tên>:<cao>:<chỗ cắt 0..1> ... : tháp từ t/v_*/uv.npz thành <tên>.{json,bin}, tách đế đứng yên (d) và thân xoay (f), kèm bốn ảnh bề mặt
import sys,json,numpy as np; from PIL import Image; H='/tmp/claude-0/s/382149440108/scratchpad/hy/t/'; W=sys.argv[1]
for a in sys.argv[2:]:
    t,h,c=a.split(':'); h,c=float(h),float(c); vk='v5_'+t[:-1] if t[-1]=='5' else 'v_'+t; z=np.load(f'{H}{vk}/uv.npz'); v,n,F,uv=z['v'].astype(float),z['n'],z['f'].astype(int),z['uv']; y=v[:,1]; de=v[y<c*.5]; v[:,0]-=(de[:,0].min()+de[:,0].max())/2; v[:,2]-=(de[:,2].min()+de[:,2].max())/2; v*=h
    top=v[F][:,:,1].mean(1)>c*h; o=b''; I={}
    for k,x,d in (('p',v,'<f4'),('n',np.c_[n*127,np.zeros(len(n))],'i1'),('u',np.clip(uv,0,1)*65535,'<u2'),('d',F[~top],'<u2'),('f',F[top],'<u2')): x=np.asarray(x); x=(x if d=='<f4' else np.round(x)).astype(d).ravel(); o+=b'\0'*(-len(o)%4); I[k]=[len(o),int(x.size)]; o+=x.tobytes()
    json.dump(I|dict(bytes=len(o)),open(f'{W}/{t}.json','w'),separators=(',',':')); open(f'{W}/{t}.bin','wb').write(o); print(t,len(v),(~top).sum(),top.sum(),v.min(0).round(2),v.max(0).round(2))
    for k,q,s in (('mau',86,512),('noi',82,512),('pbr',80,256),('sang',80,256)): Image.open(f'{H}{vk}/{k}.jpg').resize((s,s),Image.LANCZOS).save(f'{W}/{vk}-{k}.jpg',quality=q)
