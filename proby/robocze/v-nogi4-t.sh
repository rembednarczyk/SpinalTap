#!/bin/bash
# <tree> <test> <out> <held>
S=/tmp/claude-0/s/999399459739/scratchpad; cd $S/v-nogi4-$1; rm -f $S/v-nogi4-$3-$1.txt
V_HELD=$4 V_OUT=$S/v-nogi4-$3-$1.txt VITEST_MAX_WORKERS=1 NODE_OPTIONS=--max-old-space-size=3500 timeout 890 pnpm exec vitest run packages/engine/test/$2.test.ts ${5:+-t "$5"} 2>&1 | grep -E "Tests|Error" | head -5 > $S/v-nogi4-$3-$1.log; echo "$1 $2 $3 koniec $(date +%T)" >> $S/v-nogi4-run.log
