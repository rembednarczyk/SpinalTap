# gra.sh nazwa model arkusze dist
cd $(dirname $0); export DIST=$PWD/$4/
timeout 280 nice -n 10 node strona/shot.mjs $2 --out gra/$1 --sheets $3 > gra-$1.log 2>&1; echo $1 $?; grep -E "razem_s|PAGEERROR|BLAD|SHADER|rror" gra-$1.log | head
