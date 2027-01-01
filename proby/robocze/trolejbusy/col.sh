#!/bin/bash
# col.sh <nazwa> <ktore> [ziarna]: kolizje przy koncach
S=/tmp/claude-0/s/999399459739/scratchpad; T=$S/trolejbusy; cd /home/user/SpinalTap/.claude/worktrees/trolejbusy
cp $T/zz-trol-col.test.ts packages/sim/test/zz-trol-col-$1.test.ts; rm -f $T/$1.txt $T/$1.kod
KONCE=$S/skrety/konce.json KTORE=$2 ZIARNA=${3:-3,7,11} WYNIK=$T/$1.txt VITEST_MAX_WORKERS=1 timeout 1700 pnpm exec vitest run packages/sim/test/zz-trol-col-$1.test.ts > $T/$1.log 2>&1; echo $? > $T/$1.kod
rm -f packages/sim/test/zz-trol-col-$1.test.ts
