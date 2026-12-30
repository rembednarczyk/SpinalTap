#!/bin/bash
cd /home/user/SpinalTap/.claude/worktrees/obsada; O=/tmp/claude-0/s/999399459739/scratchpad/ruch/obsada
for g in ${G:-0,1,2,3 4,5,6 7,8,9 10,11,12,13 14,15,16 17,18,19 20,21,22}; do for k in ${K:-nowe dzis}; do
l=$(printf %02d ${g##*,}); [ -f $O/klatki/$l-$k/znaki.json ] && continue
$O/sam.sh timeout 900 node tools/animations/src/porownaj/film/film.ts /root/mixamo $O/klatki --obsada --kolumna $k --ujecia $g || echo "BŁĄD $k $g"; done; done; echo GOTOWE
