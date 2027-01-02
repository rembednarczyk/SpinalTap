#!/bin/bash
export VITEST_MAX_WORKERS=2
for j in "l seki" "k seki" "k guard"; do set -- $j; /home/user/bin/seki-heavy timeout 800 bash -c "for r in wt base; do (cd /tmp/claude-0/s/999399459739/scratchpad/v5g-\$r && V_WHO=$2 V_OUT=/tmp/claude-0/s/999399459739/scratchpad/v5g/$1-$2-\$r.txt pnpm exec vitest run packages/engine/test/zz-v5$1.test.ts > /tmp/claude-0/s/999399459739/scratchpad/v5g/\$r-$1-$2.log 2>&1) & done; wait"; echo $j $? >> /tmp/claude-0/s/999399459739/scratchpad/v5g/run5.ok; done
