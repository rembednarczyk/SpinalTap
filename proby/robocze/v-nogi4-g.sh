#!/bin/bash
S=/tmp/claude-0/s/999399459739/scratchpad; cd $S/v-nogi4-$1; rm -f $S/v-nogi4-gra-$1.txt
V_OUT=$S/v-nogi4-gra-$1.txt VITEST_MAX_WORKERS=1 NODE_OPTIONS=--max-old-space-size=4000 timeout 890 pnpm exec vitest run packages/app/test/v-nogi4-gra.test.ts 2>&1 | grep -E "Tests|Error" | head -5 > $S/v-nogi4-gra-$1.log; echo "$1 gra koniec $(date +%T)" >> $S/v-nogi4-run.log
