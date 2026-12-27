#!/bin/bash
# v-nogi2-run.sh <wt|main> <out-suffix> <testy...>
S=/tmp/claude-0/s/999399459739/scratchpad; w=$1; o=$2; shift 2
D=$S/v-nogi2-$w; cp $S/v-nogi2-wt/packages/engine/test/stance-rig.ts $D/packages/engine/test/v-nogi2-rig.ts; cp $S/v-nogi2-sonda.test.ts $D/packages/engine/test/v-nogi2-sonda.test.ts
cd $D
for t in "$@"; do V_OUT=$S/v-nogi2-$w-$o.txt NODE_OPTIONS=--max-old-space-size=3000 VITEST_MAX_WORKERS=1 timeout 300 pnpm exec vitest run packages/engine/test/v-nogi2-sonda.test.ts -t "$t" 2>&1 | grep -E "✓|FAIL|Tests|Error:" | head -5; done
