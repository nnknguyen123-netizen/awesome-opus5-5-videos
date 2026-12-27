import sys; H='/hy'; sys.path[:0]=[H+'/lib2',H+'/chay']
import torch,importlib; from diffusers import ZImagePipeline; from transformers import AutoTokenizer,Qwen3Model
D=H+'/zi'; P=importlib.import_module(sys.argv[1]).P; pick=sys.argv[3:] or list(P); torch.set_num_threads(4)
pp=ZImagePipeline(scheduler=None,vae=None,tokenizer=AutoTokenizer.from_pretrained(D+'/tokenizer'),transformer=None,text_encoder=Qwen3Model.from_pretrained(D+'/text_encoder',dtype=torch.bfloat16))
import os; f=D+'/'+sys.argv[2]; o=torch.load(f) if os.path.exists(f) else {}
with torch.inference_mode():
    for k in pick: o[k]=[x.clone() for x in pp.encode_prompt(P[k],device='cpu',do_classifier_free_guidance=False)[0]]
torch.save(o,f); print('mã',list(o))
