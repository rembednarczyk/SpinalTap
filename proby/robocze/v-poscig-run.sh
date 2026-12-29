#!/bin/bash
S=/tmp/claude-0/s/999399459739/scratchpad; export VITEST_MAX_WORKERS=2
r() { cd $S/v-poscig-$1; rm -f $S/v-poscig-$1-$2.txt; V_MODE=$2 V_OUT=$S/v-poscig-$1-$2.txt timeout 800 pnpm exec vitest run packages/sim/test/zz-v.test.ts > $S/v-poscig-$1-$2.log 2>&1; }
for m in $MODES H; do r wt $m & r baza $m & wait; done; echo koniec > $S/v-poscig-koniec-$1
