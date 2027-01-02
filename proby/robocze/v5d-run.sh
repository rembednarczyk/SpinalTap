#!/bin/bash
export VITEST_MAX_WORKERS=2
for r in wt base; do cd /tmp/claude-0/s/999399459739/scratchpad/v5a-$r; V_OUT=/tmp/claude-0/s/999399459739/scratchpad/v5d-$r.txt /home/user/bin/seki-heavy timeout 300 pnpm exec vitest run packages/engine/test/zz-v5d.test.ts > /tmp/claude-0/s/999399459739/scratchpad/v5d-$r.log 2>&1; done; echo KONIEC > /tmp/claude-0/s/999399459739/scratchpad/v5d.ok
