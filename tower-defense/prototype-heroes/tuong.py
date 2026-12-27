import sys,time
from multiprocessing import Pool
from khuon import *
def BB(t,x=1.05,y0=-.02,y1=None,z=.35): return ((-x,y0,-z),(x,y1 or t.H[1]+.05,z))
def base(t,eye=('4a2f1a','8a5a30'),bare=False,faceless=False):
    t.add('dau',lambda p:sm(.02,t.headf(p),cap(p,(0,t.cy+.2,-.01),(0,t.H[1]+.06,0),.05)),((-.15,t.cy+.17,-.16),(.15,t.c[1]+.2,.17)),'skin',t.skin,('head','chest'),.0056,.3)
    if not faceless: t.add('mat',t.eyes,((-.07,t.c[1]-.03,.04),(.07,t.c[1]+.04,.13)),'eye',eye,'head',.0035,0)
    G=getattr(t,'gang',None); t.add('tay',t.hand,((-1.,t.sh[1]-.09,-.08),(1.,t.sh[1]+.08,.08)),'metal' if G else 'skin',G or t.skin,('hand','lowerarm'),.0075,.5)
    if bare: t.add('than',lambda p:sm(.03,t.torso(p),t.arm(p)),BB(t,.85,t.hy),'skin',t.skin,'body',.013,.5)
def shirt(t,cols,sl=9.,th=.012,kind='cloth',neck=.17,low=None,paint=None,wr=.005):
    if sl<9: t.add('canh tay',lambda p:np.maximum(t.arm(p),sl-.03-ab(p)[...,0]),BB(t,.9,t.sh[1]-.12,t.sh[1]+.12,.12),'skin',t.skin,('upperarm','lowerarm','hand'),.009,.4)
    def f(p): q=ab(p); d=sm(.03,t.torso(p),np.maximum(t.arm(p),q[...,0]-min(sl,t.wr[0]-.01)))-th-wr*np.clip(fbm(p*[1,2,1],6),-1,1); return np.maximum(d,slab(p[...,1],low or t.hy+.0,t.cy+neck+.25*np.clip(q[...,0]-.05,0,.08)))
    t.add('ao',f,BB(t,.85,t.hy-.05,t.sh[1]+.15),kind,cols,'body',.012,.5,paint)
def pants(t,cols,th=.008): t.add('quan',lambda p:t.legs(p,th)-.004*fbm(p,7),((-.27,.1,-.2),(.27,t.hy+.16,.2)),'cloth',cols,('hips','upperleg','lowerleg'),.013,.55)
def boots(t,cols,top=.34): t.add('ung',lambda p:t.boot(p,top),((-.27,0,-.16),(.27,top+.02,.28)),'leather',cols,('lowerleg','foot','toes'),.011,.5)
def belt(t,cols,**k): 
    t.add('that lung',lambda p:t.belt(p,**k),((-.26,t.hy,-.2),(.26,t.hy+.2,.2)),'leather',cols,('hips','spine'),.009,.5)
    y=k.get('y') or t.hy+.1; z=.125*t.w if t.sex=='m' else .12; t.add('khoa',lambda p:np.maximum(ell(p,(0,y,z),(.036,.036,.022)),-ell(p,(0,y,z+.02),(.02,.02,.02))),((-.05,y-.05,.06),(.05,y+.05,.2)),'gold',('8a5a1c','e8b550'),'hips',.0055,.4)
S=lambda t,name,f,bb,kind,cols,v=.007,red=.5,q='r',paint=None: t.add(name,f,bb,kind,cols,'handslot.'+q,v,red,paint)
def rod(y0,y1,r0,r1=None): return lambda p:cap(p,(0,y0,0),(0,y1,0),r0,r1)
def torus(p,c,R,r,ax=2): q=p-np.array(c,float); a=[i for i in range(3) if i!=ax]; return np.hypot(np.hypot(q[...,a[0]],q[...,a[1]])-R,q[...,ax])-r
def blade(L,W,T=.012,y0=.1,curve=0.,taper=.55):
    def f(p):
        y=p[...,1]; k=np.clip((y-y0)/(L-y0),0,1); x=p[...,0]-curve*k*k; w=W*(1-taper*k**2.2)*np.clip((L-y)/(W*1.6),0,1)**.7; t=T*np.clip(1-np.abs(x)/np.maximum(w,1e-4),0,1)+.0012; return np.maximum(np.maximum(np.abs(x)-w,(np.abs(p[...,2])-t)*.8),slab(y,y0-.02,L))
    return f
def gem(c,r): return lambda p:(np.abs(p-np.array(c)).sum(-1)*.62-r*.62*1.5)

def elara(o): # B: cung thủ
    t=Tuong('elara','f',skin=('c08a68','ecc2a0')); t.brow='7a4a22'; t.lip='b05a4e'; base(t,('2c5a2e','62a04a')); shirt(t,('2f4a26','557a3a'),sl=t.sh[0]+.13); pants(t,('3f3324','6a563a')); boots(t,('3a2415','7a4e2c'),.42)
    t.add('giap da',lambda p:np.maximum(t.torso(p)-.024,slab(p[...,1],t.hy+.06,t.cy+.1))+.004*np.abs(np.sin(p[...,1]*70)),BB(t,.3,t.hy,t.cy+.2),'leather',('4a2c18','93613a'),('hips','spine','chest'),.01,.5)
    t.add('vay',lambda p:t.skirt(p,t.hy-.17,.235,7,.05),((-.3,t.hy-.22,-.3),(.3,t.hy+.16,.3)),'cloth',('2f4a26','5d8440'),'skirt',.01,.5,lambda p,n:[(p[:,1]<t.hy-.14,'c9a04a',.6,.4,0)]); belt(t,('3a2415','7a4e2c')); t.add('bao tay',t.bracer,BB(t,.85,t.sh[1]-.1,t.sh[1]+.1,.1),'leather',('4a2c18','93613a'),('lowerarm',),.009,.5)
    H=lambda p:sm(.03,t.hairbase(p),cap(p,t.c+A(0,.05,-.12),t.c+A(0,.0,-.19),.035,.045),cap(p,t.c+A(0,.0,-.19),t.c+A(0,-.38,-.17),.05,.014))+t.strands(p); t.add('toc',H,((-.14,t.c[1]-.42,-.27),(.14,t.c[1]+.2,.13)),'hair',('7a3f16','d58a3c'),'hair',.0062,.35)
    t.add('cape',lambda p:t.cape(p,.52,.13,.24,.22),((-.3,.5,-.33),(.3,t.cy+.23,.02)),'cloth',('243d22','486a34'),'cape',.011,.5); t.add('co ao',lambda p:np.maximum(ell(p,(0,t.cy+.185,-.01),(.15,.05,.12)),-ell(p,(0,t.cy+.24,.03),(.085,.09,.08))),BB(t,.2,t.cy+.1,t.cy+.27),'cloth',('243d22','55783c'),'chest',.009,.5)
    q=A(.07,0,-.13); t.add('ong ten',lambda p:np.minimum(shell(cap(p,(-.1,t.hy+.2,-.16),(.12,t.cy+.17,-.17),.042),.007),9*(p[...,1]>9)) if 0 else np.maximum(cap(p,(-.11,t.hy+.18,-.17),(.13,t.cy+.2,-.18),.045),-cap(p,(.10,t.cy+.16,-.18),(.2,t.cy+.4,-.18),.036)),((-.2,t.hy+.1,-.26),(.22,t.cy+.28,-.08)),'leather',('4a2c18','8a5a34'),'chest',.008,.5)
    def ar(p):
        d=9*np.ones(p.shape[:-1])
        for a,b in ((0,0),(.02,.012),(-.02,.01),(.005,-.02)): d=np.minimum(d,cap(p,(.12+a,t.cy+.1,-.18+b),(.235+a,t.cy+.36,-.185+b),.004)); d=np.minimum(d,np.maximum(np.abs(p[...,2]+.185-b)-.0035,cap(p,(.205+a,t.cy+.29,-.185+b),(.235+a,t.cy+.36,-.185+b),.016)))
        return d
    t.add('ten',ar,((.08,t.cy+.1,-.23),(.29,t.cy+.4,-.14)),'cloth',('b9a888','f3ead6'),'chest',.006,.3)
    def bow(p):
        z=np.abs(p[...,2]); x=-.075+.36*(z/.62)**1.7-.1*np.clip((z-.5)/.12,0,1)**2; r=.017-.010*np.clip(z/.62,0,1); return np.maximum((np.hypot(p[...,0]-x+.055,p[...,1])-r)*.72,z-.62)
    S(t,'cung',bow,((-.17,-.04,-.64),(.3,.04,.64)),'wood',('5a3218','b0743c'),.007,.4,'l',lambda p,n:[(np.abs(p[:,2])<.07,'33241a',0,.8,0),((np.abs(np.abs(p[:,2])-.1)<.012)|(np.abs(np.abs(p[:,2])-.42)<.01),'e0b050',.9,.3,0)]); return t.build(o)
