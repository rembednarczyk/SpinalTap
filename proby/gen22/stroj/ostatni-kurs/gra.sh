# gra.sh <model bez .vrm> <arkusze> [dzis|shader]
R=/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/gen22; cd $R/stroj/ostatni-kurs/gra
case $1 in dzis) m=/home/user/SpinalTap/packages/app/public/models/seki.vrm;; A_po) m=../../A_po.vrm;; *) m=../$1.vrm;; esac
if [ "$3" = shader ]; then export DIST=$R/cien/dist-p/; L="--look shader"; s=_shader; else export DIST=$R/seki/blisko-dzis/gra/dist/; fi
timeout 280 nice -n 10 node shot.mjs $m --out wyniki/$1$s --sheets $2 $L > $1$s.log 2>&1; echo $1$s $?; grep -E "razem_s|PAGEERROR|BLAD" $1$s.log
