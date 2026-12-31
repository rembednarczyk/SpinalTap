#!/bin/bash
S=/tmp/claude-0/s/999399459739/scratchpad/ruch/obsada; cd /home/user/SpinalTap/.claude/worktrees/obsada
KOL=nowe KTO=ume,sachiko RUCHY=chod,bieg,wstawanie-powalony,bieg-postoj-bieg OD=0.4 WIERSZE=1 $S/s.sh s14.txt; echo S14
F="node tools/animations/src/porownaj/film/film.ts /root/mixamo $S/klatki2 --obsada"
$S/sam.sh timeout 900 $F --kolumna nowe --ujecia 7,9,26,27,28; echo N5
$S/sam.sh timeout 900 $F --kolumna nowe --ujecia 29,30; echo N6
