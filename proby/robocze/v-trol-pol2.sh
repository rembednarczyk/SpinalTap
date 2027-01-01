#!/bin/bash
S=/tmp/claude-0/s/999399459739/scratchpad; export VITEST_MAX_WORKERS=1
for d in przed po; do rm -f $S/v-trol-pol2-$d.txt; cp $S/v-trol-pol.test.ts $S/v-trol-$d/packages/sim/test/zz-v-pol2.test.ts; (cd $S/v-trol-$d; WYNIK=$S/v-trol-pol2-$d.txt timeout 110 pnpm exec vitest run packages/sim/test/zz-v-pol2.test.ts > $S/v-trol-pol2-$d.log 2>&1) & done; wait
