#!/bin/bash
export VITEST_MAX_WORKERS=2
for r in wt base; do for w in seki guard; do
cd /tmp/claude-0/s/999399459739/scratchpad/v5a-$r; V_WHO=$w V_OUT=/tmp/claude-0/s/999399459739/scratchpad/v5a-$r-$w.json /home/user/bin/seki-heavy timeout 800 pnpm exec vitest run packages/engine/test/zz-v5a.test.ts > /tmp/claude-0/s/999399459739/scratchpad/v5a-$r-$w.log 2>&1; echo $r $w $? >> /tmp/claude-0/s/999399459739/scratchpad/v5a-run.ok; done; done; echo KONIEC >> /tmp/claude-0/s/999399459739/scratchpad/v5a-run.ok
