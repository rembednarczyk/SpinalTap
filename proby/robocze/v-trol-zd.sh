#!/bin/bash
S=/tmp/claude-0/s/999399459739/scratchpad; export VITEST_MAX_WORKERS=1
for d in przed po; do rm -f $S/v-trol-zd-$d.txt $S/v-trol-tyl-$d.txt; cp $S/v-trol-zderzak.test.ts $S/v-trol-$d/packages/sim/test/zz-v-zd.test.ts; cp $S/trolejbusy/zz-trol-tyl.test.ts $S/v-trol-$d/packages/sim/test/zz-v-tyl.test.ts
(cd $S/v-trol-$d; WYNIK=$S/v-trol-zd-$d.txt timeout 400 pnpm exec vitest run packages/sim/test/zz-v-zd.test.ts > $S/v-trol-zd-$d.log 2>&1; WYNIK=$S/v-trol-tyl-$d.txt P_SEEDS=4,6,7 timeout 480 pnpm exec vitest run packages/sim/test/zz-v-tyl.test.ts > $S/v-trol-tyl-$d.log 2>&1) & done; wait
