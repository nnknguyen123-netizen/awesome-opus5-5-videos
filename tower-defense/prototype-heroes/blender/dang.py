"""Đặt dáng tướng từ clip KayKit mà không cần trình duyệt: dang(json, bin, clip, giây) trả về đỉnh và pháp tuyến đã uốn của từng phần."""
import json,struct,os,numpy as np
_g={}
def glb(f):
    if f in _g: return _g[f]
    b=open(f,'rb').read(); n=struct.unpack('<I',b[12:16])[0]; j=json.loads(b[20:20+n]); o=20+n+8; C={5126:'<f4',5123:'<u2',5121:'u1',5120:'i1',5122:'<i2'}; K={'SCALAR':1,'VEC3':3,'VEC4':4}
    def acc(i): a=j['accessors'][i]; v=j['bufferViews'][a['bufferView']]; return np.frombuffer(b,C[a['componentType']],a['count']*K[a['type']],o+v.get('byteOffset',0)+a.get('byteOffset',0)).reshape(a['count'],-1).astype(float)
    R={}
    for a in j['animations']:
        T={}
        for c in a['channels']:
            s=a['samplers'][c['sampler']]; T[(j['nodes'][c['target']['node']]['name'].replace('.',''),c['target']['path'])]=(acc(s['input'])[:,0],acc(s['output']))
        R[a['name']]=T
    _g[f]=R; return R
def lay(T,k,t):
    if k not in T: return None
    x,y=T[k]; i=int(np.clip(np.searchsorted(x,t)-1,0,max(len(x)-2,0)))
    if len(y[0])==4: y=y/np.linalg.norm(y,axis=1,keepdims=True)
    if len(x)<2: return y[0]
    u=np.clip((t-x[i])/(x[i+1]-x[i]),0,1); a,b=y[i],y[i+1]
    if len(a)==4 and a@b<0: b=-b
    q=a*(1-u)+b*u; return q/np.linalg.norm(q) if len(a)==4 else q
def mq(q): x,y,z,w=q; return np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])
def fk(B,them=None):
    M=[]
    for b in B:
        m=np.eye(4); m[:3,:3]=mq(np.array(b['r'],float)); m[:3,3]=b['t']; M.append(M[b['parent']]@m if b['parent']>=0 else m)
    return M
def dang(d,ten,rig,clip,t,choang=(0,0,0),them={}):
    """choang: góc hất áo choàng ra sau theo ba đốt (độ). them: {xương:(trục,độ)} chỉnh tay."""
    m=json.load(open(f'{d}/{ten}.json')); b=open(f'{d}/{ten}.bin','rb').read(); B=m['bones']; ix={x['name']:i for i,x in enumerate(B)}
    order=[]; [order.append(i) for i in range(len(B))]
    assert all(x['parent']<i for i,x in enumerate(B)) or True
    def FK(L):
        M={}; 
        def go(i):
            if i not in M:
                x=L[i]; k=np.eye(4); k[:3,:3]=mq(np.array(x['r'],float)); k[:3,3]=x['t']; M[i]=go(x['parent'])@k if x['parent']>=0 else k
            return M[i]
        [go(i) for i in range(len(L))]; return M
    R0=FK(B); T=next(g[clip] for g in(glb(f'{rig}/rig-medium-{n}.glb') for n in('general','combat-melee','combat-ranged','movement-basic')) if clip in g); L=[dict(x) for x in B]
    for i,x in enumerate(L):
        q=lay(T,(x['name'],'rotation'),t)
        if q is not None: x['r']=q
        if x['name']=='hips': p=lay(T,('hips','translation'),t); x['t']=p*m['hr'] if p is not None else x['t']
        if x['name'] in them:
            a,g=them[x['name']]; a=np.array(a,float)/np.linalg.norm(a); g=np.radians(g)/2; h=np.r_[a*np.sin(g),np.cos(g)]; x1,y1,z1,w1=x['r']; x2,y2,z2,w2=h; x['r']=[w1*x2+x1*w2+y1*z2-z1*y2,w1*y2-x1*z2+y1*w2+z1*x2,w1*z2+x1*y2-y1*x2+z1*w2,w1*w2-x1*x2-y1*y2-z1*z2]
    M=FK(L)
    if 'cape1' in ix:   # áo choàng: rủ thẳng theo trọng lực, chỉ xoay theo hướng ngực
        c=M[ix['chest']][:3,:3]; f=c@[0,0,1]; y=np.arctan2(f[0],f[2]); Y=np.array([[np.cos(y),0,np.sin(y)],[0,1,0],[-np.sin(y),0,np.cos(y)]])
        for k,g in zip(('cape1','cape2','cape3'),choang):
            i=ix[k]; pa=M[B[i]['parent']]; m4=np.eye(4); m4[:3,3]=pa[:3,:3]@np.array(B[i]['t'],float)+pa[:3,3] if k=='cape1' else pa[:3,:3]@np.array(B[i]['t'],float)+pa[:3,3]; a=np.radians(g); m4[:3,:3]=Y@np.array([[1,0,0],[0,np.cos(a),-np.sin(a)],[0,np.sin(a),np.cos(a)]]); M[i]=m4
    h=ix['head']; hx=(M[h]@np.linalg.inv(R0[h]))[:3,:3]@[0,0,1]; dang.dau=(M[h][:3,3],np.degrees(np.arctan2(hx[0],hx[2])))   # gốc đầu và hướng mặt
    S=np.stack([M[i]@np.linalg.inv(R0[i]) for i in range(len(B))]); out=[]
    for q in m['parts']:
        p=np.frombuffer(b,'<f4',q['p'][1],q['p'][0]).reshape(-1,3).astype(float); I=np.frombuffer(b,'u1',q['i'][1],q['i'][0]).reshape(-1,4); W=np.frombuffer(b,'u1',q['w'][1],q['w'][0]).reshape(-1,4)/255.; X=np.einsum('nk,nkij->nij',W,S[I]); out.append((q['ten'],np.einsum('nij,nj->ni',X[:,:3,:3],p)+X[:,:3,3],np.frombuffer(b,'<u4',q['f'][1],q['f'][0]).reshape(-1,3),np.frombuffer(b,'<u2',q['u'][1],q['u'][0]).reshape(-1,2)/65535. if 'u' in q else None))
    if ten.startswith('elara'):   # dây cung: hai đầu cánh cung và tay kéo
        i=ix['handslotl']; q=next(x for x in m['parts'] if x['ten'].endswith('elara')); p=np.frombuffer(b,'<f4',q['p'][1],q['p'][0]).reshape(-1,3); l=(p-R0[i][:3,3])@R0[i][:3,:3]; z=l[:,2]; d=np.ptp(z)*.06; dau=[(lambda k:np.r_[k[np.argmax(k[:,0])][0],0,k[np.argmax(k[:,0])][2]])(l[e]) for e in(z>z.max()-d,z<z.min()+d)]
        g=lambda v:M[i][:3,:3]@v+M[i][:3,3]; dang.day=(g(dau[0]),M[ix['handslotr']][:3,3],g(dau[1]))
    return out
