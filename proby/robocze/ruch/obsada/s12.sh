#!/bin/bash
S=/tmp/claude-0/s/999399459739/scratchpad/ruch/obsada; cd /home/user/SpinalTap/.claude/worktrees/obsada
F="node tools/animations/src/porownaj/film/film.ts /root/mixamo $S/klatki2 --obsada"
$S/sam.sh timeout 900 $F --kolumna nowe --ujecia 26,27,29; echo N3
$S/s9.sh; echo GOTOWE