def roland(o): # B: khiên
    t=Tuong('roland','m',1.08,1.1); t.brow='4a3018'; t.gang=('7f8893','c3cad2'); base(t,('2a4a7a','4f86c0')); shirt(t,('3c4148','6a7078'),kind='metal',th=.01,wr=.001); pants(t,('2d3a5a','42557f')); boots(t,('33363c','6a7078'),.3)
    M=('7f8893','c3cad2'); t.add('giap',t.plate,BB(t,.32,t.hy,t.cy+.24,.22),'metal',M,('hips','spine','chest'),.0095,.45); t.add('vai',lambda p:t.pauldron(p,.125),BB(t,.45,t.sh[1]-.15,t.sh[1]+.2,.18),'metal',M,'shoulder',.008,.45); t.add('tay giap',t.bracer,BB(t,.85,t.sh[1]-.1,t.sh[1]+.1,.1),'metal',M,('lowerarm',),.009,.5); t.add('chan giap',t.greave,((-.25,.1,-.1),(.25,t.kn[1]+.1,.16)),'metal',M,('lowerleg',),.009,.5)
    t.add('co giap',lambda p:np.maximum(cap(p,(0,t.cy+.14,-.012),(0,t.H[1]+.07,.0),.085,.074),slab(p[...,1],t.cy+.12,t.H[1]+.06))+.002*np.sin(p[...,1]*300)*np.sin(np.arctan2(p[...,0],p[...,2])*40),((-.13,t.cy+.1,-.13),(.13,t.H[1]+.08,.13)),'metal',('4a5058','8a929a'),('chest','head'),.0065,.4)
    def tab(p): y=p[...,1]; k=np.clip(t.hy+.1-y,0,1); return np.maximum(np.maximum(np.abs(np.abs(p[...,2])-(.142+.1*k)-.008*np.sin(p[...,0]*40))-.008,np.abs(p[...,0])-.12-.08*k),slab(y,t.hy-.33,t.hy+.12))
    t.add('ta',tab,((-.2,t.hy-.36,-.26),(.2,t.hy+.14,.26)),'cloth',('23407a','3b66b0'),'skirt',.0095,.5,lambda p,n:[((np.abs(p[:,0])>.11+.08*(t.hy+.1-p[:,1]))|(p[:,1]<t.hy-.305),'e0b050',.5,.5,0)]); belt(t,('33241a','6a4526'),th=.03)
    def helm(p):
        q=ab(p);z=t.hz;c=t.c; e=ell(q,c+A(0,.03,-.005),(.122,.142,.137)); d=np.maximum(shell(e,.007),-(p[...,1]-c[1]+.1)); d=np.maximum(d,-np.maximum.reduce([np.abs(p[...,1]-c[1]-.012)-.03,-(p[...,2]-.03),q[...,0]-.078])); d=np.maximum(d,-np.maximum.reduce([np.abs(p[...,0])-.026,p[...,1]-c[1]-.01,-(p[...,2]-.03)])); return np.minimum(d,np.maximum(np.abs(e-.006)-.012,np.maximum(q[...,0]-.011,-(p[...,1]-c[1]-.04))))
    t.add('mu',helm,((-.15,t.c[1]-.12,-.17),(.15,t.c[1]+.21,.17)),'metal',M,'head',.006,.45); t.add('ngu',lambda p:np.maximum(ell(p,t.c+A(0,.15,-.06),(.022,.12,.17))+t.strands(p[...,[1,2,0]]),-ell(p,t.c+A(0,.03,-.005),(.12,.14,.135))),((-.05,t.c[1]+.0,-.26),(.05,t.c[1]+.3,.13)),'fur',('27457f','4a7ad0'),'head',.008,.4)
    t.add('cape',lambda p:t.cape(p,.24,.15,.32,.27),((-.38,.2,-.36),(.38,t.cy+.23,.02)),'cloth',('1e356a','355c9f'),'cape',.012,.5)
    def shd(p):
        x,y,z=p[...,0],p[...,1],p[...,2]; zz=.09-.45*x*x-.1*y*y; ky=np.clip((.12-y)/.52,0,1); w=.24*np.sqrt(np.clip(1-ky**2.2,0,1))+.001; return zz,np.maximum(np.maximum(np.abs(x)-w,y-.34+.25*np.abs(x)),-y-.42)
    def sh1(p): zz,o_=shd(p); d=np.maximum((np.abs(p[...,2]-zz)-.011)*.85,o_*.8); d=np.minimum(d,np.maximum((np.abs(p[...,2]-zz)-.02)*.85,np.abs(o_+.014)*.8-.014)); return np.minimum(d,ell(p,(0,0,.1),(.05,.05,.035)))
    S(t,'khien',sh1,((-.27,-.46,0),(.27,.38,.15)),'metal',('6a7078','a8b0ba'),.0075,.5,'l',lambda p,n:[((shd(p)[1]<-.03)&(np.hypot(p[:,0],p[:,1])>.055),'2b55a8',.15,.5,0),((shd(p)[1]<-.03)&((np.abs(p[:,0])<.018)|(np.abs(p[:,1]-.08)<.018)),'e8b84a',.95,.3,0)])
    S(t,'kiem',blade(.86,.032,.009,.1),((-.05,.05,-.03),(.05,.88,.03)),'metal',('9aa4ae','dfe5ea'),.006,.4); S(t,'chuoi',lambda p:np.minimum.reduce([rod(-.09,.08,.013)(p),cap(p,(-.1,.09,0),(.1,.09,0),.014),ell(p,(0,-.11,0),(.024,.024,.02))]),((-.13,-.15,-.03),(.13,.12,.03)),'gold',('8a5a1c','e8b550'),.006,.4); return t.build(o)
