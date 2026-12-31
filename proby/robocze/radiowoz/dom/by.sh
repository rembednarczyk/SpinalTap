#!/bin/bash
# by.sh <worktree> <etykieta>: 117 ustawień mijania na Grafie
S=/tmp/claude-0/s/999399459739/scratchpad/radiowoz/dom; cd $1; mkdir -p $S/$2; cp $S/zz-by.test.ts packages/sim/test/zz-by.test.ts; rm -f $S/$2/by.txt
V_OUT=$S/$2/by.txt VITEST_MAX_WORKERS=1 /home/user/bin/seki-heavy timeout 880 pnpm exec vitest run packages/sim/test/zz-by.test.ts > $S/$2/by.log 2>&1; echo "by rc $?" >> $S/$2/gotowe
