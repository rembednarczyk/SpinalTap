#!/bin/bash
S=/tmp/claude-0/s/999399459739/scratchpad/ruch/obsada; cd /home/user/SpinalTap/.claude/worktrees/obsada
$S/sam.sh timeout 900 node tools/animations/src/porownaj/film/film.ts /root/mixamo $S/klatki2 --obsada --kolumna dzis --ujecia 29 && timeout 300 $S/film3.sh; echo KONIEC
