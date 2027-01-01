#!/bin/bash
S=/tmp/claude-0/s/999399459739/scratchpad/trolejbusy; cd /home/user/SpinalTap/.claude/worktrees/trolejbusy
cp $S/zz-trol-tyl.test.ts packages/sim/test/zz-trol-tyl-$1.test.ts; rm -f $S/$1.txt $S/$1.kod
WYNIK=$S/$1.txt P_SEEDS=${2:-8,42,5} VITEST_MAX_WORKERS=1 timeout 1700 pnpm exec vitest run packages/sim/test/zz-trol-tyl-$1.test.ts > $S/$1.log 2>&1; echo $? > $S/$1.kod; rm -f packages/sim/test/zz-trol-tyl-$1.test.ts
