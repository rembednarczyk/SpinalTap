#!/bin/bash
S=/tmp/claude-0/s/999399459739/scratchpad
for r in zmiana rodzic main; do cp $S/v-kop4-h.test.ts $S/v-kop4-$r/packages/engine/test/; cd $S/v-kop4-$r
TR=1 OUTP=$S/v-kop4-tr-$r.txt SH=0/1 VITEST_MAX_WORKERS=1 SEKI_COVERAGE=off timeout 200 node_modules/.bin/vitest run packages/engine/test/v-kop4-h.test.ts >/dev/null 2>&1; echo "tr $r $?" >> $S/v-kop4-h-progress.txt; done
for r in zmiana rodzic main; do cd $S/v-kop4-$r; for i in 0 1; do OUTP=$S/v-kop4-hit-$r.txt SH=$i/2 VITEST_MAX_WORKERS=1 SEKI_COVERAGE=off timeout 200 node_modules/.bin/vitest run packages/engine/test/v-kop4-h.test.ts >/dev/null 2>&1; echo "hit $r $i $?" >> $S/v-kop4-h-progress.txt; done; done
echo KONIECH >> $S/v-kop4-h-progress.txt
