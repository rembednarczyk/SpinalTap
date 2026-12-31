#!/bin/bash
S=/tmp/claude-0/s/999399459739/scratchpad/ruch/obsada; cd /home/user/SpinalTap/.claude/worktrees/obsada
rm -rf $S/dist-nowy; $S/sam.sh timeout 900 pnpm --filter @seki/app exec vite build --outDir $S/dist-nowy --emptyOutDir > $S/build4.log 2>&1; k=$?; echo "build kod $k"
[ $k = 0 ] || exit 1
rm -rf $S/dist-po && mv $S/dist-nowy $S/dist-po && git rev-parse HEAD > $S/dist-po/SHA.txt
for c in 0,75 75,150; do KAT=ulica3 CZESC=$c $S/sam.sh timeout 900 node $S/ulica3.mjs film nowe $S/u4.json || echo "BŁĄD $c"; done; echo ULICA