def torvald(o): # A: rìu
    t=Tuong('torvald','m',1.22,1.5,1.05,skin=('a86c50','dda27e')); t.brow='7a3414'; base(t,('3a5a6a','6aa0b8'),bare=True); pants(t,('3a2f28','5f4c3c')); boots(t,('3a2415','6f4a2c'),.38)
    def fur(p): q=ab(p); d=sm(.03,cap(q,(0,t.cy+.18,-.08),(.24,t.cy+.17,-.02),.07,.085),cap(q,(0,t.cy+.14,-.11),(.2,t.cy+.02,-.12),.06)); return np.maximum(d,-t.torso(p)-.02)+.02*noise(p*[85,22,85],1)
    t.add('long',fur,((-.37,t.cy-.1,-.24),(.37,t.cy+.3,.12)),'fur',('4a3526','b08c62'),'chest',.0095,.5); t.add('cape',lambda p:t.cape(p,.4,.19,.3,.27,.06)+.008*noise(p*[80,20,80],1),((-.36,.36,-.36),(.36,t.cy+.23,.02)),'fur',('3f2c20','8d6b48'),'cape',.012,.5)
    t.add('dai',lambda p:np.maximum(t.torso(p)-.016,np.abs(p[...,0]*.7+(p[...,1]-t.cy)*.75)-.026),BB(t,.3,t.hy,t.cy+.2,.22),'leather',('3a2415','7a4e2c'),('spine','chest'),.009,.5); belt(t,('3a2415','7a4e2c'),th=.024,h=.045); t.add('vay',lambda p:t.skirt(p,t.hy-.2,.27,11,.03),((-.34,t.hy-.25,-.33),(.34,t.hy+.16,.33)),'fur',('3f2c20','8d6b48'),'skirt',.011,.5); t.add('tay giap',t.bracer,BB(t,.9,t.sh[1]-.12,t.sh[1]+.12,.12),'leather',('3a2415','8a5a34'),('lowerarm',),.009,.5)
    t.add('toc',lambda p:sm(.03,t.hairbase(p,.02),ell(p,t.c+A(0,-.1,-.1),(.1,.14,.05)))+t.strands(p),((-.16,t.c[1]-.27,-.2),(.16,t.c[1]+.21,.13)),'hair',('6a260c','cc6a28'),'head',.0062,.35); t.add('rau',lambda p:t.beard(p,.2,.07)+t.strands(p),((-.12,t.c[1]-.38,-.03),(.12,t.c[1]+.02,.2)),'hair',('6a260c','cc6a28'),'head',.0062,.35)
    def helm(p): q=ab(p); e=ell(q,t.c+A(0,.05,-.012),(.13,.13,.142)); d=np.maximum(shell(e,.008),-(p[...,1]-t.c[1]-.055)); d=np.minimum(d,np.maximum(np.abs(e)-.015,np.abs(p[...,1]-t.c[1]-.062)-.012)); return np.minimum(d,np.maximum(np.abs(e)-.014,np.maximum(np.abs(p[...,0])-.013,-(p[...,1]-t.c[1]-.055))))
    t.add('mu',helm,((-.16,t.c[1]+.03,-.18),(.16,t.c[1]+.22,.17)),'metal',('5a5e64','a3a9b0'),'head',.0065,.45)
    def horn(p): q=ab(p); P=[t.c+A(.115,.1,0),t.c+A(.2,.12,.02),t.c+A(.245,.2,.04),t.c+A(.225,.3,.05)]; return np.minimum.reduce([cap(q,P[i],P[i+1],[.036,.029,.02][i],[.029,.02,.003][i]) for i in range(3)])+.0025*np.sin(q[...,1]*170)
    t.add('sung',horn,((-.29,t.c[1]+.05,-.05),(.29,t.c[1]+.33,.1)),'bone',('6a5238','efe0ba'),'head',.007,.45)
    S(t,'can',rod(-.42,.86,.019,.021),((-.03,-.45,-.03),(.03,.89,.03)),'wood',('3f2716','7d5230'),.007,.4)
    def ax(p):
        y=p[...,1]-.72; d=9*np.ones(y.shape)
        for s in (1,-1): x=p[...,0]*s; o_=np.hypot(y,x-.05)-.235; i=np.minimum(np.hypot(y-.235,x-.0)-.165,np.hypot(y+.235,x-.0)-.165); th=np.abs(p[...,2])-np.clip(.024-.022*np.clip((o_+.13)/.13,0,1),.0015,.03); d=np.minimum(d,np.maximum.reduce([o_,-i,th,.01-x]))
        return np.minimum(d,np.maximum(np.hypot(p[...,0],p[...,2])-.036,np.abs(y)-.08))
    S(t,'luoi',ax,((-.31,.44,-.05),(.31,1.,.05)),'metal',('4a4f56','9aa2ab'),.0075,.45,paint=lambda p,n:[(np.abs(np.hypot(p[:,1]-.72,np.abs(p[:,0])-.05)-.12)<.012,'d08a3a',.8,.35,0)]); return t.build(o)
def borin(o): # A: pháo thủ lùn
    t=Tuong('borin','m',1.42,1.45,.6,1.2,skin=('b0745a','e8b392')); t.brow='5a2c12'; base(t,('4a2f1a','8a5a30')); shirt(t,('4a3320','7d5a38'),sl=t.el[0]+.05); pants(t,('38424a','56636d')); boots(t,('2f2018','5f4028'),.24)
    t.add('tap de',lambda p:np.maximum(t.torso(p)-.03,np.maximum(slab(p[...,1],t.hy-.0,t.cy+.1),np.maximum(-p[...,2]+.02,np.abs(p[...,0])-.17)))+.002*fbm(p,9),BB(t,.3,t.hy-.05,t.cy+.2,.26),'leather',('5a3218','a56e3e'),('hips','spine','chest'),.0095,.5); belt(t,('2a1a10','5f4028'),th=.036,h=.04)
    t.add('vay',lambda p:t.skirt(p,t.hy-.16,.29,8,.0),((-.36,t.hy-.2,-.33),(.36,t.hy+.16,.33)),'leather',('4a2c18','8a5a34'),'skirt',.011,.5); t.add('vai',lambda p:t.pauldron(p,.125,2),BB(t,.5,t.sh[1]-.15,t.sh[1]+.2,.18),'metal',('7a4a22','d08a4a'),'shoulder',.0085,.45)
    t.add('rau',lambda p:t.beard(p,.25,.092)+t.strands(p,80),((-.17,t.c[1]-.5,-.04),(.17,t.c[1]+.02,.25)),'hair',('7a3410','e08a38'),'head',.0062,.35); t.add('mui',lambda p:ell(p,t.c+A(0,-.02,.125)*t.hz,A(.022,.02,.022)*t.hz),((-.05,t.c[1]-.07,.1),(.05,t.c[1]+.03,.2)),'skin',('b8604a','e89a7c'),'head',.006,.4)
    z=t.hz; t.add('mu',lambda p:np.minimum(np.maximum(ell(p,t.c+A(0,.055,-.012)*z,A(.126,.115,.138)*z),-(p[...,1]-t.c[1]-.06*z)),np.maximum(np.abs(ell(p,t.c+A(0,.055,-.012)*z,A(.126,.115,.138)*z))-.013,np.abs(p[...,1]-t.c[1]-.068*z)-.013)),((-.18,t.c[1]+.04,-.2),(.18,t.c[1]+.23,.19)),'leather',('4a2c18','8a5a34'),'head',.0075,.5)
    G=lambda p:t.c+A(.043,.085,.118)*z; t.add('kinh',lambda p:np.minimum(np.maximum(shell(np.hypot(ab(p)[...,0]-.045*z,p[...,1]-t.c[1]-.088*z)-.034*z,.008),np.abs(p[...,2]-t.c[2]-.125*z)-.018),np.maximum(np.abs(ell(p,t.c+A(0,.055,-.012)*z,A(.13,.12,.142)*z))-.008,np.abs(p[...,1]-t.c[1]-.088*z)-.012)),((-.19,t.c[1]+.05,-.2),(.19,t.c[1]+.17,.2)),'gold',('8a5a1c','e8b550'),'head',.0065,.45); t.add('trong kinh',lambda p:ell(ab(p),t.c+A(.045,.088,.122)*z,A(.03,.03,.012)*z),((-.11,t.c[1]+.05,.1),(.11,t.c[1]+.17,.19)),'gem',('2a7a8a','7fe0ee'),'head',.006,.3)
    def tnt(p): d=9*np.ones(p.shape[:-1]); 
    t.add('thuoc no',lambda p:np.minimum.reduce([cap(p,(x,t.hy+.18,-.23),(x,t.cy+.05,-.23),.036) for x in (-.09,0,.09)]),((-.15,t.hy+.1,-.29),(.15,t.cy+.13,-.17)),'cloth',('8a1f16','d0402c'),'chest',.008,.5,lambda p,n:[(np.abs(p[:,1]-t.hy-.24)<.016,'d8c08a',0,.8,0)])
    S(t,'phao',lambda p:np.minimum.reduce([np.maximum(np.abs(np.hypot(p[...,1]-.085,p[...,2])-.062-.02*np.clip((p[...,0]-.42)/.1,0,1))-.014,slab(p[...,0],-.16,.56)),np.maximum(np.hypot(p[...,1]-.085,p[...,2])-.07,slab(p[...,0],-.2,.1)),ell(p,(-.2,.085,0),(.05,.05,.05))]),((-.27,-.02,-.12),(.6,.2,.12)),'metal',('3a3d42','7d848c'),.0085,.45,paint=lambda p,n:[((np.abs(p[:,0]-.12)<.022)|(np.abs(p[:,0]-.4)<.022)|(p[:,0]>.525),'d08a3a',.95,.3,0)]); S(t,'bang',lambda p:np.minimum(cap(p,(.0,.04,0),(-.03,-.07,0),.018,.022),cap(p,(-.12,.05,0),(-.34,-.02,0),.028,.045)),((-.4,-.1,-.06),(.04,.08,.06)),'wood',('4a2c18','8a5632'),.008,.45); return t.build(o)
