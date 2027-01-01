#!/bin/bash
S=/tmp/claude-0/s/999399459739/scratchpad; cd $S/luk2-rondo-wt; export VITEST_MAX_WORKERS=2; W=$S/luk2
until [ -f $W/s7.kod ]; do sleep 2; done
SCENY="cicha|-188,152;luk|-93,325|-93,265;d120|-93,325|-93,265|auto|114:120:0" ZIARNA=8,5,6,22 CZAS=60 WYNIK=$W/rondo.txt /home/user/bin/seki-heavy timeout 850 pnpm exec vitest run packages/sim/test/zz-luk2-rondo.test.ts > $W/rondo.log 2>&1; echo $? > $W/rondo.kod
/home/user/bin/seki-heavy timeout 850 pnpm exec vitest run packages/sim/test/traffic-narrows.test.ts packages/sim/test/traffic-narrows-drive.test.ts packages/sim/test/traffic-golden.test.ts > $W/rondo-testy.log 2>&1; echo $? > $W/rondo-testy.kod
