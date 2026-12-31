#!/bin/bash
S=/tmp/claude-0/s/999399459739/scratchpad
for k in dzis nowe; do $S/v-obs-film.sh $k 0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23 --obrys; done
for g in 0,1,2 5,6,7 3,4,16 8,9,10,11 12,13,14,15 17,18,19 20,21 22,23; do for k in dzis nowe; do $S/v-obs-film.sh $k $g || echo "BLAD $k $g"; done; done; echo KONIEC
