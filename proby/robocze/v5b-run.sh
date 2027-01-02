#!/bin/bash
export VITEST_MAX_WORKERS=2
for w in seki guard; do for r in wt base; do
cd /tmp/claude-0/s/999399459739/scratchpad/v5a-$r; V_WHO=$w V_OUT=/tmp/claude-0/s/999399459739/scratchpad/v5b-$r-$w.json /home/user/bin/seki-heavy timeout 800 pnpm exec vitest run packages/engine/test/zz-v5b.test.ts > /tmp/claude-0/s/999399459739/scratchpad/v5b-$r-$w.log 2>&1; echo $r $w $? >> /tmp/claude-0/s/999399459739/scratchpad/v5b-run.ok; done; done; echo KONIEC >> /tmp/claude-0/s/999399459739/scratchpad/v5b-run.ok
