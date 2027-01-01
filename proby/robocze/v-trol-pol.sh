#!/bin/bash
S=/tmp/claude-0/s/999399459739/scratchpad; export VITEST_MAX_WORKERS=1
for d in przed po; do rm -f $S/v-trol-pol-$d.txt $S/v-trol-rondo-$d.txt; cp $S/v-trol-pol.test.ts $S/v-trol-$d/packages/sim/test/zz-v-pol.test.ts; cp $S/v-trol-rondo.test.ts $S/v-trol-$d/packages/sim/test/zz-v-rondo.test.ts; (cd $S/v-trol-$d; WYNIK=$S/v-trol-pol-$d.txt timeout 120 pnpm exec vitest run packages/sim/test/zz-v-pol.test.ts > $S/v-trol-pol-$d.log 2>&1;  WYNIK=$S/v-trol-rondo-$d.txt timeout 290 pnpm exec vitest run packages/sim/test/zz-v-rondo.test.ts > $S/v-trol-rondo-$d.log 2>&1) & done; wait
