#!/bin/bash
# $1 = wersja (wt|main) $2 = nazwa; reszta przez env
S=/tmp/claude-0/s/999399459739/scratchpad
cp $S/v-osr-sonda.test.ts $S/v-osr-$1/packages/engine/test/v-osr-sonda.test.ts
cd $S/v-osr-$1; rm -f $S/v-osr-$2-$1.txt
OUT=$S/v-osr-$2-$1.txt VITEST_MAX_WORKERS=2 /home/user/bin/seki-heavy timeout ${T:-900} pnpm exec vitest run packages/engine/test/v-osr-sonda.test.ts > $S/v-osr-$2-$1.log 2>&1
echo "exit $?" >> $S/v-osr-$2-$1.log
