#!/bin/bash
# slad.sh <katalog> <nazwa> <ziarno,hx,hz,od,do,idA,idB>
R=/tmp/claude-0/s/999399459739/scratchpad/rondo; cd $1; f=packages/sim/test/zz-rondo-slad$2.test.ts; cp $R/slad.test.ts $f
P=$3 WYNIK=$R/slad$2.txt VITEST_MAX_WORKERS=1 timeout 200 pnpm exec vitest run $f > $R/slad$2.log 2>&1 || tail -20 $R/slad$2.log; rm -f $f