def yselda(o): # S: băng
    t=Tuong('yselda','f',.98,.95,1.04,skin=('b9a4a8','ecdcd8')); t.brow='a9bccb'; t.lip='8a5a78'; base(t,('2a6a9a','8adcff')); shirt(t,('2c4a7c','4f7dba'),paint=lambda p,n:[((np.abs(np.abs(p[:,0])-.0)<.012)&(p[:,2]>0),'d8eefa',.6,.3,0)]); pants(t,('26365a','3d5688')); boots(t,('3a4a6a','8aa0c0'),.36)
    t.add('vay',lambda p:t.skirt(p,.1,.36,13,.12,amp=.016),((-.46,.06,-.42),(.46,t.hy+.16,.42)),'cloth',('25427a','5f95d2'),'skirt',.013,.5,lambda p,n:[(p[:,1]<.1+.05+.03*np.sin(np.arctan2(p[:,0],p[:,2])*13),'e6f6ff',.2,.4,.05)])
    t.add('long',lambda p:np.maximum(sm(.04,torus(p*[1,1,1.15],(0,t.cy+.19,-.02),.135,.05,1),cap(ab(p),(.1,t.cy+.18,-.02),t.sh+[.03,.035,0],.06,.05)),-9)+.01*noise(p*[90,40,90],1),((-.32,t.cy+.04,-.24),(.32,t.cy+.3,.2)),'fur',('b4c4d6','ffffff'),'chest',.0085,.5); belt(t,('8aa0c0','dbeaf5'),h=.02); t.add('cape',lambda p:t.cape(p,.07,.14,.36,.36),((-.42,.03,-.46),(.42,t.cy+.23,.02)),'cloth',('1c2f5c','3f69a8'),'cape',.013,.5,lambda p,n:[(p[:,1]<.13,'d8eefa',.2,.4,0)])
    t.add('toc',lambda p:sm(.04,t.hairbase(p),ell(p,t.c+A(0,-.16,-.1),(.105,.24,.045)),cap(ab(p),t.c+A(.098,.02,.02),t.c+A(.1,-.24,.03),.022,.01))+t.strands(p),((-.16,t.c[1]-.44,-.2),(.16,t.c[1]+.2,.13)),'hair',('9db4cc','f6fbff'),'hair',.0062,.35)
    def crown(p):
        d=torus(p*[1,1,.93],t.c+A(0,.085,-.012),.108,.009,1)
        for i in range(-3,4): a=i*.42; b=t.c+A(.108*np.sin(a),.085,-.012+.115*np.cos(a)); h=.15-.032*abs(i); d=np.minimum(d,cap(p,b,b+A(.03*np.sin(a),h,.02*np.cos(a)),.014,.0015))
        return d
    t.add('vuong mien',crown,((-.15,t.c[1]+.05,-.15),(.15,t.c[1]+.26,.14)),'gem',('4fb0e0','e8fbff'),'head',.006,.4)
    S(t,'gay',lambda p:rod(-.62,.72,.014,.017)(p)+.003*np.sin(p[...,1]*30+np.arctan2(p[...,0],p[...,2])*2),((-.03,-.65,-.03),(.03,.75,.03)),'metal',('7f93ad','d6e4f0'),.006,.4)
    S(t,'bang',lambda p:np.minimum.reduce([cap(p,(0,.74,0),(0,1.08,0),.05,.002)]+[cap(p,(0,.72,0),(.15*np.cos(a),.92-.03*(i%2),.15*np.sin(a)),.026,.002) for i,a in enumerate(np.arange(6)*1.047)])+.0,((-.18,.66,-.18),(.18,1.1,.18)),'gem',('2f8fd0','dffaff'),.007,.4); return t.build(o)
