"""Sửa khớp hông và gối của Ignar: khớp gối về giữa miếng giáp gối, chia lại trọng số đùi và cẳng.
python goi.py <thư mục web gốc> <thư mục rig> <thư mục web ra> ..."""
import sys,os,json; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import numpy as np; from dang import mq,dang
G,RIG=sys.argv[1],sys.argv[2]; t='ignar'; HONG,GOI=1.065,.595
m=json.load(open(f'{G}/{t}.json')); b=bytearray(open(f'{G}/{t}.bin','rb').read()); B=m['bones']; ix={x['name']:i for i,x in enumerate(B)}
def the(B):
    M={}
    def go(i):
        if i not in M:
            x=B[i]; k=np.eye(4); k[:3,:3]=mq(np.array(x['r'],float)); k[:3,3]=x['t']; M[i]=go(x['parent'])@k if x['parent']>=0 else k
        return M[i]
    return [go(i) for i in range(len(B))]
def qr(R):
    w=np.sqrt(max(0,1+R[0,0]+R[1,1]+R[2,2]))/2
    if w>.1: return [(R[2,1]-R[1,2])/4/w,(R[0,2]-R[2,0])/4/w,(R[1,0]-R[0,1])/4/w,w]
    i=int(np.argmax(np.diag(R))); j,k=(i+1)%3,(i+2)%3; s=np.sqrt(1+R[i,i]-R[j,j]-R[k,k])*2; q=[0]*4; q[i]=s/4; q[j]=(R[j,i]+R[i,j])/s; q[k]=(R[k,i]+R[i,k])/s; q[3]=(R[k,j]-R[j,k])/s; return q
def quay(a,c):   # phép quay ngắn nhất đưa hướng a về hướng c
    a,c=a/np.linalg.norm(a),c/np.linalg.norm(c); v=np.cross(a,c); K=np.array([[0,-v[2],v[1]],[v[2],0,-v[0]],[-v[1],v[0],0]]); return np.eye(3)+K+K@K/(1+a@c)
q=m['parts'][0]; g=lambda k,d,n:np.frombuffer(b,d,q[k][1],q[k][0]).reshape(-1,n)
p=g('p','<f4',3).astype(float); I=g('i','u1',4).copy(); W=g('w','u1',4)/255.; M=the(B); N={i:x.copy() for i,x in enumerate(M)}
for s,sg in(('l',1),('r',-1)):
    h,k,a=[ix[n+s] for n in('upperleg','lowerleg','foot')]; H,K,A=[M[i][:3,3] for i in(h,k,a)]
    v=p[(p[:,0]*sg>.03)&(np.abs(p[:,1]-GOI)<.04)&(W[:,None,:]*(I[:,None,:]==np.array([h,k])[None,:,None])).sum((1,2)).__gt__(.5)]
    K2=np.array([(v[:,0].min()+v[:,0].max())/2,GOI,(v[:,2].min()+v[:,2].max())/2-.004]); H2=np.array([H[0]+.012*sg,HONG,H[2]]); print(s,'gối',K.round(3),'→',K2.round(3),'hông',H.round(3),'→',H2.round(3))
    N[h][:3,:3]=quay(K-H,K2-H2)@M[h][:3,:3]; N[h][:3,3]=H2; N[k][:3,:3]=quay(A-K,A-K2)@M[k][:3,:3]; N[k][:3,3]=K2
    # trọng số: gộp đùi + cẳng rồi chia lại. Mặt trước cả miếng giáp gối đi theo cẳng, mặt sau chuyển mềm quanh khớp
    wd=(W*((I==h)|(I==k))).sum(1); u=A-K2; u/=np.linalg.norm(u); d=(p-K2)@u; f=np.clip((p[:,2]-K2[2])/.09,-1,1); tam=-.055*np.clip(f+.2,0,1); r=.045; x=np.clip((d-tam+r)/(2*r),0,1); x=x*x*(3-2*x)
    for j in np.where(wd>.004)[0]:
        c={}
        for ii,ww in zip(I[j],W[j]):
            if ii not in(h,k) and ww>0: c[ii]=c.get(ii,0)+ww
        c[h]=wd[j]*(1-x[j]); c[k]=wd[j]*x[j]; e=sorted(c.items(),key=lambda z:-z[1])[:4]; e+=[(0,0.)]*(4-len(e)); I[j]=[z[0] for z in e]; W[j]=np.array([z[1] for z in e])/sum(z[1] for z in e)
for i,x in enumerate(B):
    if x['name'][:5] in('upper','lower','foot'+'l','footr') and 'leg' in x['name'] or x['name'] in('footl','footr'):
        L=np.linalg.inv(N[x['parent']])@N[i]; x['t']=[round(float(v),6) for v in L[:3,3]]; x['r']=[round(float(v),6) for v in qr(L[:3,:3])]
M2=the(B); print('lệch xương',max(np.abs(M2[i]-N[i]).max() for i in range(len(B))))
w=np.round(W*255).astype(int); w[np.arange(len(w)),w.argmax(1)]+=255-w.sum(1)
b[q['i'][0]:q['i'][0]+q['i'][1]]=I.astype('u1').tobytes(); b[q['w'][0]:q['w'][0]+q['w'][1]]=w.astype('u1').tobytes()
def chan(d): return np.mean([dang(d,t,RIG,c,s)[0][1][:,1].min() for c,s in(('Melee_2H_Idle',.1),('Melee_2H_Idle',.6),('Idle_A',.3))])
c0=chan(G)
def ghi(d): json.dump(m,open(f'{d}/{t}.json','w'),separators=(',',':')); open(f'{d}/{t}.bin','wb').write(b)
D=sys.argv[3:]
for _ in range(4): ghi(D[0]); e=chan(D[0])-0; m['hr']-=e/.40; print('hr',round(m['hr'],4),'gót',round(float(e),4),'cũ',round(float(c0),4))
[ghi(d) for d in D]
