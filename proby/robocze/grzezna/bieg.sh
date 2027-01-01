#!/bin/bash
# bieg.sh <worktree> <etykieta> <wyjscie> <zestaw> <V_ONLY>  (sonda zy.ts w worktree)
A=/tmp/claude-0/s/999399459739/scratchpad/grzezna; cd $1 || exit 1
T=zz-gz-$2-$3-$$; cp $A/${ZY:-zy.ts} packages/sim/test/$T.test.ts; rm -f $A/out/$2-$3.jsonl
V_SET=$4 V_ONLY=$5 V_OUT=$A/out/$2-$3.jsonl VITEST_MAX_WORKERS=1 timeout 840 pnpm exec vitest run packages/sim/test/$T.test.ts > $A/out/$2-$3.log 2>&1; echo "$2 $3 rc $? $(date +%T)" >> $A/out/gotowe
rm -f packages/sim/test/$T.test.ts
