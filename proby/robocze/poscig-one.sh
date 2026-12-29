#!/bin/bash
# poscig-one.sh <wyj> <V_AT> <ziarno> <katy> <odl> <r> [ślad]
cd /tmp/claude-0/s/999399459739/scratchpad/poscig-wt; rm -f $1
V_AT="$2" V_SEED=$3 V_KATY=$4 V_ODL=$5 V_R=$6 V_TR=$7 V_OUT=$1 VITEST_MAX_WORKERS=2 timeout 110 pnpm exec vitest run packages/sim/test/zz-poscig-put.test.ts > $1.log 2>&1 || tail -20 $1.log
