#!/bin/bash
# nazwa punkty ziarna godziny
S=/tmp/claude-0/s/999399459739/scratchpad; N=$1; export PUNKTY=$2 ZIARNA=$3 GODZ=$4 VITEST_MAX_WORKERS=1
for d in przed po; do rm -f $S/v-trol-$N-$d.txt; cp $S/v-trol-kol.test.ts $S/v-trol-$d/packages/sim/test/zz-v-kol.test.ts; (cd $S/v-trol-$d; WYNIK=$S/v-trol-$N-$d.txt timeout 860 pnpm exec vitest run packages/sim/test/zz-v-kol.test.ts > $S/v-trol-$N-$d.log 2>&1; echo $? > $S/v-trol-$N-$d.kod) & done; wait
