# python vaw.py <web> <tên> ...: chỉ thay trọng số xương của thân trong tệp đã có trên trang (giữ áo choàng, ảnh)
import sys,json,os; import numpy as np; os.chdir('/tmp/claude-0/s/382149440108/scratchpad/hy'); W=sys.argv[1]
for t in sys.argv[2:]:
    a=json.load(open(f't/{t}/{t}.json')); A=open(f't/{t}/{t}.bin','rb').read(); m=json.load(open(f'{W}/{t}.json')); B=bytearray(open(f'{W}/{t}.bin','rb').read()); p=a['parts'][0]; q=next(x for x in m['parts'] if x['ten']=='than'); assert [b['name'] for b in a['bones']]==[b['name'] for b in m['bones']]
    assert p['p'][1]==q['p'][1] and A[p['p'][0]:p['p'][0]+p['p'][1]*4]==bytes(B[q['p'][0]:q['p'][0]+q['p'][1]*4])
    for k in 'iw': B[q[k][0]:q[k][0]+q[k][1]]=A[p[k][0]:p[k][0]+p[k][1]]
    open(f'{W}/{t}.bin','wb').write(B); print(t,'xong')