def vesna(o): # S: sát thủ
    t=Tuong('vesna','f',.95,.95,1.03,skin=('8a6450','c99a7c')); t.brow='1a1014'; base(t,('7a1a9a','e070ff')); shirt(t,('1d1a26','3a3348'),kind='leather'); pants(t,('1b1822','332d40')); boots(t,('15121a','3a3348'),.5)
    t.add('giap',lambda p:np.maximum(t.torso(p)-.022,slab(p[...,1],t.hy+.05,t.cy+.09))+.0035*np.abs(np.sin((p[...,1]+np.abs(p[...,0])*.6)*60)),BB(t,.3,t.hy,t.cy+.2,.2),'leather',('2a1f38','5c4378'),('hips','spine','chest'),.0095,.5)
    t.add('khan',lambda p:sub(.01,np.maximum(ell(p,t.c+A(0,-.055,.02),(.092,.07,.105)),p[...,1]-t.c[1]+.018-.1*np.abs(p[...,0])),ell(p,t.c+A(0,-.04,-.02),(.07,.09,.09)))+.002*np.sin(p[...,1]*130),((-.12,t.c[1]-.14,-.1),(.12,t.c[1]+.02,.15)),'cloth',('3a1026','7a1f4a'),'head',.0065,.45)
    def hood(p): q=ab(p); e=ell(p,t.c+A(0,.03,-.03),(.142,.165,.165)); e=sm(.03,e,cap(p,t.c+A(0,.12,-.1),t.c+A(0,.06,-.24),.08,.01)); d=np.maximum(shell(e,.008),-(ell(p,t.c+A(0,-.02,.15),(.096,.145,.13)))); return np.maximum(np.minimum(d,np.maximum(shell(ell(p,(0,t.cy+.16,-.01),(.2,.12,.155)),.009),-ell(p,(0,t.cy+.3,.06),(.1,.14,.12)))),-(p[...,1]-t.cy-.09-.0*q[...,0]))
    t.add('mu',hood,((-.24,t.cy+.05,-.3),(.24,t.c[1]+.21,.18)),'cloth',('1a1524','3f3258'),('head','chest'),.0085,.5,lambda p,n:[(np.abs(ell(p,t.c+A(0,-.02,.15),(.096,.145,.13)))<.012,'9a52d8',.4,.4,.25)]); belt(t,('15121a','3a3348'),h=.022)
    t.add('duoi ao',lambda p:np.maximum(t.skirt(p,.42,.27,7,.0),p[...,2]-.02),((-.33,.38,-.33),(.33,t.hy+.16,.06)),'cloth',('1a1524','40305c'),'skirt',.011,.5); t.add('cape',lambda p:t.cape(p,.3,.13,.26,.25,.07),((-.3,.26,-.34),(.3,t.cy+.23,.02)),'cloth',('1a1524','4a3570'),'cape',.011,.5); t.add('tay giap',t.bracer,BB(t,.85,t.sh[1]-.1,t.sh[1]+.1,.1),'leather',('2a1f38','6a4c8c'),('lowerarm',),.0085,.5)
    for q in 'rl': S(t,'dao'+q,blade(.46,.03,.008,.07,.07,.6),((-.05,.03,-.02),(.12,.48,.02)),'metal',('4a4458','c0b0e0'),.0055,.35,q,lambda p,n:[(np.abs(p[:,0]-.07*np.clip((p[:,1]-.07)/.39,0,1)**2)<.0055,'c060ff',0,.3,.9)]); S(t,'can'+q,lambda p:np.minimum(rod(-.08,.06,.014)(p),cap(p,(-.05,.065,0),(.05,.065,0),.011)),((-.07,-.1,-.02),(.07,.09,.02)),'leather',('15121a','4a3a60'),.006,.4,q)
    return t.build(o)
def volkar(o): # SS: sét
    t=Tuong('volkar','m',1.05,1.05,1.08,skin=('a87a62','deb298')); t.brow='dfe4ee'; base(t,('4a4ad0','b0b8ff')); shirt(t,('2a2350','4b4090')); pants(t,('221c3c','3a3164')); boots(t,('2a2030','5a4668'),.36)
    t.add('ao choang',lambda p:t.skirt(p,.08,.34,12,.1,amp=.015),((-.44,.04,-.4),(.44,t.hy+.16,.4)),'cloth',('231c48','4f43a0'),'skirt',.013,.5,lambda p,n:[((p[:,1]<.15)|((np.abs(np.abs(p[:,0])-.1*np.clip((t.hy+.13-p[:,1])/.85,0,1)-.02)<.014)&(p[:,2]>0)),'e8b84a',.85,.35,0)]); t.add('yem',lambda p:np.maximum(np.abs(p[...,2]-.135-.14*np.clip(t.hy+.12-p[...,1],0,1))-.007,np.maximum(np.abs(p[...,0])-.055-.03*np.clip(t.hy+.12-p[...,1],0,1),slab(p[...,1],.2,t.hy+.12))),((-.1,.18,.1),(.1,t.hy+.14,.32)),'cloth',('c8b27a','f3e6bc'),'skirt',.009,.5,lambda p,n:[(np.abs(np.abs((p[:,1]*7)%1-.5)-.25-p[:,0]*1.5)<.05,'6a5cff',.2,.3,.6)])
    t.add('giap',t.plate,BB(t,.32,t.hy,t.cy+.24,.22),'gold',('8a5a1c','e8b550'),('hips','spine','chest'),.0095,.45,lambda p,n:[(np.hypot(p[:,0],p[:,1]-t.cy-.05)<.034,'9aa8ff',0,.1,1)]); t.add('vai',lambda p:t.pauldron(p,.135,3,.09),BB(t,.5,t.sh[1]-.15,t.sh[1]+.28,.25),'gold',('8a5a1c','e8b550'),'shoulder',.0085,.45); belt(t,('3a2a50','7a62a0'),th=.028); t.add('cape',lambda p:t.cape(p,.06,.17,.4,.36),((-.45,.02,-.46),(.45,t.cy+.23,.02)),'cloth',('1e1840','43389a'),'cape',.013,.5,lambda p,n:[(p[:,1]<.12,'e8b84a',.85,.35,0)])
    t.add('toc',lambda p:sm(.04,t.hairbase(p,.02),ell(p,t.c+A(0,-.13,-.1),(.11,.17,.05)))+t.strands(p),((-.16,t.c[1]-.33,-.2),(.16,t.c[1]+.21,.13)),'hair',('a8b0c8','ffffff'),'hair',.0062,.35); t.add('rau',lambda p:t.beard(p,.26,.066)+t.strands(p),((-.12,t.c[1]-.44,-.03),(.12,t.c[1]+.02,.22)),'hair',('a8b0c8','ffffff'),'head',.0062,.35)
    def crown(p):
        e=ell(p,t.c+A(0,.045,-.014),(.128,.13,.14)); d=np.maximum(np.abs(e)-.008,np.abs(p[...,1]-t.c[1]-.085)-.018)
        for i in range(9): a=i*.698; b=t.c+A(.121*np.sin(a),.09,-.014+.13*np.cos(a)); d=np.minimum(d,cap(p,b,b+A(.035*np.sin(a),.1 if i else .15,.035*np.cos(a)),.017,.002))
        return d
    t.add('vuong mien',crown,((-.18,t.c[1]+.05,-.2),(.18,t.c[1]+.27,.2)),'gold',('8a5a1c','e8b550'),'head',.0065,.45); S(t,'gay',lambda p:np.minimum(rod(-.7,.7,.016,.019)(p),np.minimum.reduce([torus(p,(0,.86,0),.125,.014,2)*1.]+[cap(p,(0,.7,0),(0,.76,0),.034)]+[cap(p,(s*.125,.86,0),(s*.24,1.02,0),.018,.002) for s in (1,-1)]+[cap(p,(0,.98,0),(0,1.16,0),.018,.002)])),((-.26,-.74,-.05),(.26,1.18,.05)),'gold',('8a5a1c','e8b550'),.007,.45); S(t,'cau set',lambda p:ell(p,(0,.86,0),(.07,.07,.07))+.008*noise(p,24),((-.09,.77,-.09),(.09,.95,.09)),'glow',('6a5cff','eef0ff'),.007,.3); return t.build(o)
