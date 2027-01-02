#!/bin/bash
S=/tmp/claude-0/s/999399459739/scratchpad; export VITEST_MAX_WORKERS=2
for j in "seki plain 6" "guard plain 3" "seki cut 5" "guard cut 3" "seki turn 5" "guard turn 3"; do set -- $j
/home/user/bin/seki-heavy timeout 850 bash -c "
(cd $S/v5e-wt && V_WHO=$1 V_PART=$2 V_N=$3 V_OUT=$S/v5e/wt-$1-$2.json pnpm exec vitest run packages/engine/test/zz-v5e.test.ts > $S/v5e/wt-$1-$2.log 2>&1) &
(cd $S/v5e-base && V_WHO=$1 V_PART=$2 V_N=$3 V_OUT=$S/v5e/base-$1-$2.json pnpm exec vitest run packages/engine/test/zz-v5e.test.ts > $S/v5e/base-$1-$2.log 2>&1) & wait"
echo $j $? >> $S/v5e/run.ok; done; echo KONIEC >> $S/v5e/run.ok
