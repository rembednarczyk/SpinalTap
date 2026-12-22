# gra.sh <model bez .vrm, w tym katalogu> <arkusze> [lata|latad]: silnik z łatkami (lata: dzisiejsze cieniowanie, latad: docelowe), armsOut 12; kopia silnika ze spodnie-2/po
R=/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/gen22/stroj; cd $R/talia-3/po/gra
L=; case ${3:-lata} in lata) export DIST=$R/spodnie-2/po/silnik/dist/;; latad) export DIST=$R/spodnie-2/po/silnik/dist-d/; L="--look shader";; helm) export DIST=$R/talia-3/po/helm/dist/;; helmd) export DIST=$R/talia-3/po/helm/dist-d/; L="--look shader";; esac
o=$(basename $1)${4:+-$4}; timeout 580 nice -n 10 node shot.mjs ../$1.vrm --out wyniki/$o --sheets $2 $L --entry '{"armsOut":12}' > $o.log 2>&1; echo $o $?; grep -E "razem_s|PAGEERROR|BLAD" $o.log
