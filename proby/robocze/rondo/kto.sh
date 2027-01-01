#!/bin/bash
# kto.sh <nazwa> <x,z,ziarno,do,trasa>
R=/tmp/claude-0/s/999399459739/scratchpad/rondo; cd /home/user/SpinalTap/.claude/worktrees/rondo; f=packages/sim/test/zz-rondo-kto$1.test.ts; cp $R/kto.test.ts $f
P=$2 WYNIK=$R/kto$1.txt VITEST_MAX_WORKERS=1 timeout 200 pnpm exec vitest run $f > $R/kto$1.log 2>&1 || tail -20 $R/kto$1.log; rm -f $f
