#!/bin/bash
# po klatkach: film trzech kolumn, film przejść, paski, build i dist-po
cd /home/user/SpinalTap/.claude/worktrees/ruch; R=/tmp/claude-0/s/999399459739/scratchpad/ruch; S=$R/seki; K=$S/klatki; H=/home/user/bin/seki-heavy
$H timeout 900 pnpm build > $S/build.log 2>&1; echo BUILD $?
rm -rf $S/dist-po.new; cp -r packages/app/dist $S/dist-po.new && git rev-parse HEAD > $S/dist-po.new/sha.txt && rm -rf $S/dist-po && mv $S/dist-po.new $S/dist-po && echo DIST
for i in $(seq 200); do grep -qE "GOTOWE|Error" $S/film.log && break; sleep 5; done
F="node tools/animations/src/porownaj/film/film.ts /root/mixamo $K"
$H timeout 900 $F --out $S/film1.mp4 && echo FILM1
$H timeout 900 $F --ark $S/ark-calosc.png --ujecia 0,2,4,6,7,8,10 && echo ARK
for n in 06 07 09; do ln -sfn $R/klatki2/$n-nowe $K/$n-przyjete; done
$R/pasek.sh $K 07 $S/_a.jpg "oryginal dzis przyjete nowe" 14 18 22 26 30 34 38 42 46
$R/pasek.sh $K 09 $S/_b.jpg "oryginal dzis przyjete nowe" 10 14 18 22 26 30 34 40 48
$R/pasek.sh $K 06 $S/_c.jpg "oryginal dzis przyjete nowe" 26 30 34 36 38 40 42 44 46 48 50 53
ffmpeg -y -loglevel error -i $S/_a.jpg -i $S/_b.jpg -i $S/_c.jpg -filter_complex "[0]scale=1560:-2[a];[1]scale=1560:-2[b];[2]scale=1560:-2[c];[a][b][c]vstack=inputs=3" -update 1 $S/ark1.png && echo ARK1
i=(); f=""; c=""; k=0; for n in 11 12 13 14; do i+=(-framerate 30 -i $K/$n-dzis/%04d.jpg -framerate 30 -i $K/$n-nowe/%04d.jpg); f+="[$((k*2)):v]drawtext=text='dziś':x=12:y=12:fontsize=24:fontcolor=white:box=1:boxcolor=black@0.5[x$k];[$((k*2+1)):v]drawtext=text='nowe':x=12:y=12:fontsize=24:fontcolor=white:box=1:boxcolor=black@0.5[y$k];[x$k][y$k]hstack[v$k];"; c+="[v$k]"; k=$((k+1)); done
ffmpeg -y -loglevel error "${i[@]}" -filter_complex "$f${c}concat=n=4:v=1[o]" -map "[o]" -c:v libx264 -pix_fmt yuv420p -crf 22 -movflags +faststart $S/przejscia1.mp4 && echo PRZEJSCIA; echo KONIEC
