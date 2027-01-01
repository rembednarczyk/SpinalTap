#!/bin/bash
S=/tmp/claude-0/s/999399459739/scratchpad; N=$1; export PUNKTY=$2 ZIARNA=$3 VITEST_MAX_WORKERS=1
for d in przed po; do rm -f $S/v-trol-$N-$d.txt; cp $S/v-trol-prz.test.ts $S/v-trol-$d/packages/sim/test/zz-v-prz.test.ts; (cd $S/v-trol-$d; WYNIK=$S/v-trol-$N-$d.txt timeout 860 pnpm exec vitest run packages/sim/test/zz-v-prz.test.ts > $S/v-trol-$N-$d.log 2>&1) & done; wait
