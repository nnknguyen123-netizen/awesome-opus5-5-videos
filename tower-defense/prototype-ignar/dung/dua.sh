cd /tmp/claude-0/s/382149440108/scratchpad/hy/w; D=../../tuong3d/web; cp ignar3d.json $D/ignar.json; cp ignar3d.bin $D/ignar.bin
../v/bin/python -c "
from PIL import Image
for a,b,s,q in [('mau','mau',2048,86),('noi','noi',2048,84),('pbr','pbr',1024,82),('lua','lua',1024,84)]: Image.open(a+'.jpg').resize((s,s),Image.LANCZOS).save('$D/ig-'+b+'.jpg',quality=q)
for a in('kiem','kiemlua'): Image.open(a+'.jpg').save('$D/ig-'+a+'.jpg',quality=86)"
ls -la $D/ig*
