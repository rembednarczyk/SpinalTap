#!/bin/bash
S=/tmp/claude-0/s/999399459739/scratchpad/ruch/obsada
KOL=dzis,nowe KTO=ume,sachiko,kiku,setsuko RUCHY=chod,bieg,wstawanie-powalony,bieg-postoj-bieg OD=0.3 $S/s.sh s5.txt; echo S5
# obraz: Ume wstawanie z boku, z tyłu, chód, bieg z boku i z przodu
cd /home/user/SpinalTap/.claude/worktrees/obsada
F="node tools/animations/src/porownaj/film/film.ts /root/mixamo $S/klatki2 --obsada"
for k in nowe dzis; do $S/sam.sh timeout 900 $F --kolumna $k --ujecia 9,27,28,29,30 --obrys; done; echo OBRYS
$S/sam.sh timeout 900 $F --kolumna nowe --ujecia 7,9,26,27,28; echo NOWE
$S/sam.sh timeout 900 $F --kolumna nowe --ujecia 29,30; 
$S/sam.sh timeout 900 $F --kolumna dzis --ujecia 9,27,28,29,30; echo GOTOWE
