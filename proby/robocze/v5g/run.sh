#!/bin/bash
S=/tmp/claude-0/s/999399459739/scratchpad; export VITEST_MAX_WORKERS=1
for j in "seki plain 5" "seki cut 4" "seki halt 4" "seki turn 4" "seki old 5" "guard plain 3" "guard cut 2" "guard turn 2" "guard halt 2" "guard old 5"; do set -- $j
/home/user/bin/seki-heavy timeout 880 bash -c "
(cd /tmp/claude-0/s/999399459739/scratchpad/v5g-wt && V_WHO=$1 V_PART=$2 V_N=$3 V_OUT=/tmp/claude-0/s/999399459739/scratchpad/v5g/wt-$1-$2.json pnpm exec vitest run packages/engine/test/zz-v5g.test.ts > /tmp/claude-0/s/999399459739/scratchpad/v5g/wt-$1-$2.log 2>&1) &
(cd /tmp/claude-0/s/999399459739/scratchpad/v5g-base && V_WHO=$1 V_PART=$2 V_N=$3 V_OUT=/tmp/claude-0/s/999399459739/scratchpad/v5g/base-$1-$2.json pnpm exec vitest run packages/engine/test/zz-v5g.test.ts > /tmp/claude-0/s/999399459739/scratchpad/v5g/base-$1-$2.log 2>&1) & wait"
echo $j $? $(date +%T) >> /tmp/claude-0/s/999399459739/scratchpad/v5g/run.ok; done; echo KONIEC >> /tmp/claude-0/s/999399459739/scratchpad/v5g/run.ok
