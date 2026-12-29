#!/bin/bash
# v5b-job.sh <etykieta-wyniku> <test> <drzewo>
S=/tmp/claude-0/s/999399459739/scratchpad; cd $S/$3; export VITEST_MAX_WORKERS=2 V_OUT=$S/v5b/$1-$3.txt OUT=$S/v5b/$1-$3.txt; rm -f $V_OUT
/home/user/bin/seki-heavy timeout 880 pnpm exec vitest run packages/sim/test/zz-v5-$2.test.ts > $S/v5b/$1-$3.log 2>&1; echo "$1 $3 rc $?" >> $S/v5b/done.txt
