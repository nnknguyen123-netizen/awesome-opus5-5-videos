import os; os.environ['OPENBLAS_NUM_THREADS']='1'
import sys,json,numpy as np,time
from skimage.measure import marching_cubes
import fast_simplification as fs
from sdf import *
from pose import load,q2m
A=lambda *v:np.array(v,float)
RIG='web/rig-medium-general.glb'
def shell(d,t): return np.abs(d)-t
def band(f,g,v,k=4):
    c=f(g[::k,::k,::k]); ix=[np.minimum(np.round(np.arange(g.shape[a])/k).astype(int),c.shape[a]-1) for a in range(3)]
    d=c[np.ix_(*ix)].astype('f4'); m=np.abs(d)<v*k*1.4+.015; q=g[m]
    if len(q): d[m]=np.concatenate([f(x) for x in np.array_split(q,max(1,len(q)//150000))])
    return d
class Tuong:
    def __init__(s,id,sex='m',w=1.,mus=1.,tall=1.,head=1.,skin=('b98464','e3b591')):
        s.id=id; s.sex=sex; s.w=w; s.mus=mus; s.hz=head; s.skin=skin; s.parts=[]; s.B={}
        N=load(RIG)[0]['nodes'][:23]; s.N=N; s.nm=[n['name'] for n in N]; s.par={c:i for i,x in enumerate(N) for c in x.get('children',[])}
        T={n['name']:A(*n.get('translation',[0,0,0])) for n in N}
        a,b=.42*tall,.40*tall; T['hips'][1]=a+b+.144-.114
        for q,m in (('l',1),('r',-1)):
            T['upperleg.'+q][0]=(.105 if sex=='f' else .115)*m*w**.5; T['lowerleg.'+q][1]=a; T['foot.'+q][1]=b; T['upperarm.'+q][0]=(.165 if sex=='f' else .205)*m*w; T['lowerarm.'+q][1]=.285*tall**.5; T['wrist.'+q][1]=.255*tall**.5
        T['spine'][1]=.17; T['chest'][1]=.32*tall**.5; T['head'][1]=.25; T['upperarm.l'][1]=T['upperarm.r'][1]=.165; s.T=T; s.hr=T['hips'][1]/.406
        W={}
        def fk(i):
            if i in W: return W[i]
            M=np.eye(4); M[:3,:3]=q2m(N[i].get('rotation',[0,0,0,1])); M[:3,3]=T[s.nm[i]]
            if i in s.par and s.par[i]<23: M=fk(s.par[i])@M
            W[i]=M; return M
        for i in range(23): fk(i)
        s.W=W; J={s.nm[i]:W[i][:3,3] for i in range(23)}; s.J=J
        s.sh,s.el,s.wr,s.hd,s.hs=[J[k+'.l'] for k in ('upperarm','lowerarm','wrist','hand','handslot')]; s.hp,s.kn,s.ft,s.to=[J[k+'.l'] for k in ('upperleg','lowerleg','foot','toes')]
        s.hy=J['hips'][1]; s.sy=J['spine'][1]; s.cy=J['chest'][1]; s.H=J['head']; s.c=s.H+A(0,.15*head,.012)
        # xương phụ: áo choàng và tóc
        s.extra=[('cape1','chest',A(0,s.cy+.16,-.12)),('cape2','cape1',A(0,s.hy+.06,-.17)),('cape3','cape2',A(0,s.hy-.32,-.22)),('hair1','head',s.c+A(0,-.02,-.12)),('hair2','hair1',s.c+A(0,-.22,-.15))]
        s.names=s.nm+[e[0] for e in s.extra]
        s.seg=[('hips',(0,s.hy,0),(0,s.hy+.1,0),.17),('spine',(0,s.sy,0),(0,s.cy-.08,0),.17),('chest',(0,s.cy,0),(0,s.cy+.14,0),.19),('head',s.H+A(0,.04,0),s.H+A(0,.25,0),.1)]
        for q,m in (('l',1),('r',-1)):
            f=lambda v:np.array(v)*[m,1,1]
            s.seg+=[('upperarm.'+q,f(s.sh),f(s.el),.075),('lowerarm.'+q,f(s.el),f(s.wr),.06),('hand.'+q,f(s.wr+(s.hd-s.wr)*.6),f(s.hd+[.07,0,0]),.06),('upperleg.'+q,f(s.hp),f(s.kn),.1),('lowerleg.'+q,f(s.kn),f(s.ft),.075),('foot.'+q,f([s.ft[0],.07,s.ft[2]]),f([s.to[0],.05,s.to[2]]),.06),('toes.'+q,f([s.to[0],.05,s.to[2]+.03]),f([s.to[0],.05,s.to[2]+.1]),.06)]
    # ---------- cơ thể ----------
    def torso(s,p):
        q=ab(p); w=s.w
        if s.sex=='f':
            d=sm(.07,ell(q,(0,s.cy+.03,-.005),(.15*w,.17,.1)),ell(q,(0,s.sy+.06,0),(.108*w,.15,.08)),ell(q,(0,s.hy+.05,-.005),(.155*w,.14,.115)))
            d=sm(.03,d,ell(q,(.062*w,s.cy+.015,.07),(.06,.06,.055)))
        else:
            d=sm(.07,ell(q,(0,s.cy+.05,-.012),(.182*w,.17,.115*w)),ell(q,(0,s.sy+.13,.0),(.152*w,.2,.108*w)),ell(q,(0,s.hy+.06,0),(.148*w,.14,.112*w))); d=sm(.05,d,ell(q,(.078*w,s.cy+.075,.066*w),(.08*w,.055,.034)))
            if s.mus>1.3:
                for i in range(3): d=sm(.018,d,ell(q,(.036*w,s.sy+.02+i*.075,.094*w),(.034*w,.034,.02)))
        d=sm(.05,d,cap(q,(0,s.cy+.2,-.02),s.sh+[-.01,.0,0],.06,.055))
        return sm(.05,d,cap(q,(0,s.cy+.18,-.02),(0,s.H[1]+.06,.0),.054*w**.3*(1.12 if s.sex=='m' else .9),.05*(1.12 if s.sex=='m' else .9)))
    def arm(s,p):
        q=ab(p); m=s.mus*(.82 if s.sex=='f' else 1.); d=sm(.03,cap(q,s.sh,s.el,.062*m,.05*m),ell(q,s.sh+[.02,.005,0],(.085*m,.075*m,.075*m)),ell(q,(s.sh+s.el)/2+[0,.012,.015],(.1,.055*m,.055*m)))
        return sm(.03,d,cap(q,s.el,s.wr,.05*m,.034*m),ell(q,s.el+[.07,.005,0],(.085,.05*m,.05*m)))
    def hand(s,p):
        q=ab(p); d=ell(q,s.hd+[.005,.004,0],(.055,.03,.043)); a=s.hs*[1,1,1]
        for i in range(4):
            z=(i-1.5)*.021; R=.027; an=np.linspace(2.5,-1.6,5); P=[a+[R*np.cos(t),R*np.sin(t),z] for t in an]
            for m,n in zip(P,P[1:]): d=np.minimum(d,cap(q,m,n,.0125))
        d=sm(.012,d,cap(q,s.hd+[.0,-.005,.035],a+[-.02,-.02,.03],.014,.012)); return sm(.015,d,cap(q,s.wr,s.hd,.033*(.85 if s.sex=='f' else 1)))
    def headf(s,p):
        q=ab(p); z=s.hz; c=s.c; o=lambda x,y,zz:c+A(x,y,zz)*z; f=s.sex=='f'
        d=sm(.04,ell(q,o(0,.035,-.012),A(.098,.112,.115)*z),ell(q,o(0,-.03,.03),A(.074 if f else .08,.092,.078)*z),cap(q,o(0,-.092,.062),o(.035,-.075,.035),(.022 if f else .03)*z))
        d=sm(.02,d,cap(q,o(.012,.035,.094),o(.055,.036,.078),.013*z),ell(q,o(.047,-.018,.072),A(.024,.018,.018)*z)); d=sub(.014,d,ell(q,o(.036,.008,.108),A(.024,.016,.018)*z))
        d=sm(.012,d,cap(q,o(0,.022,.098),o(0,-.02,.119),.007*z,.0115*z),ell(q,o(.011,-.024,.108),A(.0085,.007,.009)*z)); d=sm(.008,d,cap(q,o(0,-.0535,.101),o(.018,-.053,.093),.0075*z,.004*z),cap(q,o(0,-.0635,.099),o(.014,-.061,.093),.008*z,.004*z)); d=sub(.004,d,cap(q,o(0,-.0582,.111),o(.022,-.0565,.1),.0024*z))
        return sm(.012,d,sub(.008,ell(q,o(.1,.0,-.008),A(.016,.034,.022)*z,rot('y',.4)),ell(q,o(.112,.002,.0),A(.008,.02,.012)*z)))
    def legs(s,p,k=0.):
        q=ab(p); m=s.w**.5*(.95 if s.sex=='f' else 1.); return sm(.05,ell(q,(0,s.hy+.03,-.005),(.148*s.w,.11,.112*s.w**.7)),cap(q,s.hp+[0,-.02,0],s.kn,.09*m,.058*m),ell(q,(s.hp+s.kn)/2+[0,.05,.01],(.088*m,.19,.092*m)),cap(q,s.kn,s.ft,.056*m,.038*m),ell(q,s.kn+[0,-.12,-.018],(.055*m,.13,.06*m)))-k
    def boot(s,p,top=.3,cuff=True):
        q=ab(p); f=s.ft; a=A(f[0],.065,f[2]); t=A(s.to[0]+.005,.045,s.to[2]+.05); leg=cap(q,s.kn+[0,-.04,-.005],a,.074*s.w**.5,.052)
        d=sm(.03,np.maximum(leg,q[...,1]-top),cap(q,a+[0,-.005,-.035],t,.055,.05),ell(q,t,(.058,.045,.07))); d=np.maximum(d,-q[...,1]+.002); d=np.minimum(d,np.maximum(cap(q,a+[0,-.01,-.035],t,.064,.06),slab(q[...,1],0,.022)))
        if cuff: d=np.minimum(d,np.maximum(leg-.014,slab(q[...,1],top-.05,top+.005)))
        return d
    def eyes(s,p): return ell(ab(p),s.c+A(.0355,.006,.0815)*s.hz,A(.0205,.0145,.0175)*s.hz)
    # ---------- trang phục ----------
    def skirt(s,p,hem,R,folds=9,split=0.,top=None,amp=.012,flat=.82):
        top=top or s.hy+.13; y=p[...,1]; k=np.clip((top-y)/(top-hem),0,1); th=np.arctan2(p[...,0],p[...,2]/flat); r0=(.142 if s.sex=='f' else .162)*s.w
        rr=r0+(R-r0)*k**.75+amp*k*np.sin(th*folds+1.3*np.sin(th*2))+.004*np.sin(th*folds*2.7); d=(np.abs(np.hypot(p[...,0],p[...,2]/flat)-rr)-.0115)*.75; d=np.maximum(d,slab(y,hem+.012*np.sin(th*5),top))
        if split: d=np.maximum(d,np.where(p[...,2]>0,split*k-np.abs(p[...,0]),-1))
        return d
    def cape(s,p,hem=.18,w0=.17,w1=.36,z1=.27,rag=0.):
        y=p[...,1]; top=s.cy+.2; k=np.clip((top-y)/(top-hem),0,1); z=-(.105*s.w**.5+(z1-.1)*k**.8)+.05*np.clip(np.abs(p[...,0])/.2,0,2)**2*(1-k*.8)*.8+.016*k*np.sin(p[...,0]*34+2*np.sin(p[...,0]*9)); wd=w0*s.w+(w1-w0)*k
        d=np.maximum((np.abs(p[...,2]-z)-.009)*.8,np.abs(p[...,0])-wd); return np.maximum(d,slab(y,hem+rag*np.abs(np.sin(p[...,0]*23))+.01*np.sin(p[...,0]*13),top))
    def hairbase(s,p,t=.014,line=.062):
        z=s.hz;c=s.c;q=ab(p); d=ell(q,c+A(0,.038,-.016)*z,A(.105+t,.118+t,.12+t)*z); f=ell(q,c+A(0,-.045,.115)*z,A(.085,line+.045+.0,.1)*z); d=sub(.02,d,f); d=np.maximum(d,-(p[...,1]-c[1]+.085*z)-.0); return d
    def strands(s,p,k=95): r=np.stack([p[...,0]*k,p[...,1]*9,p[...,2]*k*.85],-1); return .0062*noise(r,1)+.002*noise(r*.35,1,1)
    def beard(s,p,L=.12,W=.062):
        z=s.hz;c=s.c;q=ab(p); d=sm(.03,ell(q,c+A(0,-.092,.055)*z,A(W+.012,.05,.052)*z),cap(q,c+A(0,-.1,.072)*z,c+A(0,-.1-L,.085)*z,W*z,.014)); d=sm(.02,d,cap(q,c+A(.078,-.02,.025)*z,c+A(.05,-.085,.05)*z,.014,.03)); d=sub(.012,d,ell(q,c+A(0,-.056,.118)*z,A(.026,.011,.022)*z)); return sm(.006,d,cap(q,c+A(.004,-.04,.114)*z,c+A(.05,-.066,.088)*z,.0125,.006))
    def plate(s,p,t=.022):
        q=ab(p); d=s.torso(p)-t; ridge=.016*np.exp(-(q[...,0]/.03)**2)*(p[...,2]>0); d=np.maximum(d-ridge,slab(q[...,1],s.sy+.02,s.cy+.165)); d=np.maximum(d,-(ln((q-s.sh)[...,1:],axis=-1)-.075)*(q[...,0]>.1)-9*(q[...,0]<=.1)); 
        for y in (0,.055,.11): d=np.minimum(d,np.maximum(s.torso(p)-t-.004-y*.08,slab(q[...,1],s.sy+.0-y,s.sy+.05-y)))
        return d
    def pauldron(s,p,r=.12,n=3,spike=0):
        q=ab(p); d=9*np.ones(q.shape[:-1]); S=s.sh+[.012,.012,0]
        for i in range(n):
            ox,oy,k=[(.06,-.035,.88),(.025,.0,.96),(-.012,.025,1.03)][3-n+i]; e=ell(q,S+[ox,oy,0],A(r*.86,r*.86,r)*k); nn=(q[...,0]-S[0]-ox)*-.45+(q[...,1]-S[1]-oy)*.9; d=np.minimum(d,np.maximum(shell(e,.0085),-(nn-.004))); d=np.minimum(d,np.maximum(np.abs(e)-.0135,np.abs(nn-.011)-.0085))
        if spike:
            for a in (0,.7,-.7): b=S+A(-.01,.95*r*np.cos(a)+.02,r*np.sin(a)); d=np.minimum(d,cap(q,b,b+A(.05,np.cos(a)*spike,np.sin(a)*spike),.02,.002))
        return d
    def bracer(s,p,t=.014): q=ab(p); d=np.maximum(s.arm(p)-t,slab(q[...,0],s.el[0]+.045,s.wr[0]-.005)); e=np.maximum(s.arm(p)-t-.007,np.minimum(np.abs(q[...,0]-s.el[0]-.05),np.abs(q[...,0]-s.wr[0]+.012))-.009); return np.minimum(d,e)
    def greave(s,p,t=.016): q=ab(p); l=cap(q,s.kn+[0,-.02,.004],s.ft+[0,.03,.006],.066*s.w**.5,.05); d=np.maximum(shell(l-t*.6,.007),np.maximum(-(q[...,2]-s.kn[2]+.02),slab(q[...,1],.13,s.kn[1]-.01))); return np.minimum(d,ell(q,s.kn+[0,.0,.05],(.058,.068,.034)))
    def belt(s,p,th=.018,y=None,h=.028): y=y or s.hy+.1; return np.maximum(np.minimum(s.torso(p),s.legs(p))-th,np.abs(p[...,1]-y)-h)
    def tasset(s,p): q=ab(p); d=9*np.ones(q.shape[:-1]); 
    # ---------- ghép ----------
    def add(s,name,f,bb,kind,cols,bind='body',v=.013,red=.55,paint=None):
        if paint is not None and not str(bind).startswith('handslot'): red=min(red,.2); v*=.9
        s.parts.append((name,f,bb,kind,cols,bind,v,red,paint))
    def slot(s,q): i=s.nm.index('handslot.'+q); return s.W[i][:3,:3],s.W[i][:3,3]
    def weights(s,p,only=None,sig=.3):
        D=np.stack([cap(p,a,b,0)/r for n,a,b,r in s.seg],-1)
        for k,(n,*_) in enumerate(s.seg):
            if only and not any(n.startswith(o) for o in only): D[:,k]=99
            if n.endswith('.l'): D[:,k]+=9*(p[:,0]<-.012)
            if n.endswith('.r'): D[:,k]+=9*(p[:,0]>.012)
        x=(D-D.min(1,keepdims=True))/sig; w=np.exp(-x*x-x); o=np.argsort(-w,1)[:,:4]; w=np.take_along_axis(w,o,1); w[w<.03]=0; w/=w.sum(1,keepdims=True); return np.array([s.names.index(n) for n,*_ in s.seg])[o],w
    def chain(s,p,ks,ys,blend=.12):
        # ks: tên xương từ trên xuống, ys: độ cao khớp
        I=np.zeros((len(p),4),int); w=np.zeros((len(p),4)); pr=1.
        for j in range(len(ks)): I[:,j]=s.names.index(ks[j])
        t=[np.clip((y+blend/2-p[:,1])/blend,0,1) for y in ys]; t=[np.ones(len(p))]+t+[np.zeros(len(p))]
        for j in range(len(ks)): w[:,j]=np.clip(t[j]-t[j+1],0,1)
        return I,w/w.sum(1,keepdims=True)
    def bindw(s,b,p):
        z=lambda n:(np.pad(np.full((len(p),1),s.names.index(n)),((0,0),(0,3))),np.pad(np.ones((len(p),1)),((0,0),(0,3))))
        if b=='body': return s.weights(p)
        if isinstance(b,tuple): return s.weights(p,b)
        if b=='cape': return s.chain(p,['chest','cape1','cape2','cape3'],[s.cy+.17,s.hy+.06,s.hy-.32],.16)
        if b=='hair': return s.chain(p,['head','hair1','hair2'],[s.c[1]-.05,s.c[1]-.22],.1)
        if b=='skirt':
            I=np.zeros((len(p),4),int); w=np.zeros((len(p),4)); sd=np.clip(.5+p[:,0]*4.5,0,1); t=np.clip((s.hy+.06-p[:,1])/.42,0,1)*.78; lo=np.clip((s.kn[1]+.1-p[:,1])/.4,0,1)*.6; far=np.maximum(sd,1-sd); L=sd>.5
            I[:,0]=s.names.index('hips'); I[:,1]=np.where(L,s.names.index('upperleg.l'),s.names.index('upperleg.r')); I[:,2]=np.where(L,s.names.index('upperleg.r'),s.names.index('upperleg.l')); I[:,3]=np.where(L,s.names.index('lowerleg.l'),s.names.index('lowerleg.r'))
            w[:,0]=1-t; w[:,1]=t*far*(1-lo*.8); w[:,3]=t*far*lo*.8; w[:,2]=t*(1-far); return I,w
        if b=='shoulder':
            I=np.zeros((len(p),4),int); w=np.zeros((len(p),4)); I[:,0]=np.where(p[:,0]>0,s.names.index('upperarm.l'),s.names.index('upperarm.r')); I[:,1]=s.names.index('chest'); w[:,0]=.5; w[:,1]=.5; return I,w
        return z(b)
    def build(s,out):
        nz=[f for n,f,bb,k,c,b,v,r,pt in s.parts if not str(b).startswith('handslot') and k!='glow']; lo,hi=A(-1.15,-.05,-.5),A(1.15,s.c[1]+.45,.5); CV=.028; g=grid(lo,hi,CV); comb=np.minimum.reduce([band(f,g,CV,3) if 0 else f(g[...]) for f in nz]).astype('f4')
        at=lambda p:map_coordinates(comb,np.moveaxis((p-lo)/CV,-1,0),order=1,mode='nearest'); O={k:[] for k in 'pncmeiwf'}; base=0; rep=[]
        for name,f,bb,kind,cols,bind,v,red,paint in s.parts:
            l,h=np.array(bb[0],float)-.02,np.array(bb[1],float)+.02; g=grid(l,h,v); d=band(f,g,v)
            if d.min()>0 or d.max()<0: rep.append(name+':TRONG'); continue
            p,F,_,_=marching_cubes(d,0,spacing=(v,)*3); p=p+l
            if red: p,F=fs.simplify(p.astype('f4'),F.astype('i4'),target_reduction=red)
            p=p.astype(float); e=.004; n=np.stack([f(p+e*np.eye(3)[i])-f(p-e*np.eye(3)[i]) for i in range(3)],-1); n/=ln(n,axis=-1,keepdims=True)+1e-9
            c=np.cross(p[F[:,1]]-p[F[:,0]],p[F[:,2]]-p[F[:,0]])
            if (c*n[F[:,0]]).sum()<0: F=F[:,::-1]
            wp=str(bind).startswith('handslot'); edge=np.clip(1+f(p-n*.012)/.012,0,1)
            ao=np.ones(len(p)) if wp or kind=='glow' else np.clip((1-sum(k*np.clip(1-at(p+n*q)/q,0,1) for q,k in ((.035,.2),(.08,.4),(.18,.35))))*1.25,.16,1)
            N1=fbm(p,5); N2=noise(p,26,1); a,b=[hexc(x) for x in cols]; t=.5+.32*N1; m=0*N1; em=0*N1; r=.7+0*N1
            if kind=='skin': col=mix(a,b,.62+.12*N1); col=mix(col,hexc('b5533f'),.28*np.exp(-((np.abs(p[:,0])-.05)**2/.0007+(p[:,1]-s.c[1]+.03)**2/.0006))*(p[:,2]>.04)); r=.52+.04*N2; col,r=s.face(p,col,r)
            elif kind=='cloth': col=mix(a,b,t+.35*edge); r=.92+0*N1
            elif kind=='leather': col=mix(a,b,.4+.3*N1+.6*edge); r=.6-.1*edge
            elif kind=='metal': col=mix(a,b,.5+.3*N1); col=mix(col,A(.93,.93,.95),.55*edge); r=np.clip(.38+.1*N1-.12*edge,.16,.8); m=.92+0*N1
            elif kind=='gold': col=mix(hexc('8a5a1c'),hexc('e8b550'),.55+.2*N1+.4*edge); r=.3+.08*N1; m=.95+0*N1
            elif kind=='hair': r_=noise(np.stack([p[:,0]*95,p[:,1]*9,p[:,2]*80],-1),1); col=mix(a,b,.45+.32*r_+.12*N1); r=.48+0*N1
            elif kind=='wood': col=mix(a,b,.5+.35*noise(p*[60,8,60],1)); r=.7+0*N1
            elif kind=='fur': col=mix(a,b,.45+.4*noise(p*[95,26,95],1)); r=1.+0*N1
            elif kind=='bone': col=mix(a,b,.55+.25*N1+.3*edge); r=.45+0*N1
            elif kind=='glow': col=mix(a,b,.5+.4*N1+.3*edge); r=.2+0*N1; em=1.+0*N1
            elif kind=='gem': col=mix(a,b,.5+.4*N1+.5*edge); r=.08+0*N1; em=.35+0*N1
            elif kind=='eye':
                q=ab(p)-s.c; q=q/s.hz; dd=np.hypot(q[:,0]-.0335,q[:,1]-.0055); col=mix(hexc('f3ede4'),a,(dd<.0098)*1.); col=mix(col,b,(dd<.0085)*1.); col=mix(col,hexc('0a0606'),(dd<.0042)*1.); col=mix(col,A(1,1,1),(np.hypot(p[:,0]*np.sign(p[:,0])*1.-s.c[0]-.0365*s.hz,p[:,1]-s.c[1]-.0098*s.hz)<.0024)*1.); r=.12+0*N1; ao=np.clip(.5+(.02-q[:,1])*40,.45,1)
            if paint is not None:
                for mk,cc,mm,rr,ee in paint(p,n): mk=np.clip(mk,0,1)*1.; col=mix(col,hexc(cc),mk); m=m*(1-mk)+mm*mk; r=r*(1-mk)+rr*mk; em=em*(1-mk)+ee*mk
            col=np.clip(col*(1+.05*N2[:,None]),0,1)**2.2*(ao[:,None]**.85); I,w=s.bindw(bind,p)
            if wp: M,o=s.slot(bind[-1]); p=p@M.T+o; n=n@M.T
            for k,x in zip('pncmeiwf',(p,n,np.concatenate([col,np.clip(r,.05,1)[:,None]],1),np.clip(m,0,1),np.clip(em,0,1),I,w,F+base)): O[k].append(x)
            base+=len(p); rep.append(f'{name}:{len(F)//1000}k')
        O={k:np.concatenate(v) for k,v in O.items()}; bin=b''; info={}; lo=O['p'].min(0); sc=(O['p'].max(0)-lo).max()/65535
        for k,x in zip('pncmeiwf',[np.round((O['p']-lo)/sc).astype('<u2'),np.round(O['n']*127).astype('i1'),np.round(np.sqrt(np.clip(O['c'],0,1))*255).astype('u1'),np.round(O['m']*255).astype('u1'),np.round(O['e']*255).astype('u1'),O['i'].astype('u1'),np.round(O['w']*255).astype('u1'),O['f'].astype('<u4')]): bin+=b'\0'*(-len(bin)%4); info[k]=[len(bin),int(x.size)]; bin+=x.tobytes()
        bones=[dict(name=s.nm[i].replace('.',''),parent=s.par[i] if i in s.par and s.par[i]<23 else -1,t=np.round(s.T[s.nm[i]],5).tolist(),r=s.N[i].get('rotation',[0,0,0,1])) for i in range(23)]; pos={n:s.J[n] for n in s.nm}
        for n,pa,x in s.extra: bones.append(dict(name=n,parent=s.names.index(pa),t=np.round(x-pos[pa],5).tolist(),r=[0,0,0,1])); pos[n]=x
        open(out+'/'+s.id+'.bin','wb').write(bin); json.dump(dict(info=info,lo=lo.tolist(),sc=sc,hr=s.hr,top=float(s.c[1]+.13*s.hz),bones=bones),open(out+'/'+s.id+'.json','w'),separators=(',',':')); return f"{s.id}: {len(O['f'])} tam giác, {len(bin)//1024} KB | "+' '.join(rep)
    brow='3a2418'; lip=None
    def face(s,p,col,r):
        q=(ab(p)-s.c)/s.hz; f=p[:,2]>.05; lid=np.hypot((q[:,0]-.0355)/.0275,(q[:,1]-.0075)/.0205); col=mix(col,hexc('2a1510'),f*(lid<1.12)*(q[:,1]>.006)*(.8 if s.sex=='f' else .3)); br=(np.abs(q[:,1]-.0365-.004*np.cos((q[:,0]-.036)*60)-(.0 if s.sex=='f' else -.12*(q[:,0]-.03)*-1))<(.0042 if s.sex=='f' else .0068))&(q[:,0]>.013)&(q[:,0]<.062)&f; col=mix(col,hexc(s.brow),br*.8)
        lp=np.clip((.0125-np.abs(q[:,1]+.058)-.36*q[:,0])/.005,0,1)*(p[:,2]>.06); col=mix(col,hexc(s.lip or 'a8614f'),lp*(.75 if s.sex=='f' else .5)); return col,r-lp*.12
