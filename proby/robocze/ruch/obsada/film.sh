#!/bin/bash
# film.sh: klatki obu kolumn po 4 ujęcia na przebieg
cd /home/user/SpinalTap/.claude/worktrees/obsada
O=/tmp/claude-0/s/999399459739/scratchpad/ruch/obsada
F="node tools/animations/src/porownaj/film/film.ts /root/mixamo $O/klatki --obsada"
for g in ${G:-0,1,2,3 4,5,6 7,8,9 10,11,12,13 14,15,16 17,18,19 20,21,22}; do for k in ${K:-nowe dzis}; do
/home/user/bin/seki-heavy timeout 900 $F --kolumna $k --ujecia $g $X || echo "BŁĄD $k $g"; done; done; echo GOTOWE
