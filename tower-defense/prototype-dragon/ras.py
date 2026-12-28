import numpy as np
def ras(p,F,W,H,att,z=None):
    # quét tam giác theo lô có cùng cỡ khung bao, nhanh hơn vòng lặp từng tam giác
    out=np.zeros((H,W,att.shape[1]),np.float32); zb=np.full(H*W,-1e9,np.float32); A=p[F].astype(np.float64); lo=np.floor(A.min(1)).astype(int); hi=np.ceil(A.max(1)).astype(int)+1; n=np.maximum(hi-lo,1); D=(A[:,1,0]-A[:,0,0])*(A[:,2,1]-A[:,0,1])-(A[:,1,1]-A[:,0,1])*(A[:,2,0]-A[:,0,0]); ok=np.abs(D)>1e-12; sz=np.stack([2**np.ceil(np.log2(n[:,0])),2**np.ceil(np.log2(n[:,1]))],1).astype(int); fo=out.reshape(-1,att.shape[1]); PX=[];ZZ=[];TT=[];B1=[];B2=[]
    for wh in np.unique(sz[ok],axis=0):
        T=np.where(ok&(sz==wh).all(1))[0]; gx,gy=np.meshgrid(np.arange(wh[0]),np.arange(wh[1])); gx,gy=gx.ravel(),gy.ravel()
        for q in np.array_split(T,max(1,len(T)*len(gx)//3000000+1)):
            X=lo[q,0:1]+gx; Y=lo[q,1:2]+gy; a,b,c=A[q,0],A[q,1],A[q,2]; dx,dy=X+.5-a[:,0:1],Y+.5-a[:,1:2]; d=D[q][:,None]; u=(dx*(c[:,1]-a[:,1])[:,None]-dy*(c[:,0]-a[:,0])[:,None])/d; w=((b[:,0]-a[:,0])[:,None]*dy-(b[:,1]-a[:,1])[:,None]*dx)/d; M=(u>=-.02)&(w>=-.02)&(u+w<=1.02)&(X>=0)&(Y>=0)&(X<W)&(Y<H); i,k=np.nonzero(M); PX.append(Y[i,k]*W+X[i,k]); TT.append(q[i]); B1.append(u[i,k]); B2.append(w[i,k])
    PX,TT,B1,B2=map(np.concatenate,(PX,TT,B1,B2)); f=F[TT]; w0=1-B1-B2; zz=w0*z[f[:,0]]+B1*z[f[:,1]]+B2*z[f[:,2]] if z is not None else np.zeros(len(PX)); o=np.lexsort((zz,PX)); last=np.r_[PX[o][1:]!=PX[o][:-1],True]; o=o[last]; f=F[TT[o]]; fo[PX[o]]=w0[o,None]*att[f[:,0]]+B1[o,None]*att[f[:,1]]+B2[o,None]*att[f[:,2]]; zb[PX[o]]=zz[o]; return out,zb.reshape(H,W)
