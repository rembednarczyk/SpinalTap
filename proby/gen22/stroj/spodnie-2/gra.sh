# gra.sh <model bez .vrm> <arkusze> [main|galaz|shader]
R=/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/gen22; cd $R/stroj/spodnie-2/gra
case $1 in dzis) m=/home/user/SpinalTap/packages/app/public/models/seki.vrm;; A_po) m=../../../A_po.vrm;; v1) m=$R/seki/po/v1.vrm;; przed*) m=../wzor/$1.vrm;; *) m=../$1.vrm;; esac
L=; case ${3:-main} in shader) export DIST=$R/cien/dist-p/; L="--look shader"; s=_shader;; lata) export DIST=$R/stroj/spodnie-2/silnik/dist/; s=_lata;; latab) export DIST=$R/stroj/spodnie-2/silnik/dist-b/; s=_latab;; latad) export DIST=$R/stroj/spodnie-2/silnik/dist-d/; L="--look shader"; s=_latad;; galaz) export DIST=$R/seki/blisko-dzis/gra/dist/; s=_galaz;; *) export DIST=$R/stroj/spodnie-2/silnik/dist-main/; s=;; esac
timeout 280 nice -n 10 node shot.mjs $m --out wyniki/$1$s --sheets $2 $L > $1$s.log 2>&1; echo $1$s $?; grep -E "razem_s|PAGEERROR|BLAD" $1$s.log
