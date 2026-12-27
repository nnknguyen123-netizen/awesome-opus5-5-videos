# bash gan.sh <tướng>... : gắn xương, chép ra hai trang (2048 cho trang xem, 1024 cho trận)
cd /hy; p=v/bin/python
for k in "$@"; do $p chay/xuong2.py $k | tail -1; V=$($p -c "import sys;sys.path.insert(0,'chay');import ve;print(*{a[0] for a in ve.KIEU['$k'].get('vk',[])})"); $p chay/dua2.py ../doi/web 2048 $k $V; $p chay/dua2.py ../tran/web 1024 $k $V; done
