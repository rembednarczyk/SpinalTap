#!/bin/bash
# rad6-run.sh <name> [trace]  : IN=rad6-<in>.in  -> OUT
S=/tmp/claude-0/s/999399459739/scratchpad
cd ${WT:-/home/user/SpinalTap/.claude/worktrees/radiowoz4}
cp $S/rad6-scene.ts packages/sim/test/zz-rad2-scene.ts
T=zz-rad6-$2.test.ts; cp $S/rad2x-run.test.ts packages/sim/test/$T
rm -f $S/rad6-$2.out; [ -n "$3" ] && rm -f $S/rad6-$2.tr && export TR=$S/rad6-$2.tr
IN=$S/rad6-$1.in OUT=$S/rad6-$2.out timeout 3000 pnpm exec vitest run packages/sim/test/$T > $S/rad6-$2.log 2>&1; echo "rc $?"; rm packages/sim/test/$T
