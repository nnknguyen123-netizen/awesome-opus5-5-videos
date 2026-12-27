# bash lam.sh <tướng> : từ khối .npy tới trang xem
cd /hy; p=v/bin/python
$p chay/ghep2.py $1 && $p chay/mau3.py $1 | tail -1 && $p chay/xemm.py t/$1/mauxem.jpg t/$1
