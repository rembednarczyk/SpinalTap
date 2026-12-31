#!/bin/bash
# bieg.sh <po|przed> <etykieta> <zestaw> <kroki> <część> ["nazwy"]
D=/tmp/claude-0/s/999399459739/scratchpad/v-dom; W=$D/../v-rad2-$1; T=zz-vd-$2-$$
cp $D/zz.ts $W/packages/sim/test/$T.test.ts; O=$D/$1-$2; rm -f $O.jsonl; cd $W
V_SET=$3 V_STEPS=$4 V_PART=$5 V_ONLY="$6" V_OUT=$O.jsonl VITEST_MAX_WORKERS=1 timeout 840 pnpm exec vitest run packages/sim/test/$T.test.ts > $O.log 2>&1; echo "$1-$2 rc $? $(date +%T)" >> $D/gotowe; rm -f packages/sim/test/$T.test.ts
