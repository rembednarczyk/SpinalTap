#!/bin/bash
S=/tmp/claude-0/s/999399459739/scratchpad; export VITEST_MAX_WORKERS=2
/home/user/bin/seki-heavy timeout 800 bash -c "for r in wt base; do (cd $S/v5e-\$r && V_WHO=seki V_PART=dense V_OUT=$S/v5e/\$r-seki-dense.json pnpm exec vitest run packages/engine/test/zz-v5f.test.ts > $S/v5e/\$r-seki-dense.log 2>&1) & done; wait"; echo dense $? >> $S/v5e/dense.ok
