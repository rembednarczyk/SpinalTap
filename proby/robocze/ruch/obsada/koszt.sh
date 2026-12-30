#!/bin/bash
O=/tmp/claude-0/s/999399459739/scratchpad/ruch/obsada; W=/home/user/SpinalTap/.claude/worktrees/obsada
$O/sam.sh bash -c "cd $W; timeout 800 pnpm exec vitest run --config tools/animations/src/porownaj/vitest.config.ts zz-pary > $O/pary.log 2>&1"; rm $W/tools/animations/src/porownaj/zz-pary.run.ts
for i in 1 2; do for k in nowe dzis; do NR=$i $O/sam.sh timeout 600 node $O/ulica.mjs koszt $k $O/u4.json; done; done; echo GOTOWE
