#!/bin/bash
# odpal.sh <przed|po> <zestaw> <wyjscie> [V_ONLY]
S=/tmp/claude-0/s/999399459739/scratchpad; cd $S/v-rz-$1 || exit 1
T=zz-v-$1-$3-$$; cp $S/v-rz/${V_FILE:-zycie.ts} packages/sim/test/$T.test.ts; rm -f $S/v-rz/$1-$3.jsonl
V_SET=$2 V_ONLY=$4 V_OUT=$S/v-rz/$1-$3.jsonl VITEST_MAX_WORKERS=1 timeout ${LIM:-600} pnpm exec vitest run packages/sim/test/$T.test.ts > $S/v-rz/$1-$3.log 2>&1; echo "$1 $3 rc $?" >> $S/v-rz/gotowe
rm -f packages/sim/test/$T.test.ts
