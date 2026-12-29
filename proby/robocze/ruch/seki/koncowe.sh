#!/bin/bash
# koncowe.sh: klatki „po poprawkach" ujęć 2, 9, 7, 8, 6 do klatki-koniec, potem ark-koniec.png i film-koniec.mp4 (oryginał | dziś | nowe)
cd /home/user/SpinalTap/.claude/worktrees/ruch; S=/tmp/claude-0/s/999399459739/scratchpad/ruch/seki; K=$S/klatki-koniec; mkdir -p $K
F="node tools/animations/src/porownaj/film/film.ts /root/mixamo $K"
for u in ${UJ:-2 9 7 8 6}; do /home/user/bin/seki-heavy timeout 900 $F --kolumna nowe --ujecia $u || exit 1; done
for n in 02 06 07 08 09; do for c in oryginal dzis; do [ -e $K/$n-$c ] || cp -r $S/klatki/$n-$c $K/$n-$c; done; ln -sfn $S/klatki/$n-nowe $K/$n-przyjety; ln -sfn $K/$n-nowe $K/$n-poprawiony; done
$F --out $S/film-koniec.mp4 --ujecia 2,9,7,8,6 && echo FILM
C="oryginal przyjety poprawiony"; P=$S/../pasek.sh
CY=0.35 $P $K 02 $S/_k1.jpg "$C" 10 12 14 16 18 28 30 32 34 36
$P $K 09 $S/_k2.jpg "$C" 48 51 53 55 56 57 58 59 60 63
$P $K 07 $S/_k3.jpg "$C" 14 20 26 30 34 38 42 46 50 56
CY=0.75 $P $K 08 $S/_k4.jpg "$C" 24 32 40 48 52 56 60 64 72 80
CY=1 $P $K 06 $S/_k5.jpg "$C" 42 43 44 45 46 47 48 49 50 52
ffmpeg -y -loglevel error -i $S/_k1.jpg -i $S/_k2.jpg -i $S/_k3.jpg -i $S/_k4.jpg -i $S/_k5.jpg -filter_complex "[0]scale=1560:-2[a];[1]scale=1560:-2[b];[2]scale=1560:-2[c];[3]scale=1560:-2[d];[4]scale=1560:-2[e];[a][b][c][d][e]vstack=inputs=5" -update 1 $S/ark-koniec.png && echo ARK; echo KONIEC
