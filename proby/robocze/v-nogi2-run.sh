#!/bin/bash
S=/tmp/claude-0/s/999399459739/scratchpad
for w in wt main; do D=$S/v-nogi2-$w; cp $S/v-nogi2-wt/packages/engine/test/stance-rig.ts $D/packages/engine/test/v-nogi2-rig.ts; cp $S/v-nogi2-sonda.test.ts $D/packages/engine/test/v-nogi2-sonda.test.ts; rm -f $S/v-nogi2-$w.txt; done
cd $S/v-nogi2-$1 && V_OUT=$S/v-nogi2-$1.txt VITEST_MAX_WORKERS=2 timeout 800 pnpm exec vitest run packages/engine/test/v-nogi2-sonda.test.ts --testTimeout 200000 2>&1 | tail -40
