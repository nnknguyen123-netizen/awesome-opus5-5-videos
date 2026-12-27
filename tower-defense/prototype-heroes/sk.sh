# bash sk.sh <tướng>: bốn cảnh vào x_<tướng>.jpg
cd //doi; export NODE_PATH=$(npm root -g); node xem.js 800 700 k1 "await Stage.ready;await Stage.show('$1');Stage.mode('view',1);run(1)" k2 "Stage.mode('face',1);run(.5)" k3 "Stage.mode('back',1);run(.5)" k4 "Stage.mode('fight',1);Stage.attack();run(.45)" k5 "run(2);Stage.skill();run(.9)" 2>&1 | head -12
../hy/v/bin/python -c "
import cv2,numpy as np
cv2.imwrite('x_$1.jpg',np.hstack([cv2.imread(f'x_k{k}.png') for k in(1,2,3,4,5)]))"
