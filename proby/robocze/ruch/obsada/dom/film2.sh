#!/bin/bash
O=/tmp/claude-0/s/999399459739/scratchpad/ruch/obsada; cd /home/user/SpinalTap/.claude/worktrees/obsada; K=$O/klatki4
F="node tools/animations/src/porownaj/film/film.ts /root/mixamo $K --obsada"
for u in 29,30,31 7,9,32,33 35,36 26,34 27,37; do $O/sam.sh timeout 900 $F --kolumna nowe --ujecia $u || echo "BŁĄD $u"; done; echo KONIEC
