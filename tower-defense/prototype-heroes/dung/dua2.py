# python dua2.py <thư mục web> <cỡ ảnh> <tên> ... : chép tướng hoặc vũ khí ra trang
import sys,shutil; from PIL import Image; H='/hy/t/'; D,S=sys.argv[1],int(sys.argv[2])
for t in sys.argv[3:]:
    v=t[:2] in('v_','v5'); s=S//4 if v and S>=2048 else S//2 if v else S
    if not v: [shutil.copy(f'{H}{t}/{t}.{e}',f'{D}/{t}.{e}') for e in('json','bin')]
    for a,k,q in(('mau',1,84),('noi',.5,82),('pbr',.5,80),('sang',.5,80)): Image.open(f'{H}{t}/{a}.jpg').resize((int(s*k),)*2,Image.LANCZOS).save(f'{D}/{t}-{a}.jpg',quality=q)
