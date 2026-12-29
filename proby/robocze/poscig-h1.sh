#!/bin/bash
# poscig-h1.sh <wyj> <miejsce json> <ziarno> <tryb> <t0> <t1>
cd /tmp/claude-0/s/999399459739/scratchpad/poscig-wt; rm -f $1 $1.tr
V_PLACES="[$2]" V_SEEDS=$3 V_MODES=$4 V_T0=$5 V_T1=$6 V_TR=$1.tr V_OUT=$1 VITEST_MAX_WORKERS=2 timeout 110 pnpm exec vitest run packages/sim/test/zz-poscig-hunt.test.ts > $1.log 2>&1 || tail -20 $1.log
