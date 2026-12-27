# bash nhom.sh <ra.jpg> <tướng>... : mỗi tướng một hàng 5 cảnh
o=$1; shift; for k in "$@"; do bash sk.sh $k; done; ../hy/v/bin/python - "$o" "$@" <<'P'
import sys,cv2,numpy as np
cv2.imwrite(sys.argv[1],np.vstack([cv2.resize(cv2.imread(f'x_{k}.jpg'),(2200,385)) for k in sys.argv[2:]]))
P
