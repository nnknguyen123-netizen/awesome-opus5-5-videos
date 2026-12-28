# python vaw.py <web> <tên> ...: chỉ thay hình bàn tay và trọng số xương của thân trong tệp đã có trên trang (giữ áo choàng, ảnh)
import sys,json,os; import numpy as np; os.chdir('/tmp/claude-0/s/382149440108/scratchpad/hy'); W=sys.argv[1]
for t in sys.argv[2:]:
    a=json.load(open(f't/{t}/{t}.json')); A=open(f't/{t}/{t}.bin','rb').read(); m=json.load(open(f'{W}/{t}.json')); B=bytearray(open(f'{W}/{t}.bin','rb').read()); p=a['parts'][0]; q=next(x for x in m['parts'] if x['ten']=='than'); assert [b['name'] for b in a['bones']]==[b['name'] for b in m['bones']]
    assert p['p'][1]==q['p'][1]
    for k,z in(('p',4),('n',1),('i',1),('w',1)): B[q[k][0]:q[k][0]+q[k][1]*z]=A[p[k][0]:p[k][0]+p[k][1]*z]
    open(f'{W}/{t}.bin','wb').write(B); print(t,'xong')
