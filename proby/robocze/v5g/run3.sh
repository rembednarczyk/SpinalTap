#!/bin/bash
export VITEST_MAX_WORKERS=2
/home/user/bin/seki-heavy timeout 600 bash -c "for r in wt base; do (cd /tmp/claude-0/s/999399459739/scratchpad/v5g-\$r && V_OUT=/tmp/claude-0/s/999399459739/scratchpad/v5g/j-\$r.txt pnpm exec vitest run packages/engine/test/zz-v5j.test.ts > /tmp/claude-0/s/999399459739/scratchpad/v5g/\$r-j.log 2>&1) & done; wait"; echo j $? >> /tmp/claude-0/s/999399459739/scratchpad/v5g/run3.ok
