#!/bin/bash
# f3.sh <kolumna> <ujecia> [--obrys]
cd /home/user/SpinalTap/.claude/worktrees/obsada; O=/tmp/claude-0/s/999399459739/scratchpad/ruch/obsada
exec $O/sam.sh timeout 900 node tools/animations/src/porownaj/film/film.ts /root/mixamo $O/klatki2 --obsada --kolumna $1 --ujecia $2 $3
