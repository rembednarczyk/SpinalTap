#!/bin/bash
S=/tmp/claude-0/s/999399459739/scratchpad/trolejbusy; cd /home/user/SpinalTap/.claude/worktrees/trolejbusy
cp $S/zz-trol-slad.test.ts packages/sim/test/zz-trol-slad-$1.test.ts; rm -f $S/$1.txt
WYNIK=$S/$1.txt P=$2 VITEST_MAX_WORKERS=1 timeout 230 pnpm exec vitest run packages/sim/test/zz-trol-slad-$1.test.ts > $S/$1.log 2>&1; rm -f packages/sim/test/zz-trol-slad-$1.test.ts
