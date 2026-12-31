#!/bin/bash
# odp.sh <worktree> <etykieta> <plik.ts> <zestaw> <wyjscie> [V_ONLY]
A=/tmp/claude-0/s/999399459739/scratchpad/radiowoz-zawracanie; mkdir -p $A/r2; cd $1 || exit 1
T=zz-r2-$2-$5-$$; cp $A/$3 packages/sim/test/$T.test.ts; rm -f $A/r2/$2-$5.jsonl
V_SET=$4 V_ONLY=$6 V_OUT=$A/r2/$2-$5.jsonl VITEST_MAX_WORKERS=1 timeout ${LIM:-840} pnpm exec vitest run packages/sim/test/$T.test.ts > $A/r2/$2-$5.log 2>&1; echo "$2 $5 rc $? $(date +%T)" >> $A/r2/gotowe
rm -f packages/sim/test/$T.test.ts
