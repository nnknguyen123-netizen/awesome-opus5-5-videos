# canmat.sh <python có bpy> <thư mục nền> <thư mục ra> [tên...] : dựng ảnh cận mặt 5 sao cho Đấu Trường, rồi nén thành web/can-<tên>.jpg
# Thông số từng tướng: nâng, bề rộng khung (mét), dịch ngang, góc xoay. Chỉnh sao cho mũi nằm giữa ảnh
B=$1 NEN=$2 RA=$3; shift 3; D=$(cd "$(dirname "$0")" && pwd); export NEN WEB=$D/../web RIG=$D/../web; mkdir -p "$RA"
while IFS== read -r k v; do [ $# -gt 0 ] && [[ " $* " != *" $k "* ]] && continue; MAT=$v $B $D/anhtuong.py ${k}5 320 320 40 $RA/$k.png; done <<'X'
ignar=.103,.39,.027,10
morwen=.125,.39,.034,10
volkar=.115,.39,.011,10
seraphine=.135,.39,.018,10
kaelis=.135,.39,.023,10
pyrra=.135,.39,.027,10
yselda=.105,.39,.034,10
vesna=.145,.39,.023,10
raiden=.105,.39,.034,10
zaira=.135,.39,.027,10
torvald=.08,.41,.023,10
borin=.09,.43,.05,10
freya=.115,.39,.03,10
malrik=.105,.39,0,10
elara=.125,.39,.016,10
roland=.105,.39,.023,10
gideon=.115,.39,.023,10
halvar=.08,.41,.055,10
finn=.09,.39,.034,10
mira=.135,.39,.045,10
tobin=.09,.41,.023,10
lyra=.135,.39,.027,10
X
