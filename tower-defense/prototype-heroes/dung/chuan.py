# python chuan.py <tên> <ảnh>: tách hai hình, làm nét 4 lần, đưa về khung 2304x2880 (cao 2800, gót ở 2840), tìm khớp
import os,sys; H='/hy'; os.chdir(H); sys.path[:0]=[H+'/lib2',H+'/chay']
import numpy as np,cv2,torch,json; from scipy import ndimage as nd; from mang import N
FW,FH,HT,FT=2304,2880,2800,2840
def nen(a):
    H,W,_=a.shape; b=np.concatenate([a[:,:14],a[:,-14:]],1); bg=np.repeat(cv2.GaussianBlur(np.median(b,1,keepdims=True),(1,0),sigmaX=0.1,sigmaY=14) if 0 else nd.gaussian_filter1d(np.median(b,1),14,axis=0)[:,None],W,1)
    d=np.sqrt(((a-bg)**2).sum(-1)); m=d>float(os.environ.get('NG','20')); m=nd.binary_opening(m,iterations=1)|(d>45); lab,k=nd.label(m); s=nd.sum(m,lab,range(1,k+1)); m=lab==1+np.argmax(s)
    # lấp lỗ nhỏ (khe thật giữa tay và thân thì lớn và cùng màu nền)
    ho=nd.binary_fill_holes(m)&~m; lab,k=nd.label(ho)
    for i in range(1,k+1):
        q=lab==i
        if q.sum()<900 or d[q].mean()>9: m|=q
    # bỏ bóng đổ dưới chân: vùng xám không màu, sát đáy, gần giống nền
    return m
def main(ten,anh):
    os.makedirs(f't/{ten}',exist_ok=True); im=cv2.imread(anh).astype(np.float32); net=N(); MM=cv2.imread(f'zi_ra/{ten}.mask.png',0).astype(np.float32)/255; k=torch.load('w/esr.pth',map_location='cpu',weights_only=True); net.load_state_dict(k.get('params_ema',k)); net.eval(); torch.set_num_threads(4)
    col=np.abs(im-np.median(im[:, :20],(0,1))).max(-1).max(0)>30; mid=im.shape[1]//2; c=np.where(~col[mid-200:mid+200])[0]; cut=mid; res={}
    for n,a,al0 in(('front',im[:,:cut],MM[:,:cut]),('back',im[:,cut:],MM[:,cut:])):
        m=al0>.5; lab,k=nd.label(m); s_=nd.sum(m,lab,range(1,k+1)); m=lab==1+np.argmax(s_); al0=al0*nd.binary_dilation(m,iterations=2); ys,xs=np.where(m); y0,y1,x0,x1=ys.min(),ys.max()+1,xs.min(),xs.max()+1; p=12; Y0,Y1,X0,X1=max(0,y0-p),min(a.shape[0],y1+p),max(0,x0-p),min(a.shape[1],x1+p); q=a[Y0:Y1,X0:X1]/255; h,w=q.shape[:2]; o=np.zeros((h*4,w*4,3),np.float32)
        for y in range(0,h,192):
            b0,b1=max(0,y-16),min(h,y+208)
            with torch.inference_mode(),torch.autocast('cpu',dtype=torch.bfloat16): r=net(torch.from_numpy(q[b0:b1,:,::-1].copy()).permute(2,0,1)[None]).float()[0].permute(1,2,0).numpy()[...,::-1]
            e=min(h,y+192); o[y*4:e*4]=r[(y-b0)*4:(e-b0)*4]
        s=HT/((y1-y0)*4); A=np.array([[s,0,FW/2-((x0+x1)/2-X0)*4*s],[0,s,FT-(y1-Y0)*4*s]]); col4=cv2.warpAffine(o.clip(0,1)*255,A,(FW,FH),flags=cv2.INTER_AREA if s<1 else cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE)
        al=cv2.warpAffine(cv2.resize(al0[Y0:Y1,X0:X1],(w*4,h*4),interpolation=cv2.INTER_CUBIC),A,(FW,FH)); al=(cv2.GaussianBlur(al,(0,0),3).clip(0,1)*255); cv2.imwrite(f't/{ten}/{n}4.png',np.dstack([col4,al]).round().astype(np.uint8)); cv2.imwrite(f't/{ten}/than_{n}.png',cv2.resize(np.dstack([col4,al]),(FW//2,FH//2),interpolation=cv2.INTER_AREA).astype(np.uint8)); xs=np.where(al>128)[1]; res[n]=[int(xs.min()),int(xs.max())]; print(ten,n,'cao gốc',y1-y0,'tỉ lệ',round(s,2),res[n],flush=True)
    from transformers import AutoProcessor,VitPoseForPoseEstimation
    pr=AutoProcessor.from_pretrained('pose'); pm=VitPoseForPoseEstimation.from_pretrained('pose'); I=cv2.imread(f't/{ten}/front4.png',-1); q=I[...,:3]*(I[...,3:]/255.)+200*(1-I[...,3:]/255.); q=cv2.resize(q,(FW//2,FH//2)).astype(np.uint8)[...,::-1].copy(); bx=[[res['front'][0]/2,20,(res['front'][1]-res['front'][0])/2,1400]]; ip=pr(q,boxes=[bx],return_tensors='pt')
    with torch.inference_mode(): out=pm(**ip,dataset_index=torch.tensor([0]))
    r=pr.post_process_pose_estimation(out,boxes=[bx])[0][0]; K=r['keypoints'].numpy()*2; sc=r['scores'].numpy(); T=['nose','eyel','eyer','earl','earr','shl','shr','ell','elr','wrl','wrr','hil','hir','knl','knr','anl','anr']; json.dump({t:[float(a),float(b),float(c)] for t,(a,b),c in zip(T,K,sc)},open(f't/{ten}/khop.json','w')); v=q[...,::-1].copy()
    for (a,b) in K/2: cv2.circle(v,(int(a),int(b)),9,(0,0,255),-1)
    B=cv2.imread(f't/{ten}/than_back.png',-1); al=B[...,3:]/255.; cv2.imwrite(f't/{ten}/xem.jpg',cv2.resize(np.hstack([v,(B[...,:3]*al+np.array([80,200,80])*(1-al)).astype(np.uint8)]),None,fx=.5,fy=.5)); print(ten,'khớp',sc.round(2).min(),flush=True)
if __name__=='__main__':
    for a in sys.argv[1:]: main(*a.split('='))
