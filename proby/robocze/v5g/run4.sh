#!/bin/bash
export VITEST_MAX_WORKERS=2
for w in seki guard; do /home/user/bin/seki-heavy timeout 800 bash -c "for r in wt base; do (cd /tmp/claude-0/s/999399459739/scratchpad/v5g-\$r && V_WHO=$w V_OUT=/tmp/claude-0/s/999399459739/scratchpad/v5g/k-$w-\$r.txt pnpm exec vitest run packages/engine/test/zz-v5k.test.ts > /tmp/claude-0/s/999399459739/scratchpad/v5g/\$r-k-$w.log 2>&1) & done; wait"; echo k $w $? >> /tmp/claude-0/s/999399459739/scratchpad/v5g/run4.ok; done
