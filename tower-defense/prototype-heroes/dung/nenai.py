# tách nền bằng BiRefNet (MIT): python nenai.py <tên=ảnh> <hai hình 1|0> ... → zi_ra/<tên>.mask.png (xám, cùng cỡ ảnh)
import sys; H='/hy'; sys.path.insert(0,H+'/lib2')
import numpy as np,cv2,onnxruntime as o
s=o.SessionOptions(); s.intra_op_num_threads=4; s.enable_cpu_mem_arena=False; S=o.InferenceSession(H+'/nen/m.onnx',s,providers=['CPUExecutionProvider']); q=S.get_inputs()[0].name
def cat(a):
    h,w=a.shape[:2]; n=max(h,w); t,l=(n-h)//2,(n-w)//2; b=cv2.copyMakeBorder(a,t,n-h-t,l,n-w-l,cv2.BORDER_REPLICATE); x=(cv2.resize(b,(1024,1024),interpolation=cv2.INTER_CUBIC)[...,::-1]/255.-[.485,.456,.406])/[.229,.224,.225]; y=S.run(None,{q:x.transpose(2,0,1)[None].astype(np.float32)})[-1][0,0]; y=1/(1+np.exp(-y)) if y.min()<-.01 or y.max()>1.01 else y; return cv2.resize(y.astype(np.float32),(n,n))[t:t+h,l:l+w]
for a in sys.argv[2:]:
    t,f=a.split('='); im=cv2.imread(f); w=im.shape[1]; m=np.hstack([cat(im[:,:w//2]),cat(im[:,w//2:])]) if sys.argv[1]=='2' else cat(im); cv2.imwrite(f'{H}/zi_ra/{t}.mask.png',(m*255).clip(0,255).astype(np.uint8)); print(t,m.mean(),flush=True)
