cd /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/gen22/seki/blisko-dzis/gra/strona
for v in $1; do m=../../seki-glowa.vrm; [ $v = dzis ] && m=/home/user/SpinalTap/packages/app/public/models/seki.vrm; [ $v = v1 ] && m=../../../po/v1.vrm
timeout 120 nice -n 10 node shot.mjs $m --out ../wyniki/$v --sheets ${2:-dzien,noc,miny} > ../$v.log 2>&1; echo $v $?; done
