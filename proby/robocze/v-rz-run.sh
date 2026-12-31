#!/bin/bash
# <h|b> <set> <part/parts> [out]
S=/tmp/claude-0/s/999399459739/scratchpad; cd $S/v-rz-$1; O=${4:-$1-$2-${3%/*}}; T=zz-v-$O; cp $S/${F:-v-rz-zy.ts} packages/sim/test/$T.test.ts; rm -f $S/v-rz-out/$O.jsonl
V_SET=$2 V_PART=$3 V_OUT=$S/v-rz-out/$O.jsonl VITEST_MAX_WORKERS=1 timeout 860 pnpm exec vitest run packages/sim/test/$T.test.ts > $S/v-rz-out/$O.log 2>&1; echo "$O rc $? $(date +%T)" >> $S/v-rz-out/gotowe; rm -f packages/sim/test/$T.test.ts
