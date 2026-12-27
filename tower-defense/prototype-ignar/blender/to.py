# tô ảnh 2048 cho vải, viền, khoá, tóc
import numpy as np,cv2; from scipy import ndimage as nd
S=2048; rng=np.random.default_rng(3); ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1)); mix=lambda a,b,k:a*(1-k)+b*k
def ns(h,w,sy,sx): g=rng.random((int(h/sy)+4,int(w/sx)+4)).astype(np.float32); return cv2.resize(g,None,fx=sx,fy=sy,interpolation=cv2.INTER_CUBIC)[:h,:w].clip(0,1)
def fb(h,w,sy,sx,o=4): r=0;a=.5;t=0
def fbm(h,w,sy,sx,o=4):
    r=np.zeros((h,w),np.float32); a=.5; t=0
    for k in range(o): r+=a*ns(h,w,max(sy/2**k,1),max(sx/2**k,1)); t+=a; a*=.55
    return r/t
C=np.zeros((S,S,3),np.float32); AL=np.ones((S,S),np.float32); EM=np.zeros((S,S,3),np.float32); HT=np.full((S,S),.5,np.float32); RG=np.full((S,S),.8,np.float32); MT=np.zeros((S,S),np.float32)
rgb=lambda *a:np.array(a,np.float32)
# vải
x0,y0,x1,y1=0,0,1408,2048; H,W=y1-y0,x1-x0; Y,X=np.mgrid[:H,:W].astype(np.float32); u=(X-8)/1392*2-1; w=(Y-8)/2032
c=mix(rgb(150,21,17),rgb(88,11,12),ss(.0,1.,w)[...,None]); n1=fbm(H,W,220,60)[...,None]; n2=fbm(H,W,30,30)[...,None]; c=c*(.72+.5*n1)*(.86+.28*n2); wv=.5+.25*np.sin(X*np.pi/2.0)*1+.25*np.sin(Y*np.pi/2.0+np.pi*(X//2%2)); c*=(.9+.2*wv)[...,None]
# viền dệt vàng cháy: hai dải và vảy
ex=(1-np.abs(u))*696; bd=(ex<74); d=ex; sy=(Y/26); k=np.floor(d/18); sx=((d/18)%1)-.5; yy=((sy+.5*(k%2))%1)-.5; sc=np.sqrt(sx**2+(yy)**2)*2; vay=ss(1.05,.7,sc)*(.6+.4*ss(.5,-.5,yy)); gold=rgb(196,128,52)
tr=rgb(34,13,12)*(1)+0*c; tr=tr*(.5+.9*vay[...,None])+gold*.30*(ss(.25,.0,np.abs(sc-.88))*ss(.2,-.5,yy))[...,None]; b=ss(76,72,ex)*ss(6,10,ex); c=mix(c,tr,b[...,None])
ln=np.maximum(ss(4,2,np.abs(ex-78)),ss(4,2,np.abs(ex-8))); ln=np.maximum(ln,ss(2,1,np.abs(ex-88))*.8); c=mix(c,gold*(.75+.5*n2),ln[...,None]*.95)
# hoa văn lửa mờ chạy dọc giữa lưng
# rách và cháy mép
e=fbm(H,W,150,95,5); e2=fbm(H,W,46,30,4); saw=np.abs(((u*4.6+.6*np.sin(u*5)+.25*(e2-.5))%1)-.5)*2; edge=.99-.13*saw**1.5*(.5+1.0*e)-.09*e2; sid=1-.10*ss(.45,.9,w)*fbm(H,W,60,60,4)**1.6*1.8-.004
hole=fbm(H,W,70,46,4); ms=np.maximum.reduce([(w-edge)/.02,(np.abs(u)-sid)/.03,(hole-1.02+.33*ss(.62,.95,w))/.028]); al=ms<0; dd=nd.distance_transform_edt(al).astype(np.float32); lw=ss(.42,.62,w); dd=np.where(lw>0,dd,999)
burn=ss(74,8,dd+26*(e2-.5))*lw; c=mix(c,rgb(16,9,8),(burn*.97)[...,None]); char=ss(120,30,dd+50*(e-.5))*lw*.55; c=c*(1-char[...,None])
em=(ss(9,1.5,dd)+.55*ss(20,8,dd)*ss(.45,.62,e2))*lw; em=em.clip(0,1.2); crk=ss(.022,.0,np.abs(fbm(H,W,40,40,4)-.5))*ss(70,20,dd)*lw*.9; em=np.maximum(em,crk); Ec=mix(rgb(255,60,8),rgb(255,190,80),ss(.6,1.1,em)[...,None])*em[...,None]
# đốm than hồng rải lên trên
sp=(rng.random((H,W))>.99975).astype(np.float32)*ss(.55,.95,w); sp=cv2.GaussianBlur(sp,(0,0),2.0)*18; Ec=np.maximum(Ec,rgb(255,96,20)*sp.clip(0,1)[...,None])
C[y0:y1,x0:x1]=c; AL[y0:y1,x0:x1]=al; EM[y0:y1,x0:x1]=Ec; HT[y0:y1,x0:x1]=.35*wv+.5*vay*b+.4*ln; RG[y0:y1,x0:x1]=.86-.3*ln-.3*b; MT[y0:y1,x0:x1]=.6*ln+.15*b
# tóc: sợi dọc nâu đen
H,W=910,632; Y,X=np.mgrid[:H,:W].astype(np.float32); w=Y/900; bend=10*np.sin(Y/170+X/60); g=rng.random((1,W+80)).astype(np.float32); g=.45*g+.55*cv2.GaussianBlur(g,(0,0),3)*1.0; st=cv2.remap(np.repeat(g,H,0),X+30+bend,Y,cv2.INTER_LINEAR); lk=cv2.remap(np.repeat(cv2.GaussianBlur(rng.random((1,W+80)).astype(np.float32),(0,0),9),H,0),X+30+bend*1.4,Y,cv2.INTER_LINEAR); lk=((lk-.5)*5+.5).clip(0,1)
c=mix(rgb(13,9,8),rgb(74,48,34),((st-.25)*1.5).clip(0,1)[...,None]*(.45+.55*lk[...,None])); c*=(.8+.35*np.sin(w*6+1))[...,None]*.9+.1; tip=.90-.17*lk-.22*(st-.5)*ss(.5,1,w); C[:H,1416:]=c; AL[:H,1416:]=(w<tip)|(w<.45); HT[:H,1416:]=st; RG[:H,1416:]=.55
# viền cổ da rồng: v dọc thân cuộn, u quanh thân
H,W=290,632; Y,X=np.mgrid[:H,:W].astype(np.float32); 
q1=X/632*8; q2=Y/290*44; yy=((q2+.5*(np.floor(q1)%2))%1)-.5; sx=q1%1-.5; sc=np.sqrt(sx**2+yy**2)*2; vy=ss(1.1,.6,sc); c=rgb(58,20,17)*(.35+.95*vy[...,None])*(.8+.4*fbm(H,W,40,40)[...,None])+rgb(190,120,52)*.35*ss(.3,0,np.abs(sc-.95))[...,None]*ss(.3,-.5,yy)[...,None]
C[1490:1780,1416:]=c; HT[1490:1780,1416:]=vy; RG[1490:1780,1416:]=.48; MT[1490:1780,1416:]=.35
# khoá: vòng vàng cũ, giữa là đá lửa
Y,X=np.mgrid[:268,:632].astype(np.float32); r=np.hypot(X-174,Y-120)/125; a=np.arctan2(Y-120,X-174); nn=fbm(268,632,20,20)[...,None]; c=rgb(168,112,50)*(.55+.7*nn)*(1-.45*ss(.05,0,np.abs(r-.62)))[...,None]*(.75+.4*np.abs(np.sin(a*8)))[...,None]; gem=ss(.5,.44,r); k=fbm(268,632,26,26); cr=ss(.05,0,np.abs(k-.5)); c=mix(c,rgb(60,10,6),gem[...,None]); C[1780:,1416:]=c; EM[1780:,1416:]=(rgb(255,90,20)*(.35+.9*cr)[...,None]*gem[...,None]).clip(0,255); RG[1780:,1416:]=.35; MT[1780:,1416:]=.9*(1-gem)
# tràn màu ra chỗ thủng để mép không viền trắng
ixs=nd.distance_transform_edt(AL<.5,return_distances=False,return_indices=True); C=C[tuple(ixs)]
np.savez('to.npz',C=C.clip(0,255),AL=AL,EM=EM.clip(0,255),HT=HT,RG=RG,MT=MT)
