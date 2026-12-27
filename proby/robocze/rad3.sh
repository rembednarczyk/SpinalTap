#!/bin/bash
# rad3.sh <nazwa wyniku> <plik .in>... : sceny w drzewie autora, do 4 naraz
S=/tmp/claude-0/s/999399459739/scratchpad; N=$1; shift
cd /home/user/SpinalTap/.claude/worktrees/radiowoz2
cp $S/rad2-scene.ts packages/sim/test/zz-rad2-scene.ts; cp $S/rad2-run.test.ts packages/sim/test/zz-rad2-run.test.ts
cat "$@" > $S/rad3-$N.all; rm -f $S/rad3-$N.out $S/rad3-$N.p*; split -n r/3 -d $S/rad3-$N.all $S/rad3-$N.p
for p in 0 1 2; do IN=$S/rad3-$N.p0$p OUT=$S/rad3-$N.out timeout 3000 pnpm exec vitest run packages/sim/test/zz-rad2-run.test.ts > $S/rad3-$N.log$p 2>&1 & done; wait
rm -f packages/sim/test/zz-rad2-*.ts; wc -l $S/rad3-$N.out
