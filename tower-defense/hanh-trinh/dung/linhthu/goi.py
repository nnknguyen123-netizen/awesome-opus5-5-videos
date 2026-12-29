# gói linh thú: đỉnh int16 theo khung bao, pháp tuyến int8, xương và trọng số, tam giác, khung nhịp int16
import json,numpy as np
def goi(ten,P,N,X,G,F,dac,xuong,C,K,khe=None,mau=None):
    P=np.asarray(P,float); lo,hi=P.min(0),P.max(0); K=np.asarray(K,float); km=float(np.abs(K[...,:3]).max()); o=b''; I={}
    N=np.asarray(N,float); N=N/np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-6)
    Q=K.copy(); Q[...,:3]/=km; assert len(P)<65536
    for k,a,t in (('p',(P-lo)/(hi-lo)*65535,'<u2'),('k',Q*32767,'<i2'),('f',F,'<u2'),('n',np.c_[N*127,np.zeros(len(N))],'i1'),('i',X,'u1'),('w',G,'u1'))+((('o',np.asarray(khe)*255,'u1'),) if khe is not None else ())+((('c',np.asarray(mau)*255,'u1'),) if mau is not None else ()): a=np.round(a).astype(t).ravel(); o+=b'\0'*(-len(o)%4); I[k]=[len(o),int(a.size)]; o+=a.tobytes()
    json.dump(dict(info=I,lo=lo.tolist(),hi=hi.tolist(),km=km,dac=int(dac),clip=C,xuong=[dict(ten=b['name'],cha=b['parent'],p=[round(float(x),4) for x in b['p']]) for b in xuong]),open(ten+'.json','w'),separators=(',',':')); open(ten+'.bin','wb').write(o); print(ten,len(o))
