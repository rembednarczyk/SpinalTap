#!/bin/bash
S=/tmp/claude-0/s/999399459739/scratchpad; export VITEST_MAX_WORKERS=2; D=$S/r5a-main
cd $D && git -C $D checkout -q --detach 246323b86 && cp $S/v5e/zz-v5e.test.ts packages/engine/test/
for j in "seki plain 6" "seki cut 5" "seki turn 5" "guard plain 3" "guard cut 3" "guard turn 3"; do set -- $j
V_WHO=$1 V_PART=$2 V_N=$3 V_OUT=$S/r5a/new-$1-$2.json /home/user/bin/seki-heavy timeout 850 pnpm exec vitest run packages/engine/test/zz-v5e.test.ts > $S/r5a/new-$1-$2.log 2>&1
echo $j $? >> $S/r5a/run.ok; done; echo KONIEC >> $S/r5a/run.ok
