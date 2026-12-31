#!/bin/bash
# bieg.sh <tree> <etykieta> <zestaw> <steps> "<nazwy;>" [TR]
D=/tmp/claude-0/s/999399459739/scratchpad/v-rad; W=/tmp/claude-0/s/999399459739/scratchpad/$1; T=zz-v-$2-$3-$$
cp $D/${SRC:-zz.ts} $W/packages/sim/test/$T.test.ts; rm -f $D/$2-$3.jsonl; cd $W
V_PART=${PART:-0/1} V_SET=$3 V_ONLY="$5" V_TR=$6 V_STEPS=${4#0} V_OUT=$D/$2-$3.jsonl VITEST_MAX_WORKERS=1 timeout 800 pnpm exec vitest run packages/sim/test/$T.test.ts > $D/$2-$3.log 2>&1; echo "$2-$3 rc $?"; rm -f packages/sim/test/$T.test.ts
