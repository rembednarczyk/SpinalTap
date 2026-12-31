#!/bin/bash
O=/tmp/claude-0/s/999399459739/scratchpad/ruch/obsada
until grep -q KONIEC $O/dom/film2.log; do sleep 3; done
n=0; for k in dzis 6 5 5 dzis 6 6 5 dzis dzis 6 5; do n=$((n+1)); [ $k = dzis ] && a=dzis m=6 || a=nowe m=$k; echo "== $k"; NR=d$n MOST=$m $O/sam.sh timeout 600 node $O/dom/ulica4.mjs koszt $a $O/u4.json | grep -E "med|rror"; done; echo GOTOWE
