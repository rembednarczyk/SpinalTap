#!/bin/bash
O=/tmp/claude-0/s/999399459739/scratchpad/ruch/obsada; W=/home/user/SpinalTap/.claude/worktrees/obsada; cd $W; K=$O/klatki4; R=packages/engine/src/renderer
F="node tools/animations/src/porownaj/film/film.ts /root/mixamo $K --obsada"
for f in skirt-legs.ts upper-fit.ts; do git show 8666374c6:$R/$f > $R/$f; done
for n in 31 32 33 34 35 36 37; do mv $K/$n-nowe $K/$n-n; mkdir $K/$n-nowe; cp $K/$n-n/obrys.json $K/$n-nowe/; done
for u in 31,32,33 34,35,36 37; do $O/sam.sh timeout 900 $F --kolumna nowe --ujecia $u || echo "BŁĄD $u"; done
for n in 31 32 33 34 35 36 37; do mv $K/$n-nowe $K/$n-przyjete; mv $K/$n-n $K/$n-nowe; done
git checkout HEAD -- $R/skirt-legs.ts $R/upper-fit.ts; echo KONIEC
