# gra.sh <model.vrm> <nazwa> <arkusze> lata|latad
R=/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/gen22/stroj; cd $R/talia-3/ocena
L=;D=dist; [ "$4" = latad ] && { D=dist-d;L="--look shader"; }
DIST=$R/spodnie-2/po/silnik/$D/ timeout 1500 nice -n 5 node shot.mjs $1 --out w/$2 --sheets $3 $L --entry '{"armsOut":12}' > $2.log 2>&1; echo $2 $?; grep -E "razem_s|PAGEERROR|BLAD|kolana" $2.log|cut -c1-300
