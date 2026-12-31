#!/bin/bash
S=/tmp/claude-0/s/999399459739/scratchpad; cd $S/v-rad2-po
VITEST_MAX_WORKERS=2 /home/user/bin/seki-heavy timeout 800 pnpm exec vitest run packages/sim/test/police-unit-golden.test.ts packages/sim/test/traffic-golden.test.ts packages/sim/test/determinism.test.ts > $S/v-dom/gold.log 2>&1; echo "rc $?" >> $S/v-dom/gold.log
