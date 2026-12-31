#!/bin/bash
# w jednym miejscu kolejki: obie wersje równolegle po 1 procesie
S=/tmp/claude-0/s/999399459739/scratchpad
for v in main wt; do
 ( cp $S/v-osr-sonda.test.ts $S/v-osr-$v/packages/engine/test/v-osr-sonda.test.ts; cd $S/v-osr-$v; rm -f $S/v-osr-$1-$v.txt
 OUT=$S/v-osr-$1-$v.txt timeout 850 pnpm exec vitest run packages/engine/test/v-osr-sonda.test.ts > $S/v-osr-$1-$v.log 2>&1; echo "exit $?" >> $S/v-osr-$1-$v.log ) &
done; wait
