#!/bin/bash
S=/tmp/claude-0/s/999399459739/scratchpad; cd $S/v-obsada2-wt
F() { /home/user/bin/seki-heavy timeout 900 node tools/animations/src/porownaj/film/film.ts /root/mixamo $S/ruch/obsada-kontrola/klatki --obsada --kolumna $1 --ujecia $2 $3 || echo "BLAD $1 $2"; }
ALL=$(seq -s, 0 25)
for k in dzis nowe; do F $k $ALL --obrys; done
for g in 0,1,2 3,4 5,6,16,17 7,8,9,10 11,12,13,14,15 18,19,20 21,22 23,24,25; do for k in dzis nowe; do F $k $g; done; done
echo KONIEC