def seraphine(o): # SS: thánh nữ
    t=Tuong('seraphine','f',.98,.92,1.05,skin=('c89478','f6d3bc')); t.brow='b08a4a'; t.lip='c0605a'; base(t,('8a5a10','f0c050')); shirt(t,('cfc3ae','fffaf0')); pants(t,('b8ac98','efe6d6')); boots(t,('9a7a3a','e8c878'),.3)
    t.add('vay',lambda p:t.skirt(p,.05,.4,15,.09,amp=.018),((-.5,.0,-.46),(.5,t.hy+.16,.46)),'cloth',('cfc3ae','fffaf0'),'skirt',.013,.5,lambda p,n:[((p[:,1]<.11)|((np.abs(np.abs(p[:,0])-.09*np.clip((t.hy+.13-p[:,1])/.85,0,1)-.014)<.012)&(p[:,2]>0)),'e8b84a',.9,.3,0)]); t.add('yem',lambda p:np.maximum(np.abs(p[...,2]-.108-.2*np.clip(t.hy+.12-p[...,1],0,1)**.8)-.007,np.maximum(np.abs(p[...,0])-.05-.03*np.clip(t.hy+.12-p[...,1],0,1),slab(p[...,1],.14,t.hy+.12))),((-.1,.12,.06),(.1,t.hy+.14,.36)),'cloth',('a03048','d8586a'),'skirt',.009,.5,lambda p,n:[((np.abs(np.abs(p[:,0])-.04-.03*(t.hy+.12-p[:,1]))<.008)|(p[:,1]<.17),'e8b84a',.9,.3,0)])
    t.add('giap',lambda p:np.maximum(t.torso(p)-.018,slab(p[...,1],t.sy+.05-.3*np.abs(p[...,0]),t.cy+.09-.25*np.abs(np.abs(p[...,0])-.06))),BB(t,.3,t.hy,t.cy+.2,.2),'gold',('8a5a1c','f0c060'),('spine','chest'),.0085,.45,lambda p,n:[(np.hypot(p[:,0],p[:,1]-t.cy-.0)<.02,'fff0c0',0,.1,1)]); t.add('vai',lambda p:t.pauldron(p,.1,2),BB(t,.45,t.sh[1]-.15,t.sh[1]+.2,.18),'gold',('8a5a1c','f0c060'),'shoulder',.0078,.45); belt(t,('9a7a3a','e8c878'),h=.02)
    t.add('cape',lambda p:t.cape(p,.03,.14,.42,.4),((-.48,.0,-.5),(.48,t.cy+.23,.02)),'cloth',('d8ccb8','fffdf6'),'cape',.013,.5,lambda p,n:[((p[:,1]<.1)|(np.abs(p[:,0])>.13+.26*np.clip((t.cy+.2-p[:,1])/1.4,0,1)),'e8b84a',.9,.3,0)]); t.add('toc',lambda p:sm(.04,t.hairbase(p,.016),ell(p,t.c+A(0,-.2,-.1),(.12,.3,.05)),cap(ab(p),t.c+A(.1,.02,.02),t.c+A(.105,-.3,.045),.026,.01))+t.strands(p),((-.17,t.c[1]-.53,-.2),(.17,t.c[1]+.2,.13)),'hair',('c08a3a','ffe6a0'),'hair',.0062,.35)
    def halo(p): c=t.c+A(0,.1,-.17); d=torus(p,c,.2,.0085); 
    def halo2(p):
        c=t.c+A(0,.1,-.17); d=torus(p,c,.2,.0085)
        for i in range(12): a=i*np.pi/6; u=A(np.sin(a),np.cos(a),0); d=np.minimum(d,cap(p,c+u*.21,c+u*(.3 if i%3==0 else .255),.011,.0015))
        return d
    t.add('hao quang',halo2,((-.32,t.c[1]-.22,-.2),(.32,t.c[1]+.42,-.1)),'glow',('f0b040','fff2c0'),'head',.0068,.4); t.add('vuong mien',lambda p:np.minimum(np.maximum(np.abs(ell(p,t.c+A(0,.042,-.014),(.124,.136,.139)))-.006,np.abs(p[...,1]-t.c[1]-.082)-.008),ell(p,t.c+A(0,.085,.112),(.012,.02,.01))),((-.14,t.c[1]+.05,-.17),(.14,t.c[1]+.12,.14)),'gold',('8a5a1c','f0c060'),'head',.0058,.4)
    S(t,'gay',lambda p:np.minimum.reduce([rod(-.66,.7,.013,.016)(p),torus(p,(0,.86,0),.11,.011,2),cap(p,(0,.7,0),(0,.75,0),.026)]+[cap(p,(s*.1,.8,0),(s*.24,.98-.08*k,0),.02,.003) for s in (1,-1) for k in range(3)]),((-.27,-.69,-.04),(.27,1.02,.04)),'gold',('8a5a1c','f0c060'),.0068,.45); S(t,'sao',gem((0,.86,0),.05),((-.1,.76,-.1),(.1,.96,.1)),'glow',('ffd060','ffffff'),.006,.2); return t.build(o)
