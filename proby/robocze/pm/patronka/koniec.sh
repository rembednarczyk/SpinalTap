#!/bin/bash
cd /home/user/SpinalTap/.claude/worktrees/patronka && /home/user/bin/seki-heavy timeout 900 pnpm --filter @seki/app exec vite build --outDir /tmp/claude-0/s/999399459739/scratchpad/pm/patronka/dist-koniec --emptyOutDir 2>&1 | tail -2
cd /tmp/claude-0/s/999399459739/scratchpad/pm/patronka
D=patronka/dist-koniec
bash seria.sh $D n/deszcz rain 22 m10,chodnik,m40,zachod2,twarz,reka
bash seria.sh $D n/dzien clear 13 m10,twarz,m40
bash seria.sh $D n/low rain 22 m10,m40,reka "&quality=low"
echo koniec
