#!/bin/bash
S=/tmp/claude-0/s/999399459739/scratchpad; w=$1; t=$2
D=$S/v-nogi3-$w; cp $S/v-nogi3-wt/packages/engine/test/stance-rig.ts $D/packages/engine/test/v-nogi3-rig.ts; cp $S/v-nogi3-sonda.test.ts $D/packages/engine/test/
cd $D; rm -f $S/v-nogi3-$w-$t.txt; V_OUT=$S/v-nogi3-$w-$t.txt VITEST_MAX_WORKERS=1 NODE_OPTIONS=--max-old-space-size=3000 timeout 1700 pnpm exec vitest run packages/engine/test/v-nogi3-sonda.test.ts -t "$t" > $S/v-nogi3-$w-$t.log 2>&1; echo $w $t koniec >> $S/v-nogi3-run.log