def ignar(o): # SSS: long kỵ sĩ
    t=Tuong('ignar','m',1.16,1.2,1.12); t.skin=('141013','241c20'); t.gang=('2a2329','6a5458'); base(t,faceless=True); shirt(t,('17141a','3a323a'),kind='metal',th=.01,wr=.001); pants(t,('17141a','2e262c')); boots(t,('1c181c','4a3a3c'),.34)
    M=('2a2329','6a5458'); lava=lambda p,n:[(np.abs(fbm(p,7))<.045,'ff6a18',0,.4,1.)]; t.add('giap',t.plate,BB(t,.34,t.hy,t.cy+.24,.24),'metal',M,('hips','spine','chest'),.009,.4,lambda p,n:lava(p,n)+[(ln(p[:,:2]-A(0,t.cy+.05),axis=-1)<.04,'ffb040',0,.2,1.)]); t.add('vai',lambda p:t.pauldron(p,.155,3,.15),BB(t,.55,t.sh[1]-.2,t.sh[1]+.36,.34),'metal',M,'shoulder',.0085,.4,lava); t.add('tay giap',lambda p:np.minimum(t.bracer(p,.02),np.minimum.reduce([cap(ab(p),t.el+[x,.05,-.02],t.el+[x-.05,.13,-.05],.016,.002) for x in (.08,.14,.2)])),BB(t,.9,t.sh[1]-.12,t.sh[1]+.17,.13),'metal',M,('lowerarm',),.0085,.45,lava); t.add('chan giap',lambda p:np.minimum(t.greave(p,.02),cap(ab(p),t.kn+[0,.03,.07],t.kn+[0,.13,.13],.026,.003)),((-.26,.1,-.1),(.26,t.kn[1]+.17,.2)),'metal',M,('lowerleg',),.0085,.45,lava)
    t.add('co giap',lambda p:np.minimum.reduce([np.maximum(np.abs(cap(p,(0,t.cy+.1,-.01),(0,t.cy+.4,0),.105-.014*i))-.009,slab(p[...,1],t.cy+.14+.035*i,t.cy+.19+.035*i)) for i in range(3)]),((-.14,t.cy+.1,-.14),(.14,t.cy+.3,.14)),'metal',M,('chest','head'),.0065,.4)
    def tas(p):
        q=ab(p); d=9*np.ones(q.shape[:-1])
        for i in range(3): y=t.hy+.07-.09*i; e=ell(q,(.1,y,0),(.13+.018*i,.12,.15+.015*i)); d=np.minimum(d,np.maximum(shell(e,.007),np.maximum(slab(q[...,1],y-.085,y+.02),.05-q[...,0])))
        return d
    t.add('hong giap',tas,((-.32,t.hy-.22,-.24),(.32,t.hy+.14,.24)),'metal',M,'skirt',.0085,.45,lava); t.add('ta',lambda p:np.maximum(np.maximum(np.abs(np.abs(p[...,2])-.15-.12*np.clip(t.hy+.1-p[...,1],0,1)-.008*np.sin(p[...,0]*50))-.008,np.abs(p[...,0])-.075-.05*np.clip(t.hy+.1-p[...,1],0,1)),slab(p[...,1],.28+.04*np.abs(np.sin(p[...,0]*30)),t.hy+.12)),((-.16,.25,-.29),(.16,t.hy+.14,.29)),'cloth',('5a0f0c','a8241a'),'skirt',.0095,.5); belt(t,('1c181c','4a3a3c'),th=.034)
    t.add('cape',lambda p:t.cape(p,.05,.18,.44,.4,.09),((-.48,.0,-.5),(.48,t.cy+.23,.02)),'cloth',('4a0b0a','b02a1a'),'cape',.013,.5,lambda p,n:[(p[:,1]<.2+.1*noise(p,8),'ff7a20',0,.6,.35),(p[:,1]<.13+.06*noise(p,9),'1a0a08',0,.9,0)])
    def helm(p):
        q=ab(p);c=t.c; e=ell(q,c+A(0,.03,-.005),(.125,.148,.142)); e=sm(.03,e,cap(q,c+A(0,-.03,.09),c+A(0,-.07,.17),.06,.022),cap(q,c+A(.09,-.04,.04),c+A(.1,-.12,.06),.03,.01)); d=np.maximum(e,-(p[...,1]-c[1]+.13)); d=sub(.006,d,cap(q,c+A(.022,-.002,.17),c+A(.075,.028,.12),.0125)); 
        for i in range(3): d=sub(.004,d,cap(q,c+A(.03+.012*i,-.055-.018*i,.16),c+A(.07,-.05-.02*i,.1),.0055))
        return sm(.01,d,cap(q,c+A(0,.05,.14),c+A(0,.2,-.02),.016,.012),cap(q,c+A(.015,.028,.155),c+A(.09,.075,.1),.012,.008))
    t.add('mu',helm,((-.17,t.c[1]-.15,-.18),(.17,t.c[1]+.24,.22)),'metal',M,'head',.0062,.42,lava); t.add('mat lua',lambda p:cap(ab(p),t.c+A(.02,-.003,.125),t.c+A(.075,.026,.1),.012),((-.1,t.c[1]-.03,.07),(.1,t.c[1]+.05,.15)),'glow',('ff5a10','ffd060'),'head',.0055,.2)
    def horn(p):
        q=ab(p); d=9*np.ones(q.shape[:-1])
        for P,r in (([(.085,.12,-.0),(.17,.2,-.08),(.2,.32,-.17),(.16,.44,-.22)],.036),([(.115,.03,-.02),(.19,.05,-.1),(.23,.12,-.17)],.026),([(.1,-.06,.0),(.16,-.09,-.06)],.02)):
            for i in range(len(P)-1): k=len(P)-1; d=np.minimum(d,cap(q,t.c+A(*P[i]),t.c+A(*P[i+1]),r*(1-i/k)+.002,r*(1-(i+1)/k)+.002))
        return d+.002*np.sin(q[...,1]*150)
    t.add('sung',horn,((-.28,t.c[1]-.13,-.27),(.28,t.c[1]+.47,.06)),'bone',('1a1214','8a6a52'),'head',.007,.42,lambda p,n:[(p[:,1]>t.c[1]+.33,'ff7a20',0,.4,.7)])
    S(t,'dai kiem',blade(1.42,.085,.018,.16,0.,.35),((-.1,.12,-.03),(.1,1.44,.03)),'metal',('2c262c','8a767a'),.0085,.4,paint=lambda p,n:[(np.abs(p[:,0]+.012*np.sin(p[:,1]*28))<.013+.008*np.sin(p[:,1]*13),'ff7a20',0,.3,1.),(np.abs(p[:,0])>.072-.05*np.clip(p[:,1]/1.42,0,1)**3,'ffb060',0,.3,.45)])
    S(t,'can kiem',lambda p:np.minimum.reduce([rod(-.26,.12,.018)(p)+.002*np.sin(p[...,1]*120),ell(p,(0,-.29,0),(.034,.034,.028)),ell(p,(0,.15,0),(.05,.05,.035))]+[cap(p,(s*.03,.14,0),(s*.19,.2,0),.026,.012) for s in (1,-1)]+[cap(p,(s*.19,.2,0),(s*.23,.3,0),.013,.002) for s in (1,-1)]),((-.26,-.33,-.05),(.26,.32,.05)),'metal',('2a2329','7a5a50'),.007,.42,paint=lambda p,n:[(ln(p-A(0,.15,0),axis=-1)<.045,'ffb040',0,.2,1.)]); return t.build(o)
def finn(o): # C: lính giáo
    t=Tuong('finn','m',.95,.92); t.brow='6a4422'; base(t,('4a3a20','8a7038')); shirt(t,('7a2a22','b04a38'),th=.022,wr=.006); pants(t,('4a4032','7a6a50')); boots(t,('3a2415','6f4a2c'),.28); belt(t,('33241a','6a4526'),th=.03)
    t.add('vay',lambda p:t.skirt(p,t.hy-.2,.225,8,.03),((-.3,t.hy-.25,-.28),(.3,t.hy+.16,.28)),'cloth',('7a2a22','b04a38'),'skirt',.0105,.5); t.add('giap da',lambda p:np.maximum(t.torso(p)-.034,slab(p[...,1],t.sy+.02,t.cy+.13))+.004*np.abs(np.sin(p[...,0]*60))*1.,BB(t,.32,t.hy,t.cy+.2,.22),'leather',('4a2c18','8d5e38'),('spine','chest'),.0095,.5); t.add('toc',lambda p:t.hairbase(p,.012)+t.strands(p),((-.15,t.c[1]-.12,-.17),(.15,t.c[1]+.2,.13)),'hair',('5a3418','a8703a'),'head',.0062,.35)
    t.add('mu',lambda p:np.minimum(np.maximum(shell(ell(p,t.c+A(0,.06,-.012),(.128,.118,.14)),.008),-(p[...,1]-t.c[1]-.075)),np.maximum(np.abs(p[...,1]-t.c[1]-.078+.25*(np.hypot(p[...,0],p[...,2]+.0)-.13))-.008,np.maximum(np.hypot(p[...,0],p[...,2])-.215,.115-np.hypot(p[...,0],p[...,2])))),((-.23,t.c[1]+.03,-.23),(.23,t.c[1]+.21,.23)),'metal',('6a7078','a8afb6'),'head',.0068,.45)
    S(t,'can',rod(-.75,1.05,.014),((-.02,-.78,-.02),(.02,1.08,.02)),'wood',('5a3a20','a87848'),.0065,.4); S(t,'mui',lambda p:np.minimum(blade(1.36,.038,.011,1.08,0,.3)(p),cap(p,(0,1.02,0),(0,1.1,0),.021)),((-.05,.98,-.03),(.05,1.38,.03)),'metal',('7a828a','cfd6dc'),.0055,.35); S(t,'tua',lambda p:cap(p,(0,1.0,0),(0,.88,0),.02,.032)+.006*noise(p*[60,12,60],1),((-.05,.83,-.05),(.05,1.04,.05)),'fur',('8a1a14','d84a34'),.0065,.4); return t.build(o)
