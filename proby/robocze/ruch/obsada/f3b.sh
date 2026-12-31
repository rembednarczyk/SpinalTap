#!/bin/bash
O=/tmp/claude-0/s/999399459739/scratchpad/ruch/obsada
$O/f3.sh nowe 7,26 && cd /home/user/SpinalTap/.claude/worktrees/obsada && $O/sam.sh timeout 800 node tools/animations/src/porownaj/film/film.ts /root/mixamo $O/klatki2 --obsada --ujecia 23,24,25,7,26 --out $O/film2.mp4 --ark $O/ark2.png; echo "film kod $?"
rm -rf $O/dist-nowy; $O/sam.sh timeout 900 pnpm --filter @seki/app exec vite build --outDir $O/dist-nowy --emptyOutDir > $O/build3.log 2>&1; k=$?; echo "build kod $k"
[ $k = 0 ] && rm -rf $O/dist-po && mv $O/dist-nowy $O/dist-po && git rev-parse HEAD > $O/dist-po/SHA.txt; echo GOTOWE
