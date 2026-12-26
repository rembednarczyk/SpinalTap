cd /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/gen22/stroj/gra/strona
for v in $1; do m=../../$v.vrm; [ $v = dzis ] && m=/home/user/SpinalTap/packages/app/public/models/seki.vrm
timeout 400 nice -n 10 node shot.mjs $m --out ../wyniki/$v --sheets ${2:-obrot,obrotnoc,ruch,cel,ekw,noc,fpp,odleglosci} > ../$v.log 2>&1; echo $v $?; done
