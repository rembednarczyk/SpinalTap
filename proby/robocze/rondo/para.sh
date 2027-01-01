#!/bin/bash
# para.sh <nazwa> <ziarno,hx,hz,do,x,z,R>
R=/tmp/claude-0/s/999399459739/scratchpad/rondo; cd ${3:-/home/user/SpinalTap/.claude/worktrees/rondo}; f=packages/sim/test/zz-rondo-para$1.test.ts; cp $R/../trolejbusy/zz-trol-kto.test.ts $f
P=$2 WYNIK=$R/para$1.txt VITEST_MAX_WORKERS=1 timeout 200 pnpm exec vitest run $f > $R/para$1.log 2>&1 || tail -20 $R/para$1.log; rm -f $f; cut -c1-300 $R/para$1.txt
