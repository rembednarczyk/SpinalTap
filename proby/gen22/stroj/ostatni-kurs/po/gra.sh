# gra.sh <model bez .vrm> <arkusze> [main|galaz|shader]
R=/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/gen22; cd $R/stroj/ostatni-kurs/po/gra
case $1 in dzis) m=/home/user/SpinalTap/packages/app/public/models/seki.vrm;; A_po) m=../../../A_po.vrm;; v1) m=$R/seki/po/v1.vrm;; stary) m=../../seki-ostatni-kurs.vrm;; *) m=../$1.vrm;; esac
L=; case ${3:-main} in shader) export DIST=$R/cien/dist-p/; L="--look shader"; s=_shader;; galaz) export DIST=$R/seki/blisko-dzis/gra/dist/; s=_galaz;; *) export DIST=$R/stroj/ostatni-kurs/ocena-wykonanie/dist/; s=;; esac
timeout 280 nice -n 10 node shot.mjs $m --out wyniki/$1$s --sheets $2 $L > $1$s.log 2>&1; echo $1$s $?; grep -E "razem_s|PAGEERROR|BLAD" $1$s.log