def mira(o): # C: dược sĩ
    t=Tuong('mira','f',1.0,.9,.95,1.03,skin=('a06a48','dca57c')); t.brow='2a1810'; base(t,('3a2a10','7a5a28')); shirt(t,('b8a07a','ead9b4'),sl=t.el[0]+.1,wr=.008); pants(t,('4a3a2a','6a553e')); boots(t,('3a2a18','6a4e30'),.26)
    t.add('vay',lambda p:t.skirt(p,.24,.3,11,.0,amp=.014),((-.38,.2,-.35),(.38,t.hy+.16,.35)),'cloth',('3f5a34','6d9050'),'skirt',.012,.5); t.add('tap de',lambda p:np.maximum(np.maximum(np.abs(np.hypot(p[...,0],p[...,2]/.82)-(.128+.17*np.clip((t.hy+.13-p[...,1])/.73,0,1)**.75)-.012)-.008,np.abs(p[...,0])-.1-.03*np.clip(t.hy+.1-p[...,1],0,1)),np.maximum(slab(p[...,1],.36,t.hy+.13),-p[...,2])),((-.16,.33,0),(.16,t.hy+.15,.32)),'cloth',('c8b48c','f6ead0'),'skirt',.0095,.5); t.add('yem',lambda p:np.maximum(t.torso(p)-.022,np.maximum(slab(p[...,1],t.hy+.1,t.cy+.03),np.abs(p[...,0])-.1+.0*p[...,2])),BB(t,.2,t.hy,t.cy+.1,.2),'cloth',('3f5a34','7da05c'),('hips','spine','chest'),.0095,.5); belt(t,('3a2415','7a4e2c'))
    t.add('toc',lambda p:sm(.02,t.hairbase(p,.018),*[ell(ab(p),t.c+A(.1+.012*np.sin(i),-.07-.05*i,.035+.01*i),(.028,.032,.028)) for i in range(5)])+t.strands(p),((-.17,t.c[1]-.33,-.18),(.17,t.c[1]+.2,.15)),'hair',('24140e','6a4028'),'head',.0062,.35)
    def hat(p): c=t.c; r=np.hypot(p[...,0],p[...,2]+.02); b=np.maximum(np.abs(p[...,1]-c[1]-.09-.35*(.0+np.clip(r-.14,0,1))*0+.6*np.clip(r-.17,0,1)**1.2)-.008,r-.29); return sm(.02,b,np.maximum(ell(p,c+A(0,.09,-.015),(.132,.13,.145)),-(p[...,1]-c[1]-.085)))+.0025*np.sin(r*190)
    t.add('non',hat,((-.32,t.c[1]+.0,-.34),(.32,t.c[1]+.24,.3)),'wood',('a8843e','ecd08a'),'head',.0085,.5,lambda p,n:[((np.abs(p[:,1]-t.c[1]-.115)<.016)&(np.hypot(p[:,0],p[:,2])<.16),'8a2f3a',0,.9,0)])
    def bag(p): return np.minimum(ell(p,(-.17*1.,t.hy-.02,.02),(.055,.075,.085)),np.maximum(t.torso(p)-.026,np.abs(p[...,0]*-.72+(p[...,1]-t.cy)*.7)-.014))
    t.add('tui',bag,BB(t,.25,t.hy-.12,t.cy+.2,.2),'leather',('4a2c18','93613a'),('hips','spine','chest'),.0085,.5); S(t,'binh',lambda p:np.minimum(ell(p,(0,.03,0),(.05,.05,.05)),np.maximum(shell(rod(.06,.12,.018)(p),.004),slab(p[...,1],.06,.125))),((-.07,-.03,-.07),(.07,.14,.07)),'glow',('2f9a30','baff70'),.006,.3); S(t,'nut',rod(.115,.14,.015),((-.03,.09,-.03),(.03,.17,.03)),'wood',('7a5230','c09868'),.005,.2); return t.build(o)
def tobin(o): # C: thợ săn bẫy
    t=Tuong('tobin','m',1.02,1.0,.98,skin=('a87456','dba585')); t.brow='4a3420'; base(t,('3a4a30','6a8a50')); shirt(t,('6a5a3c','9c8a5c'),wr=.007); pants(t,('3d3a2c','5f5a42')); boots(t,('33241a','6a4526'),.42)
    t.add('ao vest',lambda p:np.maximum(np.maximum(t.torso(p)-.03,slab(p[...,1],t.hy+.02,t.cy+.14)),np.where(p[...,2]>0,.03+.12*np.clip(p[...,1]-t.cy,0,1)-np.abs(p[...,0]),-1)),BB(t,.32,t.hy-.02,t.cy+.2,.22),'leather',('4a3018','8f6a3c'),('hips','spine','chest'),.0095,.5); belt(t,('33241a','6a4526'),th=.034); t.add('vay',lambda p:t.skirt(p,t.hy-.15,.23,6,.06),((-.3,t.hy-.2,-.28),(.3,t.hy+.16,.28)),'leather',('4a3018','8f6a3c'),'skirt',.0105,.5)
    t.add('toc',lambda p:t.hairbase(p,.014)+t.strands(p),((-.15,t.c[1]-.12,-.17),(.15,t.c[1]+.2,.13)),'hair',('3a2414','7a5432'),'head',.0062,.35); t.add('rau',lambda p:t.beard(p,.025,.058)+t.strands(p),((-.12,t.c[1]-.2,-.03),(.12,t.c[1]+.02,.17)),'hair',('3a2414','7a5432'),'head',.0062,.35)
    def cap_(p): c=t.c; q=p-c; b=np.maximum(ell(p,c+A(0,.085,-.015),(.13,.1,.15)),-(q[...,1]-.075)); br=np.maximum(np.abs(q[...,1]-.075+.18*np.clip(q[...,2],-.05,1)-.25*np.clip(-q[...,2]-.08,0,1))-.009,ell(p*[1,0,1],(0,0,.03),(.14,1,.23))*1.); return sm(.015,b,br)
    t.add('mu',cap_,((-.17,t.c[1]+.0,-.24),(.17,t.c[1]+.21,.3)),'cloth',('3a4a24','6a8440'),'head',.0078,.5); t.add('long vu',lambda p:np.maximum(ell(p,t.c+A(.135,.2,-.06),(.012,.15,.032),rot('x',-.5)),-9),((.1,t.c[1]+.04,-.2),(.17,t.c[1]+.36,.08)),'cloth',('8a1f16','e8583c'),'head',.006,.4); t.add('khan co',lambda p:torus(p*[1,1.2,1.1],(0,(t.cy+.2)*1.2,0),.075,.032,1)+.006*np.sin(np.arctan2(p[...,0],p[...,2])*9),((-.13,t.cy+.13,-.12),(.13,t.cy+.27,.12)),'cloth',('7a2a22','b85a3c'),'chest',.008,.5)
    S(t,'than no',lambda p:np.minimum.reduce([np.maximum(np.maximum(np.abs(p[...,1]-.07)-.022,np.abs(p[...,2])-.02),slab(p[...,0],-.28,.42)),cap(p,(0,.05,0),(-.02,-.06,0),.016),cap(p,(-.2,.06,0),(-.34,.02,0),.026,.042)]),((-.4,-.1,-.06),(.45,.12,.06)),'wood',('4a2c18','99683c'),.0068,.4)
    S(t,'canh no',lambda p:np.minimum(np.maximum(np.hypot(p[...,0]-.4+1.1*p[...,2]**2,p[...,1]-.08)-.017+.02*np.abs(p[...,2]),np.abs(p[...,2])-.34)*.8,cap(p,(.42,.08,0),(.47,.08,0),.022)),((.22,.03,-.36),(.5,.13,.36)),'metal',('4a4f56','9aa2ab'),.0068,.4); S(t,'mui ten',lambda p:np.minimum(cap(p,(-.02,.1,0),(.46,.1,0),.006),cap(p,(.46,.1,0),(.54,.1,0),.015,.002)),((-.04,.07,-.03),(.56,.13,.03)),'metal',('8a8f95','dfe5ea'),.005,.3); return t.build(o)
ALL=[ignar,volkar,seraphine,yselda,vesna,torvald,borin,elara,roland,finn,mira,tobin]
def run(f):
    a=time.time()
    try: return f'{time.time()-a:.0f}s '+f('web') if 0 else (lambda r:f'{time.time()-a:.0f}s {r}')(f('web'))
    except Exception as e:
        import traceback; return f.__name__+' LỖI '+traceback.format_exc()[-700:]
if __name__=='__main__':
    L=[f for f in ALL if len(sys.argv)<2 or f.__name__ in sys.argv[1:]]
    with Pool(4) as po:
        for r in po.imap_unordered(run,L): print(r,flush=True)
