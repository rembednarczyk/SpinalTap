#!/bin/bash
# film.sh: klatki „nowe” wszystkich ujęć i „dziś” przejść, po najwyżej 3 ujęcia na wejście do kolejki; „dziś” 0-10 i „przyjęte” z klatki2
cd /home/user/SpinalTap/.claude/worktrees/ruch; R=/tmp/claude-0/s/999399459739/scratchpad/ruch; K=$R/seki/klatki; H=/home/user/bin/seki-heavy
F="node tools/animations/src/porownaj/film/film.ts /root/mixamo $K"; mkdir -p $K
for n in 00 01 02 03 04 05 06 07 08 09 10; do [ -e $K/$n-dzis ] || cp -r $R/klatki2/$n-dzis $K/$n-dzis; done
for u in ${NOWE:-7 8 9 10 0 1 2 3 4 5 11 12 13 14}; do $H timeout 900 $F --kolumna nowe --ujecia $u || exit 1; done
[ -n "$NOWE" ] || for u in 11 12 13 14; do $H timeout 900 $F --kolumna dzis --ujecia $u || exit 1; done
$H timeout 900 $F --kolumna oryginal --ujecia ${ORG:-0,1,2,3,4,5,6,7,8,9,10} && echo GOTOWE
