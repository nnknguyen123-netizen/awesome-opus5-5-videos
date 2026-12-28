# python dat.py <thư mục ra của Blender> <thư mục web> <cỡ ảnh màu> <tên> ... : chép áo choàng và da đã nướng bóng ra trang
import sys,os,shutil; from PIL import Image
V,D,S=sys.argv[1],sys.argv[2],int(sys.argv[3])
def anh(a,b,s,q): x=Image.open(a); x=x if x.width<=s else x.resize((s,int(x.height*s/x.width)),Image.LANCZOS); x.save(b,quality=q)
for t in sys.argv[4:]:
    for e in('json','bin'):
        if os.path.exists(f'{V}/{t}.{e}'): shutil.copy(f'{V}/{t}.{e}',f'{D}/{t}.{e}')
    for a,k,q in(('mau.jpg',1,84),('pbr.jpg',.5,80),('vai.webp',.5,84),('vainoi.jpg',.5,82),('vaipbr.jpg',.5,80),('vaisang.jpg',.25,80)):
        if os.path.exists(f'{V}/{t}-{a}'): anh(f'{V}/{t}-{a}',f'{D}/{t}-{a}',int(S*k),q)
