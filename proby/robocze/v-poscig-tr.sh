#!/bin/bash
S=/tmp/claude-0/s/999399459739/scratchpad; export VITEST_MAX_WORKERS=2
for w in wt baza; do ( cd $S/v-poscig-$w; rm -f $S/v-poscig-$w-T.txt; V_MODE=T V_OUT=$S/v-poscig-$w-T.txt timeout 300 pnpm exec vitest run packages/sim/test/zz-v2.test.ts > $S/v-poscig-$w-T.log 2>&1 ) & done; wait; echo koniec > $S/v-poscig-koniec-T
