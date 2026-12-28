# python vk3.py <thư mục web> <tên> ...: gói riêng vũ khí thức tỉnh cho thân thường → <web>/<tên>3.{json,bin} (dùng từ 3 sao)
import os,sys,json; H='/tmp/claude-0/s/382149440108/scratchpad/hy'; sys.path[:0]=[H+'/chay',H]
import numpy as np; os.chdir(H); from ve import KIEU
def qm(q): x,y,z,w=q; return np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])
def rot(k,t): c,s=np.cos(t),np.sin(t); a,b=[(1,2),(2,0),(0,1)][k]; R=np.eye(3); R[a,a]=R[b,b]=c; R[a,b]=-s; R[b,a]=s; return R
W=sys.argv[1]
for t in sys.argv[2:]:
    m=json.load(open(f'{W}/{t}.json')); B=m['bones']; w={}
    def the(i):
        if i in w: return w[i]
        b=B[i]; R,p=qm(b['r']),np.array(b['t'],float)
        if b['parent']>=0: R0,p0=the(b['parent']); R,p=R0@R,R0@p+p0
        w[i]=(R,p); return w[i]
    nm=[b['name'] for b in B]; out=bytearray(); info=[]
    for f_,q,ln,go,xo,do in KIEU[t+'5']['vk']:
        s=nm.index('handslot'+q); R,p0=the(s); Z=np.load(f't/{f_}/uv.npz'); p=Z['v'].astype(float)*ln; p[:,1]-=go*ln; r=np.eye(3)
        for k,a in enumerate(xo): r=rot(k,np.radians(a))@r
        n=Z['n']@(R@r).T; N=len(p); d={'ten':f_}
        A=dict(p=((p@r.T+np.array(do,float))@R.T+p0).astype('<f4'),n=(np.c_[n/np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-6),np.zeros(N)]*127).round().astype('i1'),i=np.tile([s,0,0,0],(N,1)).astype('u1'),w=np.tile([255,0,0,0],(N,1)).astype('u1'),f=Z['f'].astype('<u4').ravel(),u=(Z['uv']*65535).round().clip(0,65535).astype('<u2'))
        for k,a in A.items(): out+=b'\0'*(-len(out)%4); x=a.tobytes(); d[k]=[len(out),a.size]; out+=x
        info.append(d)
    json.dump(dict(bytes=len(out),parts=info),open(f'{W}/{t}3.json','w'),separators=(',',':')); open(f'{W}/{t}3.bin','wb').write(out); print(t,len(out)//1024,'KB')
