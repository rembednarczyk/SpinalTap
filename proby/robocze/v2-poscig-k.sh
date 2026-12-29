#!/bin/bash
S=/tmp/claude-0/s/999399459739/scratchpad; export S VITEST_MAX_WORKERS=1
while [ ! -f $S/v2-poscig-koniec4 ]; do sleep 3; done
(cd $S/v2-poscig-c && git checkout -q origin/main -- packages/sim/src)
(cd $S/v2-poscig-wt && git status --short > $S/v2-poscig-wt.stat; sed -i 's/call || beside < Infinity)/call)/' packages/sim/src/systems/police-stages.ts; git diff --stat >> $S/v2-poscig-wt.stat)
for w in b c wt; do cp $S/v2-poscig-hunt.test.ts $S/v2-poscig-$w/packages/sim/test/zz-v4.test.ts; rm -f $S/v2-poscig-$w-K*.txt; done
one() { cd $S/v2-poscig-$1; V_PART=$2/2 V_OUT=$S/v2-poscig-$1-K$2.txt timeout 800 pnpm exec vitest run packages/sim/test/zz-v4.test.ts > $S/v2-poscig-$1-K$2.log 2>&1; }
export -f one
for p in 0 1; do /home/user/bin/seki-heavy timeout 840 bash -c "one b $p & one c $p & one wt $p & wait"; done
echo koniec > $S/v2-poscig-koniec5
