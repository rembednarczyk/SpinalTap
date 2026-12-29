#!/bin/bash
# poscig-mier.sh <etykieta> <put|auto|pieszo ...>: pomiary po kolei, każdy osobnym wejściem do kolejki
S=/tmp/claude-0/s/999399459739/scratchpad; L=$1; shift; mkdir -p $S/poscig/$L
for w in "$@"; do case $w in
put) /home/user/bin/seki-heavy timeout 880 $S/poscig-put.sh $L;;
auto) N=auto V_MODES=auto /home/user/bin/seki-heavy timeout 880 $S/poscig-hunt.sh $L;;
hunt) /home/user/bin/seki-heavy timeout 880 $S/poscig-hunt.sh $L;;
esac; echo "$w $(date +%T)" >> $S/poscig/$L/gotowe; done
