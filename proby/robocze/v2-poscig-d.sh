#!/bin/bash
S=/tmp/claude-0/s/999399459739/scratchpad; export VITEST_MAX_WORKERS=1
while ! grep -q KONIEC $S/v2-poscig-mut.log 2>/dev/null; do sleep 3; done
rm -f $S/v2-poscig-koniec
one() { cd $S/v2-poscig-$1; rm -f $S/v2-poscig-$1-$2.txt; V_MODE=$2 V_DEG=$3 V_OUT=$S/v2-poscig-$1-$2.txt timeout 800 pnpm exec vitest run packages/sim/test/zz-v2.test.ts > $S/v2-poscig-$1-$2.log 2>&1; }
export -f one; export S
/home/user/bin/seki-heavy timeout 850 bash -c 'one b herd 130 & one b behind 130 & wait'
/home/user/bin/seki-heavy timeout 850 bash -c 'one b stay 40,220 & one c stay 40,220 & wait'
echo koniec > $S/v2-poscig-koniec
