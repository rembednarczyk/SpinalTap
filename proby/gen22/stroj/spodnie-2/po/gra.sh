# gra.sh <model bez .vrm> <arkusze> [main|lata|latad] : main bez łatki, lata z łatką obrysu i rękami, latad docelowe cieniowanie
R=/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/gen22/stroj/spodnie-2; cd $R/po/gra
case $1 in przed*|v1*) m=../wzor/$1.vrm;; *) m=../$1.vrm;; esac
L=; case ${3:-lata} in main) export DIST=$R/silnik/dist-main/; s=;; stara) export DIST=$R/silnik/dist/; s=_stara;; starad) export DIST=$R/silnik/dist-d/; L="--look shader"; s=_starad;; lata) export DIST=$R/po/silnik/dist/; s=_lata; E='{"armsOut":'${ARMS:-12}'}';; latad) export DIST=$R/po/silnik/dist-d/; L="--look shader"; s=_latad; E='{"armsOut":'${ARMS:-12}'}';; esac
timeout 280 nice -n 10 node shot.mjs $m --out wyniki/$1$s --sheets $2 $L --entry "${E:-{\}}" > $1$s.log 2>&1; echo $1$s $?; grep -E "razem_s|PAGEERROR|BLAD" $1$s.log
