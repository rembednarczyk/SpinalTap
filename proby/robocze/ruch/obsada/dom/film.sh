#!/bin/bash
# kolumny: dzis i przyjete dla nowych ujęć, potem po poprawkach; źródła „przyjęte” z 8666374c6 (dwa pliki) na czas zdjęć
O=/tmp/claude-0/s/999399459739/scratchpad/ruch/obsada; W=/home/user/SpinalTap/.claude/worktrees/obsada; cd $W; K=$O/klatki4; R=packages/engine/src/renderer
F="node tools/animations/src/porownaj/film/film.ts /root/mixamo $K --obsada"
run() { $O/sam.sh timeout 900 $F "$@" || echo "BŁĄD $*"; }
mkdir -p $K; for n in 07 09 26 27 29 30; do [ -d $K/$n-dzis ] || cp -r $O/klatki2/$n-dzis $K/; [ -d $K/$n-przyjete ] || cp -r $O/klatki2/$n-nowe $K/$n-przyjete; mkdir -p $K/$n-nowe; cp $O/klatki2/$n-nowe/obrys.json $K/$n-nowe/; done
run --kolumna dzis --obrys --ujecia 31,32,33,34,35,36,37; run --kolumna nowe --obrys --ujecia 31,32,33,34,35,36,37
echo OBRYS
run --kolumna nowe --ujecia 7,9,26,27,30,31; echo A; run --kolumna nowe --ujecia 29,32,33,34; echo B; run --kolumna nowe --ujecia 35,36,37; echo C
run --kolumna dzis --ujecia 31,32,33; run --kolumna dzis --ujecia 34,35,36,37; echo D
